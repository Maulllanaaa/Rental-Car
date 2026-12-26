const fs = require("fs");
const path = require("path");
const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");
const {uploadBukti, validasiDanRapikanGambar, folderBukti} = require("../middleware/upload");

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

function hapusBuktiByNama(namaFile) {
    if (!namaFile) return;
    const pathBukti = path.join(folderBukti, path.basename(namaFile));
    if (fs.existsSync(pathBukti)) {
        fs.unlinkSync(pathBukti);
    }
}

function statusPemesananDariPembayaran(statusPembayaran) {
    if (!statusPembayaran) return "belum_bayar";
    if (statusPembayaran === "menunggu") return "menunggu_verifikasi";
    if (statusPembayaran === "terverifikasi") return "lunas";
    return "ditolak";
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

router.get("/:id/bukti", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            "SELECT bukti_pembayaran FROM pembayaran WHERE id_pembayaran = $1",
            [id]
        );
        if (result.rows.length === 0 || !result.rows[0].bukti_pembayaran) {
            return res.status(404).json({
                pesan: "Bukti pembayaran tidak ditemukan"
            });
        }
        const namaFile = path.basename(result.rows[0].bukti_pembayaran);
        const pathFile = path.resolve(folderBukti, namaFile);
        if (!pathFile.startsWith(path.resolve(folderBukti) + path.sep) || !fs.existsSync(pathFile)) {
            return res.status(404).json({
                pesan: "File bukti pembayaran tidak ditemukan"
            });
        }
        res.sendFile(pathFile);
    } catch (err) {
        console.error("Gagal mengambil bukti pembayaran:", err.message);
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

router.post("/", uploadBukti.single("bukti_pembayaran"), validasiDanRapikanGambar, async (req, res) => {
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

        if (pemesanan.status_pembayaran === "menunggu_verifikasi") {
            await client.query("ROLLBACK");
            hapusFileJikaAda(req.file);
            return res.status(409).json({
                pesan: "Pembayaran sebelumnya sedang menunggu verifikasi admin"
            });
        }

        if (pemesanan.status_pembayaran === "lunas") {
            await client.query("ROLLBACK");
            hapusFileJikaAda(req.file);
            return res.status(409).json({
                pesan: "Pemesanan ini sudah lunas"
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
        const statusValid = ["terverifikasi", "ditolak"];

        if (!statusValid.includes(status_pembayaran)) {
            return res.status(400).json({
                pesan: "Status pembayaran tidak valid"
            });
        }

        await client.query("BEGIN");

        const cekLama = await client.query(
            `SELECT pb.id_pembayaran, pb.id_pemesanan, pb.status_pembayaran, p.status_pemesanan
            FROM pembayaran pb
            JOIN pemesanan p ON pb.id_pemesanan = p.id_pemesanan
            WHERE pb.id_pembayaran = $1
            FOR UPDATE OF pb, p`,
            [id]
        );

        if (cekLama.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                pesan: "Pembayaran tidak ditemukan"
            });
        }

        const dataLama = cekLama.rows[0];
        if (dataLama.status_pembayaran !== "menunggu") {
            await client.query("ROLLBACK");
            return res.status(409).json({
                pesan: `Pembayaran dengan status ${dataLama.status_pembayaran} tidak dapat diubah lagi`
            });
        }

        if (dataLama.status_pemesanan === "ditolak" || dataLama.status_pemesanan === "dibatalkan") {
            await client.query("ROLLBACK");
            return res.status(409).json({
                pesan: "Pembayaran tidak dapat diverifikasi karena pemesanan sudah ditolak atau dibatalkan"
            });
        }

        const result = await client.query(
            `UPDATE pembayaran
            SET status_pembayaran = $1,
                id_admin = $2,
                waktu_verifikasi = CURRENT_TIMESTAMP
            WHERE id_pembayaran = $3
            RETURNING *`,
            [status_pembayaran, req.admin.id_admin, id]
        );

        const dataPembayaran = result.rows[0];
        const statusBayarPemesanan = status_pembayaran === "terverifikasi" ? "lunas" : "ditolak";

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
    const client = await pool.connect();
    try {
        const { id } = req.params;
        await client.query("BEGIN");

        const dataPembayaran = await client.query(
            `SELECT id_pembayaran, id_pemesanan, bukti_pembayaran
            FROM pembayaran
            WHERE id_pembayaran = $1
            FOR UPDATE`,
            [id]
        );
        if (dataPembayaran.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                pesan: "Pembayaran tidak ditemukan"
            });
        }

        const pembayaran = dataPembayaran.rows[0];
        await client.query(
            "SELECT id_pemesanan FROM pemesanan WHERE id_pemesanan = $1 FOR UPDATE",
            [pembayaran.id_pemesanan]
        );
        const result = await client.query(
            "DELETE FROM pembayaran WHERE id_pembayaran = $1 RETURNING *",
            [id]
        );
        const pembayaranTersisa = await client.query(
            `SELECT status_pembayaran
            FROM pembayaran
            WHERE id_pemesanan = $1
            ORDER BY dibuat_pada DESC, id_pembayaran DESC
            LIMIT 1`,
            [pembayaran.id_pemesanan]
        );
        const statusPemesanan = statusPemesananDariPembayaran(
            pembayaranTersisa.rows[0]?.status_pembayaran
        );
        await client.query(
            "UPDATE pemesanan SET status_pembayaran = $1 WHERE id_pemesanan = $2",
            [statusPemesanan, pembayaran.id_pemesanan]
        );

        await client.query("COMMIT");
        try {
            hapusBuktiByNama(pembayaran.bukti_pembayaran);
        } catch (errorFile) {
            console.error("Gagal menghapus bukti pembayaran:", errorFile.message);
        }

        res.status(200).json({
            pesan: "Pembayaran berhasil dihapus",
            data: result.rows[0]
        });
    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Gagal menghapus pembayaran:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    } finally {
        client.release();
    }
});

module.exports = router;
