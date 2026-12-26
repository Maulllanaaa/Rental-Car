const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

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
        if(result.rows.length === 0){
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

router.post("/", verifikasiAdmin, async(req, res)=>{
    try{
        const {nama_kategori, deskripsi} = req.body;
        if(!nama_kategori){
            return res.status(400).json({
                pesan : "nama wajib diisi"
            });
        }
        const result= await pool.query(`INSERT INTO kategori (nama_kategori, deskripsi) VALUES ($1, $2) RETURNING*`, [nama_kategori, deskripsi]);
        res.status(201).json({
            pesan : "berhasil ditambahkan",
            data : result.rows[0]
        });
    }catch(err){
        if(err.code === "23505"){
            return res.status(409).json({pesan : "Nama kategori sudah ada"});
        }
        console.error("terjadi kesalhan sata menambahkan data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const{id}= req.params;
        const{nama_kategori, deskripsi} = req.body;
        if(!nama_kategori){
            return res.status(400).json({
                pesan : "wajib diisi"
            });
        }
        const result = await pool.query(`UPDATE kategori SET nama_kategori = $1, deskripsi = $2 WHERE id_kategori = $3 RETURNING*`, [nama_kategori, deskripsi, id]);
        if(result.rows.length === 0 ){
            return res.status(404).json({
                pesan : "data tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "data berhasil diuabah",
            data : result.rows[0]
        });
    }catch(err){
        console.error("terjadi kesalhan saat mengubah data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});


router.delete("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const{id}= req.params;
        const result = await pool.query(`DELETE FROM kategori WHERE id_kategori = $1 RETURNING*`, [id]);
        if(result.rows.length === 0 ){
            return res.status(404).json({
                pesan : "data tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "data berhasil dihapus",
            data : result.rows[0]
        });
    }catch(err){
        if(err.code === "23503"){
            return res.status(409).json({pesan : "Kategori masih digunakan oleh data kendaraan"});
        }
        console.error("terjadi kesalhan saat menghapus data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahn pada server"
        });
    }
});


module.exports = router;