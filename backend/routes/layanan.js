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

module.exports = router;