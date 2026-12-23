const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");
const uploadGambar = require("../middleware/upload");

router.get("/", async (req, res)=>{
    try{
        const { id_kategori, kategori, status } = req.query;
        const kondisi = [];
        const nilai = [];

        if (id_kategori) {
            nilai.push(id_kategori);
            kondisi.push(`k.id_kategori = $${nilai.length}`);
        }
        if (kategori) {
            nilai.push(kategori);
            kondisi.push(`LOWER(kt.nama_kategori) = LOWER($${nilai.length})`);
        }
        if (status) {
            nilai.push(status);
            kondisi.push(`k.status = $${nilai.length}`);
        }

        const whereClause = kondisi.length > 0 ? `WHERE ${kondisi.join(" AND ")}` : "";
        const result = await pool.query(
            `SELECT k.*, kt.nama_kategori
            FROM kendaraan k
            JOIN kategori kt ON k.id_kategori = kt.id_kategori
            ${whereClause}
            ORDER BY k.id_kendaraan ASC`,
            nilai
        );
        res.json(result.rows);
    }catch(err){
        console.log(err.message);
        res.status(500).json({error:"Terjadi kesalahan pada server"});
    }
});

router.get("/:id/fasilitas", async(req, res)=>{
    try{
        const { id } = req.params;
        const result = await pool.query(
            `SELECT f.id_fasilitas, f.nama_fasilitas
            FROM kendaraan_fasilitas kf
            JOIN fasilitas f ON kf.id_fasilitas = f.id_fasilitas
            WHERE kf.id_kendaraan = $1
            ORDER BY f.nama_fasilitas ASC`,
            [id]
        );
        res.status(200).json(result.rows);
    }catch(err){
        console.error(err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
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

router.post("/", verifikasiAdmin, uploadGambar.single("gambar"), async(req, res)=>{
    try{
        const{
            id_kategori, nama_kendaraan, merek, nomor_polisi, kapasitas, harga_per_hari, harga_per_perjalanan, deskripsi, 
            gambar, status
        } = req.body;
        const namaGambar = req.file ? req.file.filename : (gambar || null);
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
                harga_per_hari || 0,
                harga_per_perjalanan || 0,
                deskripsi,
                namaGambar,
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

router.put("/:id", verifikasiAdmin, uploadGambar.single("gambar"), async(req, res)=>{
    try{
        const{id} = req.params;
        const{id_kategori, nama_kendaraan, merek, nomor_polisi, 
            kapasitas, harga_per_hari, harga_per_perjalanan, deskripsi,
            gambar, status
        } = req.body;
        const namaGambar = req.file ? req.file.filename : gambar;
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
                gambar = COALESCE($9, gambar),
                status = $10
                WHERE id_kendaraan = $11
                RETURNING *`,
                [
                id_kategori,
                nama_kendaraan,
                merek,
                nomor_polisi,
                kapasitas,
                harga_per_hari || 0,
                harga_per_perjalanan || 0,
                deskripsi,
                namaGambar || null,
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