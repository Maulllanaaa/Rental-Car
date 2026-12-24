const fs = require("fs");
const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");
const uploadGambar = require("../middleware/upload");

function normalisasiNomorWa(nomor) {
    let hasil = String(nomor || "").replace(/\D/g, "");
    if (hasil.startsWith("62")) {
        hasil = "0" + hasil.slice(2);
    }
    return hasil;
}

function hapusFileJikaAda(file) {
    if (file && file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
    }
}

router.get("/", verifikasiAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                pb.*,
                p.kode_pemesanan,
                p.total_harga,
                p.status_pemesanan,
                pl.nama_pelanggan,
                pl.nomor_whatsapp,
                a.nama_admin
            FROM pembayaran pb
            JOIN pemesanan p ON pb.id_pemesanan = p.id_pemesanan
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            LEFT JOIN admin a ON pb.id_admin = a.id_admin
            ORDER BY pb.dibuat_pada DESC, pb.id_pembayaran DESC
        `);
        res.status(200).json(result.rows);
    } catch (err) {
        console.error("Gagal mengambil data pembayaran:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.get("/:id", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `SELECT
                pb.*,
                p.kode_pemesanan,
                p.total_harga,
                pl.nama_pelanggan,
                pl.nomor_whatsapp,
                a.nama_admin
            FROM pembayaran pb
            JOIN pemesanan p ON pb.id_pemesanan = p.id_pemesanan
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            LEFT JOIN admin a ON pb.id_admin = a.id_admin
            WHERE pb.id_pembayaran = $1`,
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Pembayaran tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error("Gagal mengambil pembayaran:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.post("/", uploadGambar.single("bukti_pembayaran"), async (req, res) => {
    const client = await pool.connect();
    try {
        const { kode_pemesanan, verifikasi, metode_pembayaran, jumlah_bayar } = req.body;

        if (!kode_pemesanan?.trim() || !verifikasi?.trim() || !metode_pembayaran?.trim()) {
            hapusFileJikaAda(req.file);
            return res.status(400).json({
                pesan: "Kode booking, verifikasi WhatsApp/KTP, dan metode pembayaran wajib diisi"
            });
        }

        const metodeValid = ["transfer_bank", "tunai"];
        if (!metodeValid.includes(metode_pembayaran)) {
            hapusFileJikaAda(req.file);
            return res.status(400).json({
                pesan: "Metode pembayaran tidak valid"
            });
        }

        if (metode_pembayaran === "transfer_bank" && !req.file) {
            return res.status(400).json({
                pesan: "Bukti transfer wajib diunggah untuk metode transfer bank"
            });
        }

        await client.query("BEGIN");

        const hasilPemesanan = await client.query(
            `SELECT
                p.id_pemesanan,
                p.kode_pemesanan,
                p.total_harga,
                p.status_pemesanan,
                p.status_pembayaran,
                pl.nomor_ktp,
                pl.nomor_whatsapp
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            WHERE UPPER(p.kode_pemesanan) = UPPER($1)
            FOR UPDATE OF p`,
            [kode_pemesanan.trim()]
        );

        if (hasilPemesanan.rows.length === 0) {
            await client.query("ROLLBACK");
            hapusFileJikaAda(req.file);
            return res.status(404).json({
                pesan: "Pemesanan tidak ditemukan"
            });
        }

        const pemesanan = hasilPemesanan.rows[0];
        const waCocok = normalisasiNomorWa(verifikasi) === normalisasiNomorWa(pemesanan.nomor_whatsapp);
        const ktpCocok = verifikasi.trim() === pemesanan.nomor_ktp;

        if (!waCocok && !ktpCocok) {
            await client.query("ROLLBACK");
            hapusFileJikaAda(req.file);
            return res.status(403).json({
                pesan: "Verifikasi nomor WhatsApp atau KTP tidak sesuai"
            });
        }

        if (pemesanan.status_pemesanan === "ditolak" || pemesanan.status_pemesanan === "dibatalkan") {
            await client.query("ROLLBACK");
            hapusFileJikaAda(req.file);
            return res.status(409).json({
                pesan: "Pemesanan sudah dibatalkan atau ditolak"
            });
        }

        if (pemesanan.status_pembayaran === "lunas") {
            await client.query("ROLLBACK");
            hapusFileJikaAda(req.file);
            return res.status(409).json({
                pesan: "Pemesanan ini sudah lunas"
            });
        }

        if (pemesanan.status_pembayaran === "menunggu_verifikasi") {
            await client.query("ROLLBACK");
            hapusFileJikaAda(req.file);
            return res.status(409).json({
                pesan: "Pembayaran sudah dikirim dan sedang menunggu verifikasi"
            });
        }

        const nominalBayar = Number(pemesanan.total_harga);
        if (jumlah_bayar !== undefined && jumlah_bayar !== "" && Number(jumlah_bayar) !== nominalBayar) {
            await client.query("ROLLBACK");
            hapusFileJikaAda(req.file);
            return res.status(400).json({
                pesan: `Jumlah pembayaran harus sesuai total tagihan sebesar Rp ${nominalBayar.toLocaleString("id-ID")}`
            });
        }

        const namaFileBukti = req.file ? req.file.filename : null;

        const result = await client.query(
            `INSERT INTO pembayaran (id_pemesanan, metode_pembayaran, jumlah_bayar, bukti_pembayaran, status_pembayaran)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [
                pemesanan.id_pemesanan,
                metode_pembayaran,
                nominalBayar,
                namaFileBukti,
                "menunggu"
            ]
        );

        await client.query(
            `UPDATE pemesanan SET status_pembayaran = 'menunggu_verifikasi' WHERE id_pemesanan = $1`,
            [pemesanan.id_pemesanan]
        );

        await client.query("COMMIT");

        res.status(201).json({
            pesan: "Pembayaran berhasil dikirim dan menunggu verifikasi admin",
            data: result.rows[0]
        });
    } catch (err) {
        await client.query("ROLLBACK");
        hapusFileJikaAda(req.file);
        console.error("Gagal menambahkan pembayaran:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    } finally {
        client.release();
    }
});

