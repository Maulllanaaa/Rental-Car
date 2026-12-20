const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = requeri("../middleware/auth")

router.get("/", async (req, res)=>{
    try{
        const result = await pool.query("SELECT * FROM kendaraan");
        res.json(result.rows);
    }catch(err){
        console.log(err.massage);
        res.status(500).json({error:"Terjadi kesalahan pada server"});
    }
});

router.get("/:id", async(req, res)=>{
    try{
        const { id } = req.params;
        const result = await pool.query("SELECT * FROM kendaraan WHERE id_kendaraan = $1",[id]);
        res.json(result.rows);
    }catch(err){
        console.log(error.massage);
        res.status(500).json({error:"Terjadi kesalahan pada server"})
    }
});
module.exports = router;