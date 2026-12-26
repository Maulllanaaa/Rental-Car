
const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");
const normalisasiNomorWa = require("../utils/normalisasi");

router.get("/", verifikasiAdmin, async(req, res)=> {
    try {
        const result = await pool.query(`
            SELECT pl.*, COUNT(p.id_pemesanan)::int AS total_pemesanan
            FROM pelanggan pl
            LEFT JOIN pemesanan p ON pl.id_pelanggan = p.id_pelanggan
            GROUP BY pl.id_pelanggan
            ORDER BY pl.id_pelanggan DESC
        `);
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

        const ktpBersih = nomor_ktp.trim();
        if (!/^\d{16}$/.test(ktpBersih)) {
            return res.status(400).json({
                pesan : "Nomor KTP harus terdiri dari 16 angka"
            });
        }

        const waBersih = normalisasiNomorWa(nomor_whatsapp);
        if (!/^08\d{8,13}$/.test(waBersih)) {
            return res.status(400).json({
                pesan : "Nomor WhatsApp tidak valid (contoh: 081234567890)"
            });
        }

        const emailBersih = email?.trim() || null;
        if (emailBersih && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailBersih)) {
            return res.status(400).json({
                pesan : "Format email tidak valid"
            });
        }

        const cekAda = await pool.query(
            "SELECT id_pelanggan, nama_pelanggan, nomor_whatsapp FROM pelanggan WHERE nomor_ktp = $1",
            [ktpBersih]
        );
        if(cekAda.rows.length > 0){
            const pelangganLama = cekAda.rows[0];
            const waLama = normalisasiNomorWa(pelangganLama.nomor_whatsapp);
            if(waLama !== waBersih){
                return res.status(409).json({
                    pesan : "Nomor KTP sudah terdaftar dengan nomor WhatsApp berbeda"
                });
            }
            return res.status(200).json({
                pesan : "Data pelanggan sudah terdaftar",
                data : {
                    id_pelanggan : pelangganLama.id_pelanggan,
                    nama_pelanggan : pelangganLama.nama_pelanggan
                }
            });
        }
        const result = await pool.query(
            `INSERT INTO pelanggan (nama_pelanggan, nomor_ktp, nomor_whatsapp, email)
            VALUES ($1, $2, $3, $4)
            RETURNING id_pelanggan, nama_pelanggan`,
            [
                nama_pelanggan.trim(),
                ktpBersih,
                waBersih,
                emailBersih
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

        const waBersih = normalisasiNomorWa(nomor_whatsapp);
        const result = await pool.query(
            `INSERT INTO pelanggan (nama_pelanggan, nomor_ktp, nomor_whatsapp, email)
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [
                nama_pelanggan,
                nomor_ktp,
                waBersih,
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

        const waBersih = normalisasiNomorWa(nomor_whatsapp);
        const result = await pool.query(
            `UPDATE pelanggan SET nama_pelanggan = $1, nomor_ktp = $2, nomor_whatsapp = $3, email = $4
            WHERE id_pelanggan = $5 RETURNING *`,
            [
                nama_pelanggan,
                nomor_ktp,
                waBersih,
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
        if (err.code === "23505") {
            return res.status(409).json({
                pesan : "Nomor KTP sudah terdaftar"
            });
        }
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
        if (err.code === "23503") {
            return res.status(409).json({
                pesan : "Pelanggan tidak dapat dihapus karena masih memiliki data pemesanan"
            });
        }
        console.error("Terjadi keslahan saat menghapus data:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;