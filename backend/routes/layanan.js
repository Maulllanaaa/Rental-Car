const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", async(req, res)=>{
    try{
        const result = await pool.query("SELECT * FROM layanan");
        res.status(200).json(result.rows);
    }catch(err){
        console.error("terjadi keslahan saat mengambil data", err.message);
        res.status(500).json({
            pesan :"terjadi kesalahan pada server"
        });
    }
});

router.get("/:id", async(req, res)=>{
    try{
        const {id}= req.params;
        const result = await pool.query("SELECT * FROM layanan WHERE id_layanan = $1", [id]);
        if(result.rows.length === 0){
            return res.status(404).json({
                pesan : "layanan tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    }catch(err){
        console.error("terjadi kesalahan saat mengambil data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalhan pada serevr"
        });
    }
});

routrer.post("/", verifikasiAdmin, async(req, res)=>{
    try{
        const {nama_layanan, deskripsi}= req.body;
        if(!nama_layanan){
            return res.status(400).json({
                pesan : "nama layanan wajib diisi"
            });
        }
        const result = await pool.query(`INSERT INTO layanan (nama_layanan, deskripsi) VALUES ($1, $2) RETURNING*`, [nama_layanan, deskripsi]);
        res.status(201).json({
            pesan : "data berhasil ditambahkan",
            data : result.rows[0]
        });
    }catch(err){
        console.error("terjadi kesalahan saat menambahkan data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan saat pada server"
        });
    }
});

module.exports = router;