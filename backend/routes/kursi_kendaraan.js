const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", async(req, res)=>{
    try{
        const {id_kendaraan} = req.query;
        const nilai = [];
        let whereClause = "";
        if(id_kendaraan){
            nilai.push(id_kendaraan);
            whereClause = "WHERE kk.id_kendaraan = $1";
        }
        const result = await pool.query(
            `SELECT kk.*, k.nama_kendaraan FROM kursi_kendaraan kk
            JOIN kendaraan k ON kk.id_kendaraan = k.id_kendaraan
            ${whereClause}
            ORDER BY kk.id_kendaraan ASC, kk.id_kursi ASC`,
            nilai
        );
        res.status(200).json(result.rows);
    }catch(err){
        console.error("Terjadi kesalahan saat mengambil data:", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.post("/generate", verifikasiAdmin, async(req, res)=>{
    const client = await pool.connect();
    try{
        const {id_kendaraan, jumlah_kursi, tipe_kursi} = req.body;
        const total = Number(jumlah_kursi);
        if(!id_kendaraan || !Number.isInteger(total) || total <= 0 || total > 100){
            return res.status(400).json({pesan : "Kendaraan dan jumlah kursi (1-100) wajib diisi"});
        }
        const cek = await client.query("SELECT id_kendaraan FROM kendaraan WHERE id_kendaraan = $1", [id_kendaraan]);
        if(cek.rows.length === 0) return res.status(404).json({pesan : "Kendaraan tidak ditemukan"});
        await client.query("BEGIN");
        const kolom = ["A", "B", "C", "D"];
        let dibuat = 0;
        for(let i = 0; i < total; i++){
            const baris = Math.floor(i / 4) + 1;
            const nomorKursi = `${baris}${kolom[i % 4]}`;
            const hasil = await client.query(
                `INSERT INTO kursi_kendaraan (id_kendaraan, nomor_kursi, tipe_kursi)
                VALUES ($1, $2, $3) ON CONFLICT (id_kendaraan, nomor_kursi) DO NOTHING RETURNING id_kursi`,
                [id_kendaraan, nomorKursi, tipe_kursi || "reguler"]
            );
            dibuat += hasil.rowCount;
        }
        await client.query("COMMIT");
        res.status(201).json({pesan : `${dibuat} kursi baru berhasil dibuat`, data : {dibuat}});
    }catch(err){
        await client.query("ROLLBACK");
        console.error("Gagal membuat kursi otomatis:", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }finally{
        client.release();
    }
});
router.get("/:id", async(req, res)=>{
    try{
        const {id} = req.params;
        const result = await pool.query("SELECT * FROM kursi_kendaraan WHERE id_kursi = $1", [id]);
        if(result.rows.length === 0) return res.status(404).json({pesan : "Kursi kendaraan tidak ditemukan"});
        res.status(200).json(result.rows[0]);
    }catch(err){
        console.error("Terjadi kesalahan saat mengambil data:", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.post("/", verifikasiAdmin, async(req, res)=>{
    try{
        const {id_kendaraan, nomor_kursi, tipe_kursi} = req.body;
        if(!id_kendaraan || !nomor_kursi?.trim()) return res.status(400).json({pesan : "Kendaraan dan nomor kursi wajib diisi"});
        const result = await pool.query(
            `INSERT INTO kursi_kendaraan (id_kendaraan, nomor_kursi, tipe_kursi) VALUES ($1, $2, $3) RETURNING *`,
            [id_kendaraan, nomor_kursi.trim().toUpperCase(), tipe_kursi || "reguler"]
        );
        res.status(201).json({pesan : "Kursi kendaraan berhasil ditambahkan", data : result.rows[0]});
    }catch(err){
        if(err.code === "23505") return res.status(409).json({pesan : "Nomor kursi sudah ada pada kendaraan ini"});
        console.error("Terjadi kesalahan saat menambahkan data:", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.put("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const {id} = req.params;
        const {id_kendaraan, nomor_kursi, tipe_kursi} = req.body;
        if(!id_kendaraan || !nomor_kursi?.trim()) return res.status(400).json({pesan : "Kendaraan dan nomor kursi wajib diisi"});
        const result = await pool.query(
            `UPDATE kursi_kendaraan SET id_kendaraan = $1, nomor_kursi = $2, tipe_kursi = $3 WHERE id_kursi = $4 RETURNING *`,
            [id_kendaraan, nomor_kursi.trim().toUpperCase(), tipe_kursi || "reguler", id]
        );
        if(result.rows.length === 0) return res.status(404).json({pesan : "Kursi kendaraan tidak ditemukan"});
        res.status(200).json({pesan : "Kursi kendaraan berhasil diperbarui", data : result.rows[0]});
    }catch(err){
        if(err.code === "23505") return res.status(409).json({pesan : "Nomor kursi sudah ada pada kendaraan ini"});
        console.error("Terjadi kesalahan saat mengubah data:", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.delete("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const {id} = req.params;
        const result = await pool.query("DELETE FROM kursi_kendaraan WHERE id_kursi = $1 RETURNING *", [id]);
        if(result.rows.length === 0) return res.status(404).json({pesan : "Kursi kendaraan tidak ditemukan"});
        res.status(200).json({pesan : "Kursi kendaraan berhasil dihapus", data : result.rows[0]});
    }catch(err){
        if(err.code === "23503") return res.status(409).json({pesan : "Kursi masih digunakan pada data pemesanan"});
        console.error("Terjadi kesalahan saat menghapus data:", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
module.exports = router;
