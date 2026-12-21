const express = require("express");
const router = express.Router();
const pool = require("../db");

router.get("/", async(req, res)=>{
    try{
        const result = await pool.query( "SELECT * FROM kategori");
        res.status(200).json(result.rows)
    }catch(err){
        console.error("terjadi ksalahan saat mengambil data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalhan pada server"
        });
    }
});

router.get("/:id", async(req, res)=>{
    try{
        const{id}=req.params;
        const result = await pool.query("SELECT * FROM kategori WHERE id_kategori = $1",[id]);
        if(result.rows.length === o){
            return res.status(404).json({
                pesan : "kategori tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    }catch(err){
        console.error("terjadi kesalahan saat mengambil data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalhan pada server"
        });
    }
});

module.exports = router;