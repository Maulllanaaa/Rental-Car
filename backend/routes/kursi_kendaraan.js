const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", async(req, res)=> {
    try {
        const result = await pool.query(
            "SELECT * FROM kursi_kendaraan ORDER BY id_kursi ASC");
        res.status(200).json(result.rows);
    }catch(err) {
        console.error("Terjadi kesalahan saat mengambil data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.get("/:id", async(req, res)=> {
    try {
        const{ id }= req.params;
        const result = await pool.query(
            "SELECT * FROM kursi_kendaraan WHERE id_kursi = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Kursi kendaraan tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    }catch(err) {
        console.error("Terjadi kesalahan saat mengambil data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.post("/", verifikasiAdmin, async(req, res)=> {
    try {
        const {id_kendaraan, nomor_kursi, tipe_kursi}= req.body;
        if (!id_kendaraan || !nomor_kursi) {
            return res.status(400).json({
                pesan : "Kendaraan dan nomor kursi wajib diisi"
            });
        }
        const result = await pool.query(`INSERT INTO kursi_kendaraan (id_kendaraan, nomor_kursi, tipe_kursi) VALUES ($1, $2, $3) RETURNING *`,
            [
                id_kendaraan,
                nomor_kursi,
                tipe_kursi || null
            ]);
        res.status(201).json({
            pesan : "Kursi kendaraan berhasil ditambahkan",
            data: result.rows[0]
        });
    }catch(err) {
        console.error("Terjadi kesalahan saat menambahkan data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const {id_kendaraan, nomor_kursi, tipe_kursi}= req.body;
        if (!id_kendaraan || !nomor_kursi) {
            return res.status(400).json({
                pesan: "Kendaraan dan nomor kursi wajib diisi"
            });
        }
        const result = await pool.query(`UPDATE kursi_kendaraan SET id_kendaraan = $1, nomor_kursi = $2, tipe_kursi = $3 WHERE id_kursi = $4 RETURNING *`,
            [
                id_kendaraan,
                nomor_kursi,
                tipe_kursi || null,
                id
            ]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Kursi kendaraan tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Kursi kendaraan berhasil diperbarui",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Terjadi kesalahan saat mengubah data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query("DELETE FROM kursi_kendaraan WHERE id_kursi = $1 RETURNING *", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Kursi kendaraan tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Kursi kendaraan berhasil dihapus",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Terjadi kesalahan saat menghapus data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;