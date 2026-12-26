const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

function normalisasiWhatsapp(nomor) {
    let hasil = String(nomor || "").replace(/\D/g, "");
    if (hasil.startsWith("0")) {
        hasil = "62" + hasil.slice(1);
    }else if(hasil.startsWith("8")){
        hasil = "62" + hasil;
    }
    return hasil;
}

function isiPlaceholder(template, data) {
    return String(template || "")
        .replace(/\{nama\}/g, data.nama_pelanggan || "")
        .replace(/\{kode_pemesanan\}/g, data.kode_pemesanan || "")
        .replace(/\{kendaraan\}/g, data.nama_kendaraan || "")
        .replace(/\{jadwal\}/g, data.jadwal || "")
        .replace(/\{total_harga\}/g, Number(data.total_harga || 0).toLocaleString("id-ID"))
        .replace(/\{status_pemesanan\}/g, data.status_pemesanan || "")
        .replace(/\{status_pembayaran\}/g, data.status_pembayaran || "");
}

router.get("/template", verifikasiAdmin, async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM template_whatsapp ORDER BY id_template ASC");
        res.status(200).json(result.rows);
    } catch (err) {
        if (err.code === "42P01") {
            return res.status(503).json({
                pesan: "Tabel template_whatsapp belum dibuat. Jalankan backend/database.sql terlebih dahulu"
            });
        }
        console.error("Gagal mengambil template WhatsApp:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.post("/template", verifikasiAdmin, async (req, res) => {
    try {
        const { nama_template, isi_pesan } = req.body;
        if (!nama_template?.trim() || !isi_pesan?.trim()) {
            return res.status(400).json({
                pesan: "Nama template dan isi pesan wajib diisi"
            });
        }
        const result = await pool.query(
            "INSERT INTO template_whatsapp (nama_template, isi_pesan) VALUES ($1, $2) RETURNING *",
            [nama_template.trim(), isi_pesan.trim()]
        );
        res.status(201).json({
            pesan: "Template WhatsApp berhasil ditambahkan",
            data: result.rows[0]
        });
    } catch (err) {
        if (err.code === "42P01") {
            return res.status(503).json({
                pesan: "Tabel template_whatsapp belum dibuat. Jalankan backend/database.sql terlebih dahulu"
            });
        }
        console.error("Gagal menambahkan template WhatsApp:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.put("/template/:id", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { nama_template, isi_pesan } = req.body;
        if (!nama_template?.trim() || !isi_pesan?.trim()) {
            return res.status(400).json({
                pesan: "Nama template dan isi pesan wajib diisi"
            });
        }
        const result = await pool.query(
            "UPDATE template_whatsapp SET nama_template = $1, isi_pesan = $2 WHERE id_template = $3 RETURNING *",
            [nama_template.trim(), isi_pesan.trim(), id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Template WhatsApp tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan: "Template WhatsApp berhasil diperbarui",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Gagal memperbarui template WhatsApp:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.delete("/template/:id", verifikasiAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            "DELETE FROM template_whatsapp WHERE id_template = $1 RETURNING *",
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Template WhatsApp tidak ditemukan"
            });
        }
        res.status(200).json({
            pesan: "Template WhatsApp berhasil dihapus",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Gagal menghapus template WhatsApp:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

router.post("/link", verifikasiAdmin, async (req, res) => {
    try {
        const { id_pemesanan, id_template, pesan_custom } = req.body;
        if (!id_pemesanan) {
            return res.status(400).json({
                pesan: "ID pemesanan wajib diisi"
            });
        }

        const result = await pool.query(
            `SELECT
                p.id_pemesanan,
                p.kode_pemesanan,
                p.total_harga,
                p.status_pemesanan,
                p.status_pembayaran,
                pl.nama_pelanggan,
                pl.nomor_whatsapp,
                k.nama_kendaraan,
                COALESCE(j.waktu_berangkat, p.tanggal_mulai::timestamp) AS waktu_berangkat
            FROM pemesanan p
            JOIN pelanggan pl ON p.id_pelanggan = pl.id_pelanggan
            LEFT JOIN jadwal j ON p.id_jadwal = j.id_jadwal
            JOIN kendaraan k ON k.id_kendaraan = COALESCE(p.id_kendaraan, j.id_kendaraan)
            WHERE p.id_pemesanan = $1`,
            [id_pemesanan]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                pesan: "Pemesanan tidak ditemukan"
            });
        }

        const dataPemesanan = result.rows[0];
        let teksTemplate = pesan_custom?.trim() || "";

        if (!teksTemplate && id_template) {
            const hasilTemplate = await pool.query(
                "SELECT isi_pesan FROM template_whatsapp WHERE id_template = $1",
                [id_template]
            );
            if (hasilTemplate.rows.length === 0) {
                return res.status(404).json({
                    pesan: "Template WhatsApp tidak ditemukan"
                });
            }
            teksTemplate = hasilTemplate.rows[0].isi_pesan;
        }

        if (!teksTemplate) {
            teksTemplate = "Halo {nama}, pemesanan Anda dengan kode booking {kode_pemesanan} saat ini berstatus {status_pemesanan} (pembayaran: {status_pembayaran}). Kendaraan: {kendaraan}. Jadwal: {jadwal}. Total: Rp {total_harga}.";
        }

        const jadwalFormat = new Date(dataPemesanan.waktu_berangkat).toLocaleString("id-ID", {
            dateStyle: "long",
            timeStyle: "short"
        });

        const pesanFinal = isiPlaceholder(teksTemplate, {
            nama_pelanggan: dataPemesanan.nama_pelanggan,
            kode_pemesanan: dataPemesanan.kode_pemesanan,
            nama_kendaraan: dataPemesanan.nama_kendaraan,
            jadwal: jadwalFormat,
            total_harga: dataPemesanan.total_harga,
            status_pemesanan: dataPemesanan.status_pemesanan,
            status_pembayaran: dataPemesanan.status_pembayaran
        });

        const nomorWa = normalisasiWhatsapp(dataPemesanan.nomor_whatsapp);
        const urlWa = `https://wa.me/${nomorWa}?text=${encodeURIComponent(pesanFinal)}`;

        res.status(200).json({
            pesan: "Link WhatsApp berhasil dibuat",
            data: {
                nomor_whatsapp: nomorWa,
                isi_pesan: pesanFinal,
                url_wa: urlWa
            }
        });
    } catch (err) {
        console.error("Gagal membuat link WhatsApp:", err.message);
        res.status(500).json({
            pesan: "Terjadi kesalahan pada server"
        });
    }
});

module.exports = router;
