const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", async (req, res)=> {
    try {
        const result = await pool.query("SELECT * FROM jadwal ORDER BY id_jadwal ASC");
        res.status(200).json(result.rows);
    } catch (err) {
        console.error("Terjadi keslahan saat mengambil data", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});
router.get("/:id", async (req, res)=> {
    try {
        const { id }= req.params;
        const result = await pool.query(
            "SELECT * FROM jadwal WHERE id_jadwal = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Jadwal tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error("Terjadi keslahan saat mengambil data", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});



module.exports = router;