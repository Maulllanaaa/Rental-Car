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
        if(result.rows.length === 0){
            return res.status(404).json({
                pesan : "kendaraan tidak ditemukan"
            });
        }
        res.json(result.rows[0]);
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

router.put("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const{id} = req.params;
        const{id_kategori, nama_kendaraan, merek, nomor_polisi, 
            kapasitas, harga_per_hari, harga_per_perjalanan, deskripsi,
            gambar, status
        } = req.body;
        const result = await pool.query(
            `UPDATE kendaraan SET
                id_kategori = $1,
                nama_kendaraan = $2,
                merek = $3,
                nomor_polisi = $4,
                kapasitas = $5,
                harga_per_hari = $6,
                harga_per_perjalanan = $7,
                deskripsi = $8,
                gambar = $9,
                status = $10
                WHERE id_kendaraan = $11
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
                status,
                id
                ]
        );
        if(result.rows.length === 0){
            return res.status(404).json({
                pesan : "kendaraan tidak ditemukan"
            });
        }
        res.json({
            pesan : "kendaraan berhasil diperbaharui",
            data: result.rows[0]
        });
    }catch(err){
        console.error(err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const {id} = req.params;
        const result= await pool.query(`DELETE FROM kendaraan WHERE id_kendaraan = $1 RETURNING*`,[id]);
        if(result.rows.length === 0){
            return res.status(404).json({
                pesan : "kendaran tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan: "kendaraan berhasil dihapus",
            data: result.rows[0]
        });
    }catch(err){
        console.error("error delete", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahn pada server"
        });
    }
});

module.exports = router;