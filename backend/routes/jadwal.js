const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", async (req, res)=> {
    try {
        const result = await pool.query("SELECT * FROM jadwal ORDER BY id_jadwal ASC");
        res.status(200).json(result.rows);
    } catch (err) {
        console.error("Terjadi keslahan saat mengambil data", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});
router.get("/:id", async (req, res)=> {
    try {
        const { id }= req.params;
        const result = await pool.query(
            "SELECT * FROM jadwal WHERE id_jadwal = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Jadwal tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error("Terjadi keslahan saat mengambil data", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.post("/", verifikasiAdmin, async (req, res)=> {
    try {
        const {id_kendaraan, id_layanan, id_rute, waktu_berangkat, waktu_kembali, harga, status} =req.body;
        if (
            !id_kendaraan ||
            !id_layanan ||
            !waktu_berangkat ||
            harga === undefined ||
            harga === null ||
            harga === ""
        ) {
            return res.status(400).json({
                pesan : "Kendaraan, layanan, waktu berangkat, dan harga wajib diisi"
            }); 
        }
        const result = await pool.query(`INSERT INTO jadwal (id_kendaraan, id_layanan, id_rute, waktu_berangkat, waktu_kembali, harga, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [
                id_kendaraan,
                id_layanan,
                id_rute || null,
                waktu_berangkat,
                waktu_kembali || null,
                harga,
                status || "tersedia"
            ]
        );
        res.status(201).json({
            pesan : "Jadwal berhasil ditambahkan",
            data : result.rows[0]
        });
    } catch (err) {
        console.error("Terjadi kesalahan saat menambahkan data", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async (req, res)=> {
    try {
        const {id}= req.params;
        const {id_kendaraan, id_layanan, id_rute, waktu_berangkat, waktu_kembali, harga, status}= req.body;
        if (
            !id_kendaraan ||
            !id_layanan ||
            !waktu_berangkat ||
            harga === undefined ||
            harga === null ||
            harga === ""
        ) {
            return res.status(400).json({
                pesan: "Kendaraan, layanan, waktu berangkat, dan harga wajib diisi"
            });
        }
        const result = await pool.query(`UPDATE jadwal SET id_kendaraan = $1, id_layanan = $2, id_rute = $3, waktu_berangkat = $4, waktu_kembali = $5, harga = $6, status = $7 WHERE id_jadwal = $8 RETURNING *`,
            [
                id_kendaraan,
                id_layanan,
                id_rute || null,
                waktu_berangkat,
                waktu_kembali || null,
                harga,
                status || "tersedia",
                id
            ]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Jadwal tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Jadwal berhsil diperbarui",
            data : result.rows[0]
        });
    } catch (err) {
        console.error("Terjadi keslahan saat mengubah data", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async (req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query("DELETE FROM jadwal WHERE id_jadwal = $1 RETURNING *", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Jadwal tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Jadwal berhasil dihapus",
            data : result.rows[0]
        });
    } catch (err) {
        console.error("Terjadi keslahan saat menghapus data", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;