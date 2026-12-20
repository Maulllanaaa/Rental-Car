const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth")

router.get("/", async (req, res)=>{
    try{
        const result = await pool.query("SELECT * FROM kendaraan");
        res.json(result.rows);
    }catch(err){
        console.log(err.message);
        res.status(500).json({error:"Terjadi kesalahan pada server"});
    }
});

router.get("/:id", async(req, res)=>{
    try{
        const { id } = req.params;
        const result = await pool.query("SELECT * FROM kendaraan WHERE id_kendaraan = $1",[id]);
        res.json(result.rows);
    }catch(err){
        console.log(err.message);
        res.status(500).json({error:"Terjadi kesalahan pada server"})
    }
});

router.post("/", verifikasiAdmin, async(req, res)=>{
    try{
        const{
            id_kategori, nama_kendaraan, merek, nomor_polisi, kapasitas, harga_per_hari, harga_per_perjalanan, deskripsi, 
            gambar, status
        } = req.body;
        const result = await pool.query(
            `INSERT INTO kendaraan (
                id_kategori, 
                nama_kendaraan,
                merek,
                nomor_polisi,
                kapasitas,
                harga_per_hari,
                harga_per_perjalanan,
                deskripsi,
                gambar,
                status
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING *`,
            [
                id_kategori,
                nama_kendaraan,
                merek,
                nomor_polisi,
                kapasitas,
                harga_per_hari,
                harga_per_perjalanan,
                deskripsi,
                gambar,
                status || "tersedia"
            ]
            );
            res.status(201).json(result.rows[0]);
    }catch(err){
        console.error(err.message);
        res.status(500).json({
            error:"terjadi kesalahan pada server"
        });
    }
});

module.exports = router;