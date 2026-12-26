const fs = require("fs");
const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");
const {uploadKendaraan, validasiDanRapikanGambar} = require("../middleware/upload");
const {BIAYA_SOPIR_PER_HARI} = require("../rental-config");

function hapusFileJikaAda(file){
    if(file && file.path && fs.existsSync(file.path)) fs.unlinkSync(file.path);
}
router.get("/", async(req, res)=>{
    try{
        const {id_kategori, kategori, status} = req.query;
        const kondisi = [];
        const nilai = [];
        if(id_kategori){ nilai.push(id_kategori); kondisi.push(`k.id_kategori = $${nilai.length}`); }
        if(kategori){ nilai.push(kategori); kondisi.push(`LOWER(kt.nama_kategori) = LOWER($${nilai.length})`); }
        if(status){ nilai.push(status); kondisi.push(`k.status = $${nilai.length}`); }
        const whereClause = kondisi.length > 0 ? `WHERE ${kondisi.join(" AND ")}` : "";
        const result = await pool.query(`SELECT k.*, kt.nama_kategori FROM kendaraan k JOIN kategori kt ON k.id_kategori = kt.id_kategori ${whereClause} ORDER BY k.id_kendaraan ASC`, nilai);
        res.json(result.rows);
    }catch(err){
        console.error(err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.get("/:id/fasilitas", async(req, res)=>{
    try{
        const {id} = req.params;
        const result = await pool.query(`SELECT f.id_fasilitas, f.nama_fasilitas FROM kendaraan_fasilitas kf JOIN fasilitas f ON kf.id_fasilitas = f.id_fasilitas WHERE kf.id_kendaraan = $1 ORDER BY f.nama_fasilitas ASC`, [id]);
        res.status(200).json(result.rows);
    }catch(err){
        console.error(err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.put("/:id/fasilitas", verifikasiAdmin, async(req, res)=>{
    const client = await pool.connect();
    try{
        const {id} = req.params;
        const {fasilitas_ids} = req.body;
        if(!Array.isArray(fasilitas_ids)) return res.status(400).json({pesan : "Daftar fasilitas harus berupa array"});
        const cek = await client.query("SELECT id_kendaraan FROM kendaraan WHERE id_kendaraan = $1", [id]);
        if(cek.rows.length === 0) return res.status(404).json({pesan : "Kendaraan tidak ditemukan"});
        await client.query("BEGIN");
        await client.query("DELETE FROM kendaraan_fasilitas WHERE id_kendaraan = $1", [id]);
        const idsUnik = [...new Set(fasilitas_ids.map(Number))].filter((val)=> Number.isInteger(val) && val > 0);
        for(const idFasilitas of idsUnik){
            await client.query("INSERT INTO kendaraan_fasilitas (id_kendaraan, id_fasilitas) VALUES ($1, $2) ON CONFLICT DO NOTHING", [id, idFasilitas]);
        }
        await client.query("COMMIT");
        res.status(200).json({pesan : "Fasilitas kendaraan berhasil diperbarui"});
    }catch(err){
        await client.query("ROLLBACK");
        console.error(err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }finally{
        client.release();
    }
});
router.get("/:id", async(req, res)=>{
    try{
        const {id} = req.params;
        const result = await pool.query("SELECT k.*, kt.nama_kategori FROM kendaraan k JOIN kategori kt ON k.id_kategori = kt.id_kategori WHERE k.id_kendaraan = $1", [id]);
        if(result.rows.length === 0) return res.status(404).json({pesan : "Kendaraan tidak ditemukan"});
        res.json({...result.rows[0], biaya_sopir_per_hari: BIAYA_SOPIR_PER_HARI});
    }catch(err){
        console.error(err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.post("/", verifikasiAdmin, uploadKendaraan.single("gambar"), validasiDanRapikanGambar, async(req, res)=>{
    try{
        const {id_kategori, nama_kendaraan, merek, nomor_polisi, kapasitas, harga_per_hari, harga_per_perjalanan, deskripsi, gambar, status} = req.body;
        if(!id_kategori || !nama_kendaraan?.trim() || !nomor_polisi?.trim() || !kapasitas){
            hapusFileJikaAda(req.file);
            return res.status(400).json({pesan : "Kategori, nama kendaraan, nomor polisi, dan kapasitas wajib diisi"});
        }
        const namaGambar = req.file ? req.file.filename : (gambar || null);
        const result = await pool.query(
            `INSERT INTO kendaraan (id_kategori, nama_kendaraan, merek, nomor_polisi, kapasitas, harga_per_hari, harga_per_perjalanan, deskripsi, gambar, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
            [id_kategori, nama_kendaraan.trim(), merek?.trim() || null, nomor_polisi.trim(), Number(kapasitas), Number(harga_per_hari || 0), Number(harga_per_perjalanan || 0), deskripsi?.trim() || null, namaGambar, status || "tersedia"]
        );
        res.status(201).json({pesan : "Kendaraan berhasil ditambahkan", data : result.rows[0]});
    }catch(err){
        hapusFileJikaAda(req.file);
        if(err.code === "23505") return res.status(409).json({pesan : "Nomor polisi sudah terdaftar"});
        console.error(err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.put("/:id", verifikasiAdmin, uploadKendaraan.single("gambar"), validasiDanRapikanGambar, async(req, res)=>{
    try{
        const {id} = req.params;
        const {id_kategori, nama_kendaraan, merek, nomor_polisi, kapasitas, harga_per_hari, harga_per_perjalanan, deskripsi, gambar, status} = req.body;
        if(!id_kategori || !nama_kendaraan?.trim() || !nomor_polisi?.trim() || !kapasitas){
            hapusFileJikaAda(req.file);
            return res.status(400).json({pesan : "Kategori, nama kendaraan, nomor polisi, dan kapasitas wajib diisi"});
        }
        const namaGambar = req.file ? req.file.filename : gambar;
        const result = await pool.query(
            `UPDATE kendaraan SET id_kategori = $1, nama_kendaraan = $2, merek = $3, nomor_polisi = $4, kapasitas = $5,
            harga_per_hari = $6, harga_per_perjalanan = $7, deskripsi = $8, gambar = COALESCE($9, gambar), status = $10
            WHERE id_kendaraan = $11 RETURNING *`,
            [id_kategori, nama_kendaraan.trim(), merek?.trim() || null, nomor_polisi.trim(), Number(kapasitas), Number(harga_per_hari || 0), Number(harga_per_perjalanan || 0), deskripsi?.trim() || null, namaGambar || null, status || "tersedia", id]
        );
        if(result.rows.length === 0){
            hapusFileJikaAda(req.file);
            return res.status(404).json({pesan : "Kendaraan tidak ditemukan"});
        }
        res.json({pesan : "Kendaraan berhasil diperbarui", data : result.rows[0]});
    }catch(err){
        hapusFileJikaAda(req.file);
        if(err.code === "23505") return res.status(409).json({pesan : "Nomor polisi sudah terdaftar"});
        console.error(err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.delete("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const {id} = req.params;
        const result = await pool.query("DELETE FROM kendaraan WHERE id_kendaraan = $1 RETURNING *", [id]);
        if(result.rows.length === 0) return res.status(404).json({pesan : "Kendaraan tidak ditemukan"});
        res.status(200).json({pesan : "Kendaraan berhasil dihapus", data : result.rows[0]});
    }catch(err){
        if(err.code === "23503") return res.status(409).json({pesan : "Kendaraan masih digunakan pada jadwal"});
        console.error("error delete", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
module.exports = router;