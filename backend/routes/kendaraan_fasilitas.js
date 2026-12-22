const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", async(req, res)=>{
    try{
        const result = await pool.query(`
            SELECT kf.id_kendaraan_fasilitas, kf.id_kendaraan, k.nama_kendaraan, kf.id_fasilitas, f.nama_fasilitas
            FROM kendaraan_fasilitas kf JOIN kendaraan k ON kf.id_kendaraan = k.id_kendaraan JOIN fasilitas f
            ON kf.id_fasilitas = f.id_fasilitas ORDER BY kf.id_kendaraan_fasilitas
            `)
            res.status(200).json(result.rows);
    }catch(err){
        console.error("terjadi keslahan saat mengambil data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalhan pada server"
        });
    }
});

router.get("/:id", async(req, res)=>{
    try{
        const {id}= req.params;
        const result = await pool.query(`SELECT kf.id_kendaraan_fasilitas, kf.id_kendaraan, k.nama_kendaraan, kf.id_fasilitas, f.nama_fasilitas
            FROM kendaraan_fasilitas kf JOIN kendaraan k ON kf.id_kendaraan = k.id_kendaraan
            JOIN fasilitas f ON kf.id_fasilitas = f.id_fasilitas WHERE kf.id_kendaraan_fasilitas = $1`,
            [id]);
         if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Data kendaraan fasilitas tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    }catch(err){
        console.error("terjadi kesalahan saat mengambil data", err.message);
        res.status(500).json({
            pesan: "terjadi kesalahan pada server"
        });
    }
})

router.post("/", verifikasiAdmin, async(req, res)=>{
    try{
        const {id_kendaraan, id_fasilitas} = req.body;
        if(!id_kendaraan || !id_fasilitas){
            return res.status(400).json({
                pesan : "id kendaraan dan id fasilitas wajib diisi"
            });
        }
        const result = await pool.query(`INSERT INTO kendaraan_fasilitas (id_kendaraan, id_fasilitas) VALUES ($1, $2) RETURNING *`, [id_kendaraan, id_fasilitas]);
        res.status(201).json({
            pesan : "berhasil ditambahkan",
            data : result.rows[0]
        });
    }catch(err){
        console.error("terjadi kesalahan saat menambahkan data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const {id} = req.params;
        const {id_kendaraan, id_fasilitas}= req.body;
        if(!id_kendaraan || !id_fasilitas){
            return res.status(400).json({
                pesan: "ID kendaraan dan ID fasilitas wajib diisi"
            });
        }
        const result = await pool.query(`UPDATE kendaraan_fasilitas SET id_kendaraan = $1, id_fasilitas = $2
            WHERE id_kendaraan_fasilitas = $3 RETURNING *`,  [id_kendaraan, id_fasilitas, id]);
            if(result.rows.length === 0){
                return res.status(404).json({
                     pesan: "Data kendaraan fasilitas tidak ditemukan"
                });
            }
            res.status(200).json({
            pesan: "Data kendaraan fasilitas berhasil diubah",
            data: result.rows[0]
            });
}catch(err){
        console.error("terjadi kesalahan saat mengubah data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const { id } = req.params;
        const result = await pool.query(`DELETE FROM kendaraan_fasilitas WHERE id_kendaraan_fasilitas = $1 RETURNING *`,
            [id]);
        if(result.rows.length === 0){
            return res.status(404).json({
                pesan: "Data kendaraan fasilitas tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "fasilitas berhasil dihapus dari kendaraan",
            data : result.rows[0]
        });
    }catch(err){
        console.error("terjadi kesalahan saat menghapus data", err.message);
        res.status(500).json({
            pesan : "terjadi kesalhan pada server"
        });
    }
});

module.exports = router;