const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", verifikasiAdmin, async(req, res)=> {
    try {
        const result = await pool.query("SELECT * FROM pembayaran ORDER BY id_pembayaran ASC");
        res.status(200).json(result.rows);
    }catch(err) {
        console.error("Gagal mengambil data pembayaran:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.get("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query("SELECT * FROM pembayaran WHERE id_pembayaran = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Pembayaran tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error("Gagal mengambil pembayaran:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.post("/", async(req, res)=> {
    try {
        const {id_pemesanan, metode_pembayaran, jumlah_bayar, bukti_pembayaran}= req.body;
        if (!id_pemesanan || !metode_pembayaran || jumlah_bayar === undefined || jumlah_bayar === null){
            return res.status(400).json({
                pesan : "Data wajib harus diisi"
            });
        }
        const result = await pool.query(`INSERT INTO pembayaran (id_pemesanan, metode_pembayaran, jumlah_bayar, bukti_pembayaran, status_pembayaran) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [
                id_pemesanan,
                metode_pembayaran,
                jumlah_bayar,
                bukti_pembayaran || null,
                "menunggu"
            ]);
        res.status(201).json({
            pesan : "Pembayaran berhasil ditambahkan",
            data  : result.rows[0]
        });
    }catch(err) {
        console.error("Gagal menambahkan pembayaran:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const {metode_pembayaran, jumlah_bayar, bukti_pembayaran, status_pembayaran, id_admin} =req.body;
        if (!metode_pembayaran || jumlah_bayar === undefined || !status_pembayaran){
            return res.status(400).json({
                pesan : "Data wajib harus diisi"
            });
        }
        const result = await pool.query(`UPDATE pembayaran SET metode_pembayaran = $1, jumlah_bayar = $2, bukti_pembayaran = $3,
                status_pembayaran = $4, id_admin = $5, waktu_verifikasi = CURRENT_TIMESTAMP WHERE id_pembayaran = $6 RETURNING *`,
            [
                metode_pembayaran,
                jumlah_bayar,
                bukti_pembayaran || null,
                status_pembayaran,
                id_admin || null,
                id
            ]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Pembayaran tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Pembayaran berhasil diperbarui",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Gagal memperbarui pembayaran:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query(`DELETE FROM pembayaran WHERE id_pembayaran = $1 RETURNING *`, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Pembayaran tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Pembayaran berhasil dihapus",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Gagal menghapus pembayaran:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;