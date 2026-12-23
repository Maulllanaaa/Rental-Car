
const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", verifikasiAdmin, async(req, res)=> {
    try {
        const result = await pool.query("SELECT * FROM pelanggan ORDER BY id_pelanggan ASC");
        res.status(200).json(result.rows);
    }catch(err) {
        console.error("Terjadi kesalahan saat mengambil data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.post("/daftar", async(req, res)=> {
    try {
        const {nama_pelanggan, nomor_ktp, nomor_whatsapp, email}= req.body;

        if (!nama_pelanggan?.trim() || !nomor_ktp?.trim() || !nomor_whatsapp?.trim()) {
            return res.status(400).json({
                pesan : "Nama pelanggan, nomor KTP, dan nomor WhatsApp wajib diisi"
            });
        }

        const result = await pool.query(
            `INSERT INTO pelanggan (nama_pelanggan, nomor_ktp, nomor_whatsapp, email)
            VALUES ($1, $2, $3, $4)
            RETURNING id_pelanggan, nama_pelanggan`,
            [
                nama_pelanggan.trim(),
                nomor_ktp.trim(),
                nomor_whatsapp.trim(),
                email?.trim() || null
            ]);

        res.status(201).json({
            pesan : "Data pelanggan berhasil disimpan",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Terjadi kesalahan saat menambahkan data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.get("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query("SELECT * FROM pelanggan WHERE id_pelanggan = $1", [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Pelanggan tidak ditemukan"
            });
        }

        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error("Terjadi kesalahan saat mengambil data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.post("/", verifikasiAdmin, async(req, res)=> {
    try {
        const {nama_pelanggan, nomor_ktp, nomor_whatsapp, email}= req.body;

        if (!nama_pelanggan || !nomor_ktp || !nomor_whatsapp) {
            return res.status(400).json({
                pesan : "Nama pelanggan, nomor KTP, dan nomor WhatsApp wajib diisi"
            });
        }

        const result = await pool.query(
            `INSERT INTO pelanggan (nama_pelanggan, nomor_ktp, nomor_whatsapp, email)
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [
                nama_pelanggan,
                nomor_ktp,
                nomor_whatsapp,
                email || null
            ]);

        res.status(201).json({
            pesan : "Pelanggan berhasil ditambahkan",
            data : result.rows[0]
        });
    } catch (err) {
        console.error("Terjadi kesalahan saat menambahkan data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const {nama_pelanggan, nomor_ktp, nomor_whatsapp, email} =req.body;

        if (!nama_pelanggan || !nomor_ktp || !nomor_whatsapp) {
            return res.status(400).json({
                pesan : "Nama pelanggan, nomor KTP, dan nomor WhatsApp wajib diisi"
            });
        }

        const result = await pool.query(
            `UPDATE pelanggan SET nama_pelanggan = $1, nomor_ktp = $2, nomor_whatsapp = $3, email = $4
            WHERE id_pelanggan = $5 RETURNING *`,
            [
                nama_pelanggan,
                nomor_ktp,
                nomor_whatsapp,
                email || null,
                id
            ]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Pelanggan tidak ditemukan"
            });
        }

        res.status(200).json({
            pesan : "Data pelanggan berhasil diperbarui",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Terjadi keslahan saat mengubah data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query("DELETE FROM pelanggan WHERE id_pelanggan = $1 RETURNING *",[id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Pelanggan tidak ditemukan"
            });
        }

        res.status(200).json({
            pesan : "Pelanggan berhasil dihapus",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Terjadi keslahan saat menghapus data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;