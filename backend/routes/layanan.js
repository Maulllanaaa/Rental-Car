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

router.post("/", verifikasiAdmin, async(req, res)=>{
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

router.put("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const {id}= req.params;
        const {nama_layanan, deskripsi}= req.body;
        if(!nama_layanan){
            return res.status(400).json({
                pesan : "wajib diisi"
            });
        }
        const result = await pool.query(`UPDATE layanan SET nama_layanan = $1, deskripsi = $2 WHERE id_layanan = $3 RETURNING*`, [nama_layanan, deskripsi, id]);
        if(result.rows.length === 0 ){
            return res.status(404).json({
                pesan : "layanan tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "data berhasil diubah",
            data : result.rows[0]
        });
    }catch(err){
        console.error("terjadi kesalhan saat mengubah data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const {id}= req.params;
        const result = await pool.query("DELETE FROM layanan WHERE id_layanan = $1 RETURNING *",[id]);
        if(result.rows.length === 0 ){
            return res.status(404).json({
                pesan : "data tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "data berhasil dihapus",
            data : result.rows[0]
        })
    }catch(err){
        if(err.code === "23503"){
            return res.status(409).json({pesan : "Layanan masih digunakan pada jadwal"});
        }
        console.error("terjadi kesalhan saat menghapus data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalhan pada server"
        });
    }
});

module.exports = router;