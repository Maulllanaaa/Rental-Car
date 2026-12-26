const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

router.get("/dashboard", verifikasiAdmin, async (req, res) => {
    try {
        const statistik = await pool.query(`
            SELECT
                (SELECT COUNT(*)::int FROM kendaraan) AS total_kendaraan,
                (SELECT COUNT(*)::int FROM kendaraan WHERE status = 'tersedia') AS kendaraan_tersedia,
                (SELECT COUNT(*)::int FROM pelanggan) AS total_pelanggan,
                (SELECT COUNT(*)::int FROM pemesanan) AS total_pemesanan,
                (SELECT COUNT(*)::int FROM pemesanan WHERE status_pemesanan = 'menunggu') AS pemesanan_menunggu,
                (SELECT COUNT(*)::int FROM pemesanan WHERE status_pemesanan = 'dikonfirmasi') AS pemesanan_dikonfirmasi,
                (SELECT COUNT(*)::int FROM pemesanan WHERE status_pemesanan = 'selesai') AS pemesanan_selesai,
                (SELECT COUNT(*)::int FROM pembayaran WHERE status_pembayaran = 'menunggu') AS pembayaran_menunggu,
                (SELECT COALESCE(SUM(total_harga), 0)::bigint FROM pemesanan WHERE status_pembayaran = 'lunas') AS total_pendapatan
        `);

        const transaksiTerbaru = await pool.query(`
            SELECT
                p.id_pemesanan,
                p.kode_pemesanan,
                pl.nama_pelanggan,
                k.nama_kendaraan,
                p.total_harga,
                p.status_pemesanan,
                p.status_pembayaran,
                p.dibuat_pada
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            LEFT JOIN jadwal j ON p.id_jadwal = j.id_jadwal
            JOIN kendaraan k ON k.id_kendaraan = COALESCE(p.id_kendaraan, j.id_kendaraan)
            ORDER BY p.dibuat_pada DESC
            LIMIT 10
        `);

        res.status(200).json({
            statistik: statistik.rows[0],
            transaksi_terbaru: transaksiTerbaru.rows
        });
    } catch (err) {
        console.error("Gagal mengambil statistik dashboard:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.get("/laporan", verifikasiAdmin, async (req, res) => {
    try {
        const { mulai, sampai, status_pemesanan, status_pembayaran } = req.query;
        const kondisi = [];
        const nilai = [];

        if (mulai) {
            nilai.push(mulai);
            kondisi.push(`p.dibuat_pada >= $${nilai.length}::date`);
        }

        if (sampai) {
            nilai.push(sampai);
            kondisi.push(`p.dibuat_pada < ($${nilai.length}::date + INTERVAL '1 day')`);
        }

        if (status_pemesanan) {
            nilai.push(status_pemesanan);
            kondisi.push(`p.status_pemesanan = $${nilai.length}`);
        }

        if (status_pembayaran) {
            nilai.push(status_pembayaran);
            kondisi.push(`p.status_pembayaran = $${nilai.length}`);
        }

        const whereClause = kondisi.length > 0 ? `WHERE ${kondisi.join(" AND ")}` : "";

        const dataTransaksi = await pool.query(
            `SELECT
                p.id_pemesanan,
                p.kode_pemesanan,
                pl.nama_pelanggan,
                pl.nomor_whatsapp,
                k.nama_kendaraan,
                kt.nama_kategori,
                COALESCE(l.nama_layanan, 'Sewa Mobil') AS nama_layanan,
                COALESCE(j.waktu_berangkat, p.tanggal_mulai::timestamp) AS waktu_berangkat,
                p.lokasi_penjemputan,
                p.tujuan,
                p.total_harga,
                p.status_pemesanan,
                p.status_pembayaran,
                p.dibuat_pada
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            LEFT JOIN jadwal j ON p.id_jadwal = j.id_jadwal
            JOIN kendaraan k ON k.id_kendaraan = COALESCE(p.id_kendaraan, j.id_kendaraan)
            JOIN kategori kt ON k.id_kategori = kt.id_kategori
            LEFT JOIN layanan l ON j.id_layanan = l.id_layanan
            ${whereClause}
            ORDER BY p.dibuat_pada DESC`,
            nilai
        );

        const totalTransaksi = dataTransaksi.rows.length;
        const totalPendapatan = dataTransaksi.rows
            .filter((item) => item.status_pembayaran === "lunas")
            .reduce((total, item) => total + Number(item.total_harga || 0), 0);
        const totalSemuaNilai = dataTransaksi.rows
            .reduce((total, item) => total + Number(item.total_harga || 0), 0);

        res.status(200).json({
            ringkasan: {
                total_transaksi: totalTransaksi,
                total_pendapatan_lunas: totalPendapatan,
                total_nilai_pemesanan: totalSemuaNilai
            },
            data: dataTransaksi.rows
        });
    } catch (err) {
        console.error("Gagal mengambil laporan:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;