router.put("/:id", verifikasiAdmin, async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { status_pembayaran } = req.body;
        const statusValid = ["menunggu", "terverifikasi", "ditolak"];

        if (!statusValid.includes(status_pembayaran)) {
            return res.status(400).json({
                pesan: "Status pembayaran tidak valid"
            });
        }

        await client.query("BEGIN");

        const result = await client.query(
            `UPDATE pembayaran
            SET status_pembayaran = $1,
                id_admin = $2,
                waktu_verifikasi = CURRENT_TIMESTAMP
            WHERE id_pembayaran = $3
            RETURNING *`,
            [status_pembayaran, req.admin.id_admin, id]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                pesan: "Pembayaran tidak ditemukan"
            });
        }

        const dataPembayaran = result.rows[0];
        let statusBayarPemesanan = "menunggu_verifikasi";
        if (status_pembayaran === "terverifikasi") {
            statusBayarPemesanan = "lunas";
        } else if (status_pembayaran === "ditolak") {
            statusBayarPemesanan = "ditolak";
        }

        await client.query(
            `UPDATE pemesanan SET status_pembayaran = $1 WHERE id_pemesanan = $2`,
            [statusBayarPemesanan, dataPembayaran.id_pemesanan]
        );

        await client.query("COMMIT");

        res.status(200).json({
            pesan: "Pembayaran berhasil diverifikasi",
            data: dataPembayaran
        });
    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Gagal memperbarui pembayaran:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    } finally {
        client.release();
    }
});

router.delete("/:id", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`DELETE FROM pembayaran WHERE id_pembayaran = $1 RETURNING *`, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Pembayaran tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan: "Pembayaran berhasil dihapus",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Gagal menghapus pembayaran:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;
