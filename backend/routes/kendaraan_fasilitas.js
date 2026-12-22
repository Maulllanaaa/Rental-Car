const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", async(req, res)=>{
    try{
        const result = await pool.query(`
            SELECT kf.id_kendaraan_fasilitas, kf.id_kendaraan, k.nama_kendaraan, kf.id_fasilitas, f.nama_fasilitas
            FROM kendaraan_fasilitas kf JOIN kendaraan k ON kf.id_kendaraan = k.id_kendaraan JOIN fasilitas f
            ON kf.id_fasilitas = f.id_fasilitas ORDER BY kf.id_kendaraan_fasilitas
            `)
            res.status(200),json(result.rows);
    }catch(err){
        console.error("terjadi keslahan saat mengambil data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalhan pada server"
        });
    }
});

router.get("/:id", async(req, res)=>{
    try{
        const {id}= req.params;
        const result = await pool.query(`SELECT kf.id_kendaraan_fasilitas, kf.id_kendaraan, k.nama_kendaraan, kf.id_fasilitas, f.nama_fasilitas
            FROM kendaraan_fasilitas kf JOIN kendaraan k ON kf.id_kendaraan = k.id_kendaraan
            JOIN fasilitas f ON kf.id_fasilitas = f.id_fasilitas WHERE kf.id_kendaraan_fasilitas = $1`,
            [id]);
         if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Data kendaraan fasilitas tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    }catch(err){
        console.error("terjadi kesalahan saat mengambil data", err.message);
        res.status(500).json({
            pesan: "terjadi kesalahan pada server"
        });
    }
})

module.exports = router;