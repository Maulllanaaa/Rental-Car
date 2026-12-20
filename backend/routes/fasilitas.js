const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", async(req, res)=>{
    try{
        const result = await pool.query("SELECT * FROM fasilitas");
        res.status(200).json(result.rows);
    }catch(err){
        console.error("terjadi kesalah saat mengambil data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});

router.get("/:id", async(req, res)=>{
    try{
        const{id} = req.params;
        const result = await pool.query("SELECT * FROM kendaraan WHERE id_kendaraan = $1", [id]);
        if(result.rows.length === 0){
            return res.status(404).json({
                pesan : "fasilitas tidak ditemukan"
            });
        }
    }catch(err){
        console.error("terjadi kesalah saat mengambil data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});

router.post("/", verifikasiAdmin, async(req, res)=>{
    try{
        const{nama_fasilitas} = req.body;
        if(!nama_fasilitas){
            return res.status(400).json({
                pesan : "nama fasiltas wajib diisi"
            });
        }
        const result = await pool.query(`INSERT INTO fasilitas (nama_fasilitas) VALUES ($1) RETURNING*`,[nama_fasilitas]);
        res.status(201).json({
            pesan : "data berhsil ditambahkan", 
            data : result.rows[0]
        });
    }catch(err){
        console.error("terjadi kesalah saat menambah data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});

module.exports = router;

