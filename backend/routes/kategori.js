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

module.exports = router;