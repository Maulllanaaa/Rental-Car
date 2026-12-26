const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM rute ORDER BY id_rute ASC");
        res.status(200).json(result.rows);
    } catch (err) {
        console.error("Terjadi kesalahan saat mengmbil data", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query("SELECT * FROM rute WHERE id_rute = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Rute tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error("Terjadi keslahan saat mengmbil data", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.post("/", verifikasiAdmin, async (req, res) => {
    try {
        const { asal, tujuan, deskripsi } = req.body;
        if (!asal || !tujuan) {
            return res.status(400).json({
                pesan: "Asal dan tujuan wajib diisi"
            });
        }
        const result = await pool.query(`INSERT INTO rute (asal, tujuan, deskripsi) VALUES ($1, $2, $3) RETURNING *`, [asal, tujuan, deskripsi || null]);
        res.status(201).json({
            pesan: "Rute berhasil ditambahkan",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Terjadi kesalahan saat menambhkan data", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { asal, tujuan, deskripsi } = req.body;
        if (!asal || !tujuan) {
            return res.status(400).json({
                pesan: "Asal dan tujuan wajib diisi"
            });
        }
        const result = await pool.query(`UPDATE rute SET asal = $1, tujuan = $2, deskripsi = $3 WHERE id_rute = $4 RETURNING *`, [asal, tujuan, deskripsi || null, id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Rute tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan: "Rute berhasil diubah",
            data: result.rows[0]
        });

    } catch (err) {
        console.error("Terjadi keslahan saat mengubah data", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`DELETE FROM rute WHERE id_rute = $1 RETURNING *`, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Rute tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan: "Rute berhasil dihapus",
            data: result.rows[0]
        });
    } catch (err) {
        if (err.code === "23503") {
            return res.status(409).json({pesan: "Rute masih digunakan pada jadwal"});
        }
        console.error("Terjadi kesalahan saat menghapus data", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;