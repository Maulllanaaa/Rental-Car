const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");
const normalisasiNomorWa = require("../utils/normalisasi");
const {validasiEmail, verifikasiCaptcha} = require("../utils/pemesanan");
const checkoutMobil = require("../services/checkout-mobil");
const checkoutBus = require("../services/checkout-bus");
const {cekDanSimpanPelanggan, simpanPemesanan} = require("../services/checkout-bersama");

router.post("/checkout", async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            id_jadwal,
            id_kendaraan,
            nama_pelanggan,
            nomor_ktp,
            nomor_whatsapp,
            email,
            lokasi_penjemputan,
            lokasi_pengembalian,
            tujuan,
            tanggal_mulai,
            tanggal_kembali,
            jenis_sewa,
            kursi,
            captcha_token
        } = req.body;

        const hasilCaptcha = await verifikasiCaptcha(captcha_token);
        if (!hasilCaptcha.ok) {
            return res.status(hasilCaptcha.status).json({pesan: hasilCaptcha.pesan});
        }

        if (
            (!id_jadwal && !id_kendaraan) ||
            !nama_pelanggan?.trim() ||
            !nomor_ktp?.trim() ||
            !nomor_whatsapp?.trim() ||
            !lokasi_penjemputan?.trim() ||
            !lokasi_pengembalian?.trim() ||
            !tujuan?.trim()
        ) {
            return res.status(400).json({pesan: "Semua data wajib pemesanan harus diisi"});
        }

        const ktpBersih = nomor_ktp.trim();
        if (!/^\d{16}$/.test(ktpBersih)) {
            return res.status(400).json({pesan: "Nomor KTP harus terdiri dari 16 angka"});
        }

        const waBersih = normalisasiNomorWa(nomor_whatsapp);
        if (!/^08\d{8,13}$/.test(waBersih)) {
            return res.status(400).json({pesan: "Nomor WhatsApp tidak valid (contoh: 081234567890)"});
        }

        const emailBersih = email?.trim() || null;
        if (emailBersih && !validasiEmail(emailBersih)) {
            return res.status(400).json({pesan: "Format email tidak valid"});
        }

        await client.query("BEGIN");

        const dataCheckout = {
            id_jadwal,
            id_kendaraan,
            tanggal_mulai,
            tanggal_kembali,
            jenis_sewa,
            kursi,
            lokasi_penjemputan,
            lokasi_pengembalian,
            tujuan
        };
        const hasilCheckout = id_jadwal
            ? await checkoutBus(client, dataCheckout)
            : await checkoutMobil(client, dataCheckout);

        const pelanggan = await cekDanSimpanPelanggan(client, {
            nama_pelanggan,
            ktpBersih,
            waBersih,
            emailBersih
        });
        const pemesananBaru = await simpanPemesanan(client, {
            ...dataCheckout,
            ...hasilCheckout,
            pelanggan
        });

        if (hasilCheckout.daftar_id_kursi) {
            for (const idKursi of hasilCheckout.daftar_id_kursi) {
                await client.query(
                    `INSERT INTO pemesanan_kursi (id_pemesanan, id_jadwal, id_kendaraan, id_kursi)
                    VALUES ($1, $2, $3, $4)`,
                    [pemesananBaru.id_pemesanan, hasilCheckout.id_jadwal, hasilCheckout.id_kendaraan, idKursi]
                );
            }
        }

        await client.query("COMMIT");
        res.status(201).json({
            pesan: "Pemesanan berhasil dibuat",
            data: {
                ...pemesananBaru,
                nama_pelanggan: pelanggan.nama_pelanggan,
                nama_kendaraan: hasilCheckout.nama_kendaraan,
                nama_kategori: hasilCheckout.nama_kategori,
                nama_layanan: hasilCheckout.nama_layanan,
                waktu_berangkat: hasilCheckout.waktu_berangkat,
                waktu_kembali: hasilCheckout.waktu_kembali,
                kursi: hasilCheckout.kursi
            }
        });
    } catch (err) {
        await client.query("ROLLBACK");
        if (err.code === "23505") {
            return res.status(409).json({pesan: "Kursi atau kode pemesanan sudah digunakan, silakan coba lagi"});
        }
        if (err.status) {
            return res.status(err.status).json({pesan: err.pesan});
        }
        console.error("Gagal memproses checkout pemesanan:", err.message);
        res.status(500).json({pesan: "Terjadi kesalahan pada server"});
    } finally {
        client.release();
    }
});

router.post("/cek", async (req, res) => {
    try {
        const { kode_pemesanan, verifikasi } = req.body;
        if (!kode_pemesanan?.trim() || !verifikasi?.trim()) {
            return res.status(400).json({
                pesan: "Kode booking dan nomor WhatsApp/KTP wajib diisi"
            });
        }

        const result = await pool.query(
            `SELECT
                p.id_pemesanan,
                p.kode_pemesanan,
                p.lokasi_penjemputan,
                p.lokasi_pengembalian,
                p.tujuan,
                p.tanggal_mulai,
                p.tanggal_kembali,
                p.jenis_sewa,
                p.biaya_sopir,
                p.jumlah_hari,
                p.total_harga,
                p.status_pemesanan,
                p.status_pembayaran,
                p.dibuat_pada,
                pl.nama_pelanggan,
                pl.nomor_ktp,
                pl.nomor_whatsapp,
                pl.email,
                j.id_jadwal,
                COALESCE(j.waktu_berangkat, p.tanggal_mulai::timestamp) AS waktu_berangkat,
                COALESCE(j.waktu_kembali, p.tanggal_kembali::timestamp) AS waktu_kembali,
                COALESCE(j.harga, k.harga_per_hari) AS harga_satuan,
                k.nama_kendaraan,
                k.merek,
                k.nomor_polisi,
                kt.nama_kategori,
                COALESCE(l.nama_layanan, 'Sewa Mobil') AS nama_layanan,
                r.asal AS rute_asal,
                r.tujuan AS rute_tujuan
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            LEFT JOIN jadwal j ON p.id_jadwal = j.id_jadwal
            JOIN kendaraan k ON k.id_kendaraan = COALESCE(p.id_kendaraan, j.id_kendaraan)
            JOIN kategori kt ON k.id_kategori = kt.id_kategori
            LEFT JOIN layanan l ON j.id_layanan = l.id_layanan
            LEFT JOIN rute r ON j.id_rute = r.id_rute
            WHERE UPPER(p.kode_pemesanan) = UPPER($1)`,
            [kode_pemesanan.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Data pemesanan tidak ditemukan atau verifikasi tidak cocok"
            });
        }

        const data = result.rows[0];
        const verifikasiWa = normalisasiNomorWa(verifikasi);
        const waDb = normalisasiNomorWa(data.nomor_whatsapp);
        const ktpCocok = verifikasi.trim() === data.nomor_ktp;
        const waCocok = verifikasiWa !== "" && verifikasiWa === waDb;

        if (!ktpCocok && !waCocok) {
            return res.status(403).json({
                pesan: "Data pemesanan tidak ditemukan atau verifikasi tidak cocok"
            });
        }

        const hasilKursi = await pool.query(
            `SELECT kk.id_kursi, kk.nomor_kursi, kk.tipe_kursi
            FROM pemesanan_kursi pk
            JOIN kursi_kendaraan kk ON pk.id_kursi = kk.id_kursi
            WHERE pk.id_pemesanan = $1
            ORDER BY kk.nomor_kursi ASC`,
            [data.id_pemesanan]
        );

        const hasilPembayaran = await pool.query(
            `SELECT
                id_pembayaran,
                metode_pembayaran,
                jumlah_bayar,
                bukti_pembayaran,
                status_pembayaran,
                waktu_verifikasi,
                dibuat_pada
            FROM pembayaran
            WHERE id_pemesanan = $1
            ORDER BY id_pembayaran DESC
            LIMIT 1`,
            [data.id_pemesanan]
        );

        const ktpTersensor = data.nomor_ktp.slice(0, 4) + "********" + data.nomor_ktp.slice(-4);

        res.status(200).json({
            pesan: "Data pemesanan ditemukan",
            data: {
                ...data,
                nomor_ktp: ktpTersensor,
                kursi: hasilKursi.rows,
                pembayaran: hasilPembayaran.rows[0] || null
            }
        });
    } catch (err) {
        console.error("Gagal mengecek pemesanan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.get("/", verifikasiAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                p.*,
                pl.nama_pelanggan,
                pl.nomor_whatsapp,
                COALESCE(j.waktu_berangkat, p.tanggal_mulai::timestamp) AS waktu_berangkat,
                COALESCE(j.waktu_kembali, p.tanggal_kembali::timestamp) AS waktu_kembali,
                k.nama_kendaraan,
                kt.nama_kategori,
                r.asal AS rute_asal,
                r.tujuan AS rute_tujuan
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            LEFT JOIN jadwal j ON p.id_jadwal = j.id_jadwal
            JOIN kendaraan k ON k.id_kendaraan = COALESCE(p.id_kendaraan, j.id_kendaraan)
            JOIN kategori kt ON k.id_kategori = kt.id_kategori
            LEFT JOIN rute r ON j.id_rute = r.id_rute
            ORDER BY p.dibuat_pada DESC, p.id_pemesanan DESC
        `);
        res.status(200).json(result.rows);
    } catch (err) {
        console.error("Gagal mengambil data pemesanan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.get("/:id/detail", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `SELECT
                p.*,
                pl.nama_pelanggan,
                pl.nomor_ktp,
                pl.nomor_whatsapp,
                pl.email,
                COALESCE(j.waktu_berangkat, p.tanggal_mulai::timestamp) AS waktu_berangkat,
                COALESCE(j.waktu_kembali, p.tanggal_kembali::timestamp) AS waktu_kembali,
                COALESCE(j.harga, k.harga_per_hari) AS harga_satuan,
                k.id_kendaraan,
                k.nama_kendaraan,
                k.merek,
                k.nomor_polisi,
                kt.nama_kategori,
                COALESCE(l.nama_layanan, 'Sewa Mobil') AS nama_layanan,
                r.asal AS rute_asal,
                r.tujuan AS rute_tujuan
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            LEFT JOIN jadwal j ON p.id_jadwal = j.id_jadwal
            JOIN kendaraan k ON k.id_kendaraan = COALESCE(p.id_kendaraan, j.id_kendaraan)
            JOIN kategori kt ON k.id_kategori = kt.id_kategori
            LEFT JOIN layanan l ON j.id_layanan = l.id_layanan
            LEFT JOIN rute r ON j.id_rute = r.id_rute
            WHERE p.id_pemesanan = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Pemesanan tidak ditemukan"
            });
        }

        const hasilKursi = await pool.query(
            `SELECT kk.id_kursi, kk.nomor_kursi, kk.tipe_kursi
            FROM pemesanan_kursi pk
            JOIN kursi_kendaraan kk ON pk.id_kursi = kk.id_kursi
            WHERE pk.id_pemesanan = $1
            ORDER BY kk.nomor_kursi ASC`,
            [id]
        );

        const hasilPembayaran = await pool.query(
            `SELECT pb.*, a.nama_admin
            FROM pembayaran pb
            LEFT JOIN admin a ON pb.id_admin = a.id_admin
            WHERE pb.id_pemesanan = $1
            ORDER BY pb.id_pembayaran DESC`,
            [id]
        );

        res.status(200).json({
            ...result.rows[0],
            kursi: hasilKursi.rows,
            riwayat_pembayaran: hasilPembayaran.rows
        });
    } catch (err) {
        console.error("Gagal mengambil detail pemesanan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.patch("/:id/status", verifikasiAdmin, async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { status_pemesanan } = req.body;
        const statusValid = ["menunggu", "dikonfirmasi", "ditolak", "selesai", "dibatalkan"];
        const transisiValid = {
            menunggu: ["dikonfirmasi", "ditolak", "dibatalkan"],
            dikonfirmasi: ["selesai", "dibatalkan"],
            selesai: [],
            ditolak: [],
            dibatalkan: []
        };

        if (!statusValid.includes(status_pemesanan)) {
            return res.status(400).json({
                pesan: "Status pemesanan tidak valid"
            });
        }

        await client.query("BEGIN");

        const cekLama = await client.query(
            "SELECT status_pemesanan FROM pemesanan WHERE id_pemesanan = $1 FOR UPDATE",
            [id]
        );

        if (cekLama.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                pesan: "Pemesanan tidak ditemukan"
            });
        }

        const statusSekarang = cekLama.rows[0].status_pemesanan;
        if (statusSekarang === status_pemesanan) {
            await client.query("ROLLBACK");
            return res.status(200).json({
                pesan: "Status pemesanan tidak berubah"
            });
        }

        if (!(transisiValid[statusSekarang] || []).includes(status_pemesanan)) {
            await client.query("ROLLBACK");
            return res.status(409).json({
                pesan: `Status pemesanan tidak dapat diubah dari ${statusSekarang} ke ${status_pemesanan}`
            });
        }

        const result = await client.query(
            `UPDATE pemesanan
            SET status_pemesanan = $1
            WHERE id_pemesanan = $2
            RETURNING *`,
            [status_pemesanan, id]
        );

        if (status_pemesanan === "ditolak" || status_pemesanan === "dibatalkan") {
            await client.query(
                "DELETE FROM pemesanan_kursi WHERE id_pemesanan = $1",
                [id]
            );
        }

        await client.query("COMMIT");

        res.status(200).json({
            pesan: "Status pemesanan berhasil diperbarui",
            data: result.rows[0]
        });
    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Gagal mengubah status pemesanan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    } finally {
        client.release();
    }
});

router.get("/:id", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query("SELECT * FROM pemesanan WHERE id_pemesanan = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Pemesanan tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error("Gagal mengambil pemesanan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.post("/", verifikasiAdmin, async (req, res) => {
    try {
        const {
            kode_pemesanan,
            id_pelanggan,
            id_jadwal,
            id_kendaraan,
            lokasi_penjemputan,
            lokasi_pengembalian,
            tujuan,
            total_harga,
            status_pemesanan,
            status_pembayaran
        } = req.body;
        if (
            !kode_pemesanan ||
            !id_pelanggan ||
            !id_jadwal ||
            !lokasi_penjemputan ||
            !tujuan ||
            total_harga === undefined
        ) {
            return res.status(400).json({
                pesan: "Semua data wajib harus diisi"
            });
        }
        const result = await pool.query(
            `INSERT INTO pemesanan (
                kode_pemesanan,
                id_pelanggan,
                id_jadwal,
                id_kendaraan,
                lokasi_penjemputan,
                lokasi_pengembalian,
                tujuan,
                total_harga,
                status_pemesanan,
                status_pembayaran
            )
            VALUES ($1, $2, $3, (SELECT id_kendaraan FROM jadwal WHERE id_jadwal = $3), $4, $5, $6, $7, $8, $9)
            RETURNING *`,
            [
                kode_pemesanan,
                id_pelanggan,
                id_jadwal,
                lokasi_penjemputan,
                lokasi_pengembalian || lokasi_penjemputan,
                tujuan,
                total_harga,
                status_pemesanan || "menunggu",
                status_pembayaran || "belum_bayar"
            ]
        );
        res.status(201).json({
            pesan: "Pemesanan berhasil ditambahkan",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Gagal menambahkan pemesanan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const {
            kode_pemesanan,
            id_pelanggan,
            id_jadwal,
            lokasi_penjemputan,
            lokasi_pengembalian,
            tujuan,
            total_harga,
            status_pemesanan,
            status_pembayaran
        } = req.body;
        if (
            !kode_pemesanan ||
            !id_pelanggan ||
            !id_jadwal ||
            !lokasi_penjemputan ||
            !tujuan ||
            total_harga === undefined ||
            !status_pemesanan ||
            !status_pembayaran
        ) {
            return res.status(400).json({
                pesan: "Semua data wajib harus diisi"
            });
        }
        const result = await pool.query(
            `UPDATE pemesanan SET kode_pemesanan = $1, id_pelanggan = $2, id_jadwal = $3,
                id_kendaraan = (SELECT id_kendaraan FROM jadwal WHERE id_jadwal = $3),
                lokasi_penjemputan = $4, lokasi_pengembalian = $5, tujuan = $6,
                total_harga = $7, status_pemesanan = $8, status_pembayaran = $9
                WHERE id_pemesanan = $10 RETURNING *`,
            [
                kode_pemesanan,
                id_pelanggan,
                id_jadwal,
                lokasi_penjemputan,
                lokasi_pengembalian || lokasi_penjemputan,
                tujuan,
                total_harga,
                status_pemesanan,
                status_pembayaran,
                id
            ]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Pemesanan tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan: "Pemesanan berhasil diperbarui",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Gagal memperbarui pemesanan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`DELETE FROM pemesanan WHERE id_pemesanan = $1 RETURNING *`, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Pemesanan tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan: "Pemesanan berhasil dihapus",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Gagal menghapus pemesanan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;
