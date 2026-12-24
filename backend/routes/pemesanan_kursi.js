const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", verifikasiAdmin, async(req, res)=> {
    try {
        const result = await pool.query("SELECT * FROM pemesanan_kursi ORDER BY id_pemesanan_kursi ASC");
        res.status(200).json(result.rows);
    }catch(err) {
        console.error("Gagal mengambil data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.get("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query("SELECT * FROM pemesanan_kursi WHERE id_pemesanan_kursi = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Data pemesanan kursi tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    }catch(err) {
        console.error("Gagal mengambil data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.post("/", verifikasiAdmin, async(req, res)=> {
    try {
        const {id_pemesanan, id_jadwal, id_kendaraan, id_kursi}= req.body;
        if (!id_pemesanan || !id_jadwal || !id_kendaraan || !id_kursi){
            return res.status(400).json({
                pesan : "Semua data wajib diisi"
            });
        }
        const result = await pool.query(`INSERT INTO pemesanan_kursi (id_pemesanan, id_jadwal, id_kendaraan, id_kursi) VALUES ($1, $2, $3, $4) RETURNING *`,
            [id_pemesanan,id_jadwal,id_kendaraan,id_kursi]);
        res.status(201).json({
            pesan : "Pemesanan kursi berhasil ditambahkan",
            data : result.rows[0]
        });
    } catch (err) {
        console.error("Gagal menambahkan data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const {id_pemesanan, id_jadwal, id_kendaraan, id_kursi}= req.body;
        if (!id_pemesanan || !id_jadwal || !id_kendaraan || !id_kursi){
            return res.status(400).json({
                pesan : "Semua data wajib diisi"
            });
        }
        const result = await pool.query(`UPDATE pemesanan_kursi SET id_pemesanan = $1, id_jadwal = $2, id_kendaraan = $3, id_kursi = $4 WHERE id_pemesanan_kursi = $5 RETURNING *`,
            [id_pemesanan, id_jadwal, id_kendaraan, id_kursi, id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Data pemesanan kursi tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Pemesanan kursi berhasil diperbarui",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Gagal memperbarui data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query(`DELETE FROM pemesanan_kursi WHERE id_pemesanan_kursi = $1 RETURNING *`, [id]); 
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Data pemesanan kursi tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Pemesanan kursi berhasil dihapus",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Gagal menghapus data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;