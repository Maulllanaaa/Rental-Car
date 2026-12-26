const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

function normalisasiNomorWa(nomor) {
    let hasil = String(nomor || "").replace(/\D/g, "");
    if (hasil.startsWith("62")) {
        hasil = "0" + hasil.slice(2);
    }
    return hasil;
}

function validasiEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function buatKodePemesanan() {
    const sekarang = new Date();
    const tahun = sekarang.getFullYear();
    const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
    const tanggal = String(sekarang.getDate()).padStart(2, "0");
    const acak = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `BK-${tahun}${bulan}${tanggal}-${acak}`;
}

async function verifikasiCaptcha(token) {
    const secret = process.env.CAPTCHA_SECRET_KEY;
    if (!secret) {
        return { ok: false, status: 503, pesan: "Verifikasi keamanan belum aktif. Silakan coba lagi nanti" };
    }
    if (!token) {
        return { ok: false, status: 400, pesan: "Silakan selesaikan verifikasi keamanan terlebih dahulu" };
    }

    const provider = (process.env.CAPTCHA_PROVIDER || "turnstile").toLowerCase();
    const url = provider === "recaptcha"
        ? "https://www.google.com/recaptcha/api/siteverify"
        : "https://challenges.cloudflare.com/turnstile/v0/siteverify";

    const body = new URLSearchParams({
        secret: secret,
        response: token
    });

    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: body.toString()
    });

    if (!response.ok) {
        return { ok: false, status: 503, pesan: "Layanan verifikasi keamanan sedang tidak dapat diakses" };
    }
    const data = await response.json();
    if (data.success !== true) {
        return { ok: false, status: 400, pesan: "Verifikasi keamanan gagal. Silakan coba lagi" };
    }
    return { ok: true };
}

router.post("/checkout", async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            id_jadwal,
            nama_pelanggan,
            nomor_ktp,
            nomor_whatsapp,
            email,
            lokasi_penjemputan,
            tujuan,
            kursi,
            captcha_token
        } = req.body;

        const hasilCaptcha = await verifikasiCaptcha(captcha_token);
        if (!hasilCaptcha.ok) {
            return res.status(hasilCaptcha.status).json({
                pesan: hasilCaptcha.pesan
            });
        }

        if (
            !id_jadwal ||
            !nama_pelanggan?.trim() ||
            !nomor_ktp?.trim() ||
            !nomor_whatsapp?.trim() ||
            !lokasi_penjemputan?.trim() ||
            !tujuan?.trim()
        ) {
            return res.status(400).json({
                pesan: "Semua data wajib pemesanan harus diisi"
            });
        }

        const ktpBersih = nomor_ktp.trim();
        if (!/^\d{16}$/.test(ktpBersih)) {
            return res.status(400).json({
                pesan: "Nomor KTP harus terdiri dari 16 angka"
            });
        }

        const waBersih = normalisasiNomorWa(nomor_whatsapp);
        if (!/^08\d{8,13}$/.test(waBersih)) {
            return res.status(400).json({
                pesan: "Nomor WhatsApp tidak valid (contoh: 081234567890)"
            });
        }

        const emailBersih = email?.trim() || null;
        if (emailBersih && !validasiEmail(emailBersih)) {
            return res.status(400).json({
                pesan: "Format email tidak valid"
            });
        }

        await client.query("BEGIN");

        const hasilJadwal = await client.query(
            `SELECT
                j.id_jadwal,
                j.id_kendaraan,
                j.waktu_berangkat,
                j.waktu_kembali,
                j.harga,
                j.status AS status_jadwal,
                k.nama_kendaraan,
                k.status AS status_kendaraan,
                kt.nama_kategori
            FROM jadwal j
            JOIN kendaraan k ON j.id_kendaraan = k.id_kendaraan
            JOIN kategori kt ON k.id_kategori = kt.id_kategori
            WHERE j.id_jadwal = $1
            FOR UPDATE OF j, k`,
            [id_jadwal]
        );

        if (hasilJadwal.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                pesan: "Jadwal tidak ditemukan"
            });
        }

        const jadwal = hasilJadwal.rows[0];
        if (jadwal.status_jadwal !== "tersedia") {
            await client.query("ROLLBACK");
            return res.status(409).json({
                pesan: "Jadwal ini sudah tidak tersedia"
            });
        }

        if (jadwal.status_kendaraan !== "tersedia") {
            await client.query("ROLLBACK");
            return res.status(409).json({
                pesan: "Kendaraan sedang tidak tersedia"
            });
        }

        const adalahBus = String(jadwal.nama_kategori).toLowerCase() === "bus";
        let daftarIdKursi = [];
        let daftarNomorKursi = [];
        let totalHarga = Number(jadwal.harga);

        if (adalahBus) {
            if (!Array.isArray(kursi) || kursi.length === 0) {
                await client.query("ROLLBACK");
                return res.status(400).json({
                    pesan: "Silakan pilih minimal 1 kursi bus"
                });
            }

            daftarIdKursi = [...new Set(kursi.map((id) => Number(id)))];
            if (daftarIdKursi.some((id) => !Number.isInteger(id) || id <= 0)) {
                await client.query("ROLLBACK");
                return res.status(400).json({
                    pesan: "Data kursi yang dipilih tidak valid"
                });
            }

            const cekKursiKendaraan = await client.query(
                `SELECT id_kursi, nomor_kursi
                FROM kursi_kendaraan
                WHERE id_kendaraan = $1 AND id_kursi = ANY($2::int[])`,
                [jadwal.id_kendaraan, daftarIdKursi]
            );

            if (cekKursiKendaraan.rows.length !== daftarIdKursi.length) {
                await client.query("ROLLBACK");
                return res.status(400).json({
                    pesan: "Ada kursi yang tidak terdaftar pada kendaraan ini"
                });
            }

            const cekKursiTerisi = await client.query(
                `SELECT pk.id_kursi, kk.nomor_kursi
                FROM pemesanan_kursi pk
                JOIN kursi_kendaraan kk ON pk.id_kursi = kk.id_kursi
                WHERE pk.id_jadwal = $1 AND pk.id_kursi = ANY($2::int[])`,
                [jadwal.id_jadwal, daftarIdKursi]
            );

            if (cekKursiTerisi.rows.length > 0) {
                await client.query("ROLLBACK");
                const nomorBentrok = cekKursiTerisi.rows.map((item) => item.nomor_kursi).join(", ");
                return res.status(409).json({
                    pesan: `Kursi ${nomorBentrok} sudah dipesan pelanggan lain`
                });
            }

            daftarNomorKursi = cekKursiKendaraan.rows.map((item) => item.nomor_kursi);
            totalHarga = Number(jadwal.harga) * daftarIdKursi.length;
        } else {
            const cekDoubleBooking = await client.query(
                `SELECT p.id_pemesanan
                FROM pemesanan p
                JOIN jadwal j2 ON p.id_jadwal = j2.id_jadwal
                WHERE j2.id_kendaraan = $1
                  AND p.status_pemesanan NOT IN ('ditolak', 'dibatalkan')
                  AND j2.waktu_berangkat < COALESCE($3::timestamp, $2::timestamp + INTERVAL '1 day')
                  AND COALESCE(j2.waktu_kembali, j2.waktu_berangkat + INTERVAL '1 day') > $2::timestamp
                LIMIT 1`,
                [jadwal.id_kendaraan, jadwal.waktu_berangkat, jadwal.waktu_kembali]
            );

            if (cekDoubleBooking.rows.length > 0) {
                await client.query("ROLLBACK");
                return res.status(409).json({
                    pesan: "Kendaraan sudah dipesan pada rentang waktu yang bertabrakan"
                });
            }
        }

        const cekPelanggan = await client.query(
            `SELECT id_pelanggan, nama_pelanggan, nomor_whatsapp
            FROM pelanggan
            WHERE nomor_ktp = $1`,
            [ktpBersih]
        );
        let pelanggan = null;
        if (cekPelanggan.rows.length > 0) {
            const pelangganLama = cekPelanggan.rows[0];
            if (normalisasiNomorWa(pelangganLama.nomor_whatsapp) !== waBersih) {
                await client.query("ROLLBACK");
                return res.status(409).json({
                    pesan: "Nomor KTP sudah terdaftar dengan nomor WhatsApp lain. Gunakan nomor WhatsApp yang sama atau hubungi admin"
                });
            }
            pelanggan = {
                id_pelanggan: pelangganLama.id_pelanggan,
                nama_pelanggan: pelangganLama.nama_pelanggan
            };
        } else {
            const hasilPelanggan = await client.query(
                `INSERT INTO pelanggan (nama_pelanggan, nomor_ktp, nomor_whatsapp, email)
                VALUES ($1, $2, $3, $4)
                RETURNING id_pelanggan, nama_pelanggan`,
                [nama_pelanggan.trim(), ktpBersih, waBersih, emailBersih]
            );
            pelanggan = hasilPelanggan.rows[0];
        }
        const kodePemesanan = buatKodePemesanan();

        const hasilPemesanan = await client.query(
            `INSERT INTO pemesanan (
                kode_pemesanan,
                id_pelanggan,
                id_jadwal,
                lokasi_penjemputan,
                tujuan,
                total_harga,
                status_pemesanan,
                status_pembayaran
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *`,
            [
                kodePemesanan,
                pelanggan.id_pelanggan,
                jadwal.id_jadwal,
                lokasi_penjemputan.trim(),
                tujuan.trim(),
                totalHarga,
                "menunggu",
                "belum_bayar"
            ]
        );

        const pemesananBaru = hasilPemesanan.rows[0];

        if (adalahBus) {
            for (const idKursi of daftarIdKursi) {
                await client.query(
                    `INSERT INTO pemesanan_kursi (id_pemesanan, id_jadwal, id_kendaraan, id_kursi)
                    VALUES ($1, $2, $3, $4)`,
                    [pemesananBaru.id_pemesanan, jadwal.id_jadwal, jadwal.id_kendaraan, idKursi]
                );
            }
        }

        await client.query("COMMIT");

        res.status(201).json({
            pesan: "Pemesanan berhasil dibuat",
            data: {
                ...pemesananBaru,
                nama_pelanggan: pelanggan.nama_pelanggan,
                nama_kendaraan: jadwal.nama_kendaraan,
                nama_kategori: jadwal.nama_kategori,
                waktu_berangkat: jadwal.waktu_berangkat,
                waktu_kembali: jadwal.waktu_kembali,
                kursi: daftarNomorKursi
            }
        });
    } catch (err) {
        await client.query("ROLLBACK");
        if (err.code === "23505") {
            return res.status(409).json({
                pesan: "Kursi atau kode pemesanan sudah digunakan, silakan coba lagi"
            });
        }
        console.error("Gagal memproses checkout pemesanan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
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
                p.tujuan,
                p.total_harga,
                p.status_pemesanan,
                p.status_pembayaran,
                p.dibuat_pada,
                pl.nama_pelanggan,
                pl.nomor_ktp,
                pl.nomor_whatsapp,
                pl.email,
                j.id_jadwal,
                j.waktu_berangkat,
                j.waktu_kembali,
                j.harga AS harga_satuan,
                k.nama_kendaraan,
                k.merek,
                k.nomor_polisi,
                kt.nama_kategori,
                l.nama_layanan,
                r.asal AS rute_asal,
                r.tujuan AS rute_tujuan
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            JOIN jadwal j ON p.id_jadwal = j.id_jadwal
            JOIN kendaraan k ON j.id_kendaraan = k.id_kendaraan
            JOIN kategori kt ON k.id_kategori = kt.id_kategori
            JOIN layanan l ON j.id_layanan = l.id_layanan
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
                j.waktu_berangkat,
                j.waktu_kembali,
                k.nama_kendaraan,
                kt.nama_kategori,
                r.asal AS rute_asal,
                r.tujuan AS rute_tujuan
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            JOIN jadwal j ON p.id_jadwal = j.id_jadwal
            JOIN kendaraan k ON j.id_kendaraan = k.id_kendaraan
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
                j.waktu_berangkat,
                j.waktu_kembali,
                j.harga AS harga_satuan,
                k.id_kendaraan,
                k.nama_kendaraan,
                k.merek,
                k.nomor_polisi,
                kt.nama_kategori,
                l.nama_layanan,
                r.asal AS rute_asal,
                r.tujuan AS rute_tujuan
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            JOIN jadwal j ON p.id_jadwal = j.id_jadwal
            JOIN kendaraan k ON j.id_kendaraan = k.id_kendaraan
            JOIN kategori kt ON k.id_kategori = kt.id_kategori
            JOIN layanan l ON j.id_layanan = l.id_layanan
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
            lokasi_penjemputan,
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
                lokasi_penjemputan,
                tujuan,
                total_harga,
                status_pemesanan,
                status_pembayaran
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *`,
            [
                kode_pemesanan,
                id_pelanggan,
                id_jadwal,
                lokasi_penjemputan,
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
            `UPDATE pemesanan SET kode_pemesanan = $1, id_pelanggan = $2, id_jadwal = $3, lokasi_penjemputan = $4,
                tujuan = $5, total_harga = $6, status_pemesanan = $7, status_pembayaran = $8 WHERE id_pemesanan = $9 RETURNING *`,
            [
                kode_pemesanan,
                id_pelanggan,
                id_jadwal,
                lokasi_penjemputan,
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
