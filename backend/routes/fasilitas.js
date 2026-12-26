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
        const result = await pool.query("SELECT * FROM fasilitas WHERE id_fasilitas = $1", [id]);
        if(result.rows.length === 0){
            return res.status(404).json({
                pesan : "fasilitas tidak ditemukan"
       });     
        }
        res.status(200).json(result.rows[0]);    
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
        if(err.code === "23505"){
            return res.status(409).json({pesan : "Nama fasilitas sudah ada"});
        }
        console.error("terjadi kesalah saat menambah data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const{id}=req.params;
        const{nama_fasilitas}=req.body;
        if(!nama_fasilitas){
            return res.status(400).json({
                pesan : "nama fasilitas wajib diisi"
            });
        }
        const result = await pool.query(`UPDATE fasilitas SET nama_fasilitas=$1 WHERE id_fasilitas=$2 RETURNING*`,[nama_fasilitas, id]);
        if(result.rows.length === 0){
            return res.status(404).json({
                pesan : "fasilitas tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "data berhasil di perbaharui",
            data : result.rows[0]
        });
    }catch(err){
        console.error("terjadi kesalhan saat mengubah data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        })
    }
});

router.delete("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const{id}=req.params;
        const result = await pool.query(`DELETE FROM fasilitas WHERE id_fasilitas=$1 RETURNING*`,[id]);
        if(result.rows.length === 0){
            return res.status(404).json({
                pesan : "fasilitas tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "data berhsil dihapus"
        });
    }catch(err){
        if(err.code === "23503"){
            return res.status(409).json({pesan : "Fasilitas masih digunakan pada kendaraan"});
        }
        console.error("terjadi kesalahan saat hapus data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});

module.exports = router;

