const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/", verifikasiAdmin, async(req, res)=> {
    try {
        const result = await pool.query("SELECT * FROM pemesanan ORDER BY id_pemesanan ASC");
        res.status(200).json(result.rows);
    }catch(err) {
        console.error("Gagal mengambil data pemesanan:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.get("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query("SELECT * FROM pemesanan WHERE id_pemesanan = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Pemesanan tidak ditemukan"
            });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error("Gagal mengambil pemesanan:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.post("/", verifikasiAdmin, async(req, res)=> {
    try {
        const {
            kode_pemesanan,
            id_pelanggan,
            id_jadwal,
            lokasi_penjemputan,
            tujuan,
            total_harga,
            status_pemesanan,
            status_pembayaran
        }= req.body;
        if (
            !kode_pemesanan ||
            !id_pelanggan ||
            !id_jadwal ||
            !lokasi_penjemputan ||
            !tujuan ||
            total_harga === undefined
        ) {
            return res.status(400).json({
                pesan: "Semua data wajib harus diisi"
            });
        }
        const result = await pool.query(
            `INSERT INTO pemesanan (
                kode_pemesanan,
                id_pelanggan,
                id_jadwal,
                lokasi_penjemputan,
                tujuan,
                total_harga,
                status_pemesanan,
                status_pembayaran
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *`,
            [
                kode_pemesanan,
                id_pelanggan,
                id_jadwal,
                lokasi_penjemputan,
                tujuan,
                total_harga,
                status_pemesanan || "menunggu",
                status_pembayaran || "belum dibayar"
            ]
        );
        res.status(201).json({
            pesan : "Pemesanan berhasil ditambahkan",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Gagal menambahkan pemesanan:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.put("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id} = req.params;
        const {
            kode_pemesanan,
            id_pelanggan,
            id_jadwal,
            lokasi_penjemputan,
            tujuan,
            total_harga,
            status_pemesanan,
            status_pembayaran
        }= req.body;
        if (
            !kode_pemesanan ||
            !id_pelanggan ||
            !id_jadwal ||
            !lokasi_penjemputan ||
            !tujuan ||
            total_harga === undefined ||
            !status_pemesanan ||
            !status_pembayaran
        ) {
            return res.status(400).json({
                pesan : "Semua data wajib harus diisi"
            });
        }
        const result = await pool.query(`UPDATE pemesanan SET kode_pemesanan = $1, id_pelanggan = $2, id_jadwal = $3, lokasi_penjemputan = $4,
                tujuan = $5, total_harga = $6, status_pemesanan = $7, status_pembayaran = $8 WHERE id_pemesanan = $9 RETURNING *`,
            [
                kode_pemesanan,
                id_pelanggan,
                id_jadwal,
                lokasi_penjemputan,
                tujuan,
                total_harga,
                status_pemesanan,
                status_pembayaran,
                id
            ]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Pemesanan tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Pemesanan berhasil diperbarui",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Gagal memperbarui pemesanan:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

router.delete("/:id", verifikasiAdmin, async(req, res)=> {
    try {
        const {id}= req.params;
        const result = await pool.query(`DELETE FROM pemesanan WHERE id_pemesanan = $1 RETURNING *`, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan : "Pemesanan tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan : "Pemesanan berhasil dihapus",
            data : result.rows[0]
        });
    }catch(err) {
        console.error("Gagal menghapus pemesanan:", err.message);
        res.status(500).json({
            pesan : "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;