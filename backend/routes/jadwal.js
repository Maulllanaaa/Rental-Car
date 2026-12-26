const express = require("express");
const router = express.Router();
const pool = require("../db");
const verifikasiAdmin = require("../middleware/auth");

async function cekKendaraanBus(idKendaraan) {
    const result = await pool.query(
        `SELECT k.id_kendaraan
        FROM kendaraan k
        JOIN kategori kt ON kt.id_kategori = k.id_kategori
        WHERE k.id_kendaraan = $1
          AND LOWER(kt.nama_kategori) = 'bus'`,
        [idKendaraan]
    );
    return result.rows.length > 0;
}

router.get("/", async(req, res)=>{
    try{
        const {id_kendaraan, tanggal, id_rute, id_layanan, status} = req.query;
        const kondisi = [];
        const nilai = [];
        if(id_kendaraan){ nilai.push(id_kendaraan); kondisi.push(`j.id_kendaraan = $${nilai.length}`); }
        if(tanggal){ nilai.push(tanggal); kondisi.push(`j.waktu_berangkat::date = $${nilai.length}::date`); }
        if(id_rute){ nilai.push(id_rute); kondisi.push(`j.id_rute = $${nilai.length}`); }
        if(id_layanan){ nilai.push(id_layanan); kondisi.push(`j.id_layanan = $${nilai.length}`); }
        if(status){ nilai.push(status); kondisi.push(`j.status = $${nilai.length}`); }
        const whereClause = kondisi.length > 0 ? `WHERE ${kondisi.join(" AND ")}` : "";
        const result = await pool.query(`SELECT j.*, k.nama_kendaraan, k.id_kategori, kt.nama_kategori, l.nama_layanan, r.asal AS rute_asal, r.tujuan AS rute_tujuan,
            (SELECT COUNT(*)::int FROM kursi_kendaraan kk WHERE kk.id_kendaraan = j.id_kendaraan) AS total_kursi,
            (SELECT COUNT(*)::int FROM pemesanan_kursi pk WHERE pk.id_jadwal = j.id_jadwal) AS kursi_terisi,
            EXISTS (SELECT 1 FROM pemesanan p JOIN jadwal j2 ON p.id_jadwal = j2.id_jadwal WHERE j2.id_kendaraan = j.id_kendaraan AND p.status_pemesanan NOT IN ('ditolak', 'dibatalkan') AND j2.waktu_berangkat < COALESCE(j.waktu_kembali, j.waktu_berangkat + INTERVAL '1 day') AND COALESCE(j2.waktu_kembali, j2.waktu_berangkat + INTERVAL '1 day') > j.waktu_berangkat) AS sudah_dipesan
            FROM jadwal j JOIN kendaraan k ON j.id_kendaraan = k.id_kendaraan JOIN kategori kt ON k.id_kategori = kt.id_kategori
            JOIN layanan l ON j.id_layanan = l.id_layanan LEFT JOIN rute r ON j.id_rute = r.id_rute ${whereClause}
            ORDER BY j.waktu_berangkat ASC, j.id_jadwal ASC`, nilai);
        res.status(200).json(result.rows);
    }catch(err){
        console.error("Terjadi kesalahan saat mengambil data", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.get("/:id/kursi", async(req, res)=>{
    try{
        const {id} = req.params;
        const hasilJadwal = await pool.query(`SELECT j.id_jadwal, j.id_kendaraan, j.waktu_berangkat, j.harga, k.nama_kendaraan, kt.nama_kategori, r.asal AS rute_asal, r.tujuan AS rute_tujuan
            FROM jadwal j JOIN kendaraan k ON j.id_kendaraan = k.id_kendaraan JOIN kategori kt ON k.id_kategori = kt.id_kategori LEFT JOIN rute r ON j.id_rute = r.id_rute WHERE j.id_jadwal = $1`, [id]);
        if(hasilJadwal.rows.length === 0) return res.status(404).json({pesan : "Jadwal tidak ditemukan"});
        const jadwal = hasilJadwal.rows[0];
        const result = await pool.query(`SELECT kk.id_kursi, kk.id_kendaraan, kk.nomor_kursi, kk.tipe_kursi, (pk.id_kursi IS NOT NULL) AS terisi
            FROM kursi_kendaraan kk LEFT JOIN pemesanan_kursi pk ON kk.id_kursi = pk.id_kursi AND pk.id_jadwal = $1
            WHERE kk.id_kendaraan = $2 ORDER BY kk.nomor_kursi ASC`, [jadwal.id_jadwal, jadwal.id_kendaraan]);
        res.status(200).json({jadwal : jadwal, kursi : result.rows});
    }catch(err){
        console.error("Terjadi kesalahan saat mengambil ketersediaan kursi", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.get("/:id", async(req, res)=>{
    try{
        const {id} = req.params;
        const result = await pool.query(`SELECT j.*, k.nama_kendaraan, k.id_kategori, k.kapasitas, kt.nama_kategori, l.nama_layanan, r.asal AS rute_asal, r.tujuan AS rute_tujuan
            FROM jadwal j JOIN kendaraan k ON j.id_kendaraan = k.id_kendaraan JOIN kategori kt ON k.id_kategori = kt.id_kategori
            JOIN layanan l ON j.id_layanan = l.id_layanan LEFT JOIN rute r ON j.id_rute = r.id_rute WHERE j.id_jadwal = $1`, [id]);
        if(result.rows.length === 0) return res.status(404).json({pesan : "Jadwal tidak ditemukan"});
        res.status(200).json(result.rows[0]);
    }catch(err){
        console.error("Terjadi kesalahan saat mengambil data", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.post("/", verifikasiAdmin, async(req, res)=>{
    try{
        const {id_kendaraan, id_layanan, id_rute, waktu_berangkat, waktu_kembali, harga, status} = req.body;
        if(!id_kendaraan || !id_layanan || !waktu_berangkat || harga === undefined || harga === null || harga === "") return res.status(400).json({pesan : "Kendaraan, layanan, waktu berangkat, dan harga wajib diisi"});
        if(!(await cekKendaraanBus(id_kendaraan))) return res.status(400).json({pesan : "Jadwal hanya dapat dibuat untuk kendaraan kategori bus"});
        const result = await pool.query(`INSERT INTO jadwal (id_kendaraan, id_layanan, id_rute, waktu_berangkat, waktu_kembali, harga, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`, [id_kendaraan, id_layanan, id_rute || null, waktu_berangkat, waktu_kembali || null, harga, status || "tersedia"]);
        res.status(201).json({pesan : "Jadwal berhasil ditambahkan", data : result.rows[0]});
    }catch(err){
        if(err.code === "23514") return res.status(400).json({pesan : "Waktu kembali harus lebih besar dari waktu berangkat"});
        console.error("Terjadi kesalahan saat menambahkan data", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.put("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const {id} = req.params;
        const {id_kendaraan, id_layanan, id_rute, waktu_berangkat, waktu_kembali, harga, status} = req.body;
        if(!id_kendaraan || !id_layanan || !waktu_berangkat || harga === undefined || harga === null || harga === "") return res.status(400).json({pesan : "Kendaraan, layanan, waktu berangkat, dan harga wajib diisi"});
        if(!(await cekKendaraanBus(id_kendaraan))) return res.status(400).json({pesan : "Jadwal hanya dapat diubah untuk kendaraan kategori bus"});
        const result = await pool.query(`UPDATE jadwal SET id_kendaraan = $1, id_layanan = $2, id_rute = $3, waktu_berangkat = $4, waktu_kembali = $5, harga = $6, status = $7 WHERE id_jadwal = $8 RETURNING *`, [id_kendaraan, id_layanan, id_rute || null, waktu_berangkat, waktu_kembali || null, harga, status || "tersedia", id]);
        if(result.rows.length === 0) return res.status(404).json({pesan : "Jadwal tidak ditemukan"});
        res.status(200).json({pesan : "Jadwal berhasil diperbarui", data : result.rows[0]});
    }catch(err){
        if(err.code === "23514") return res.status(400).json({pesan : "Waktu kembali harus lebih besar dari waktu berangkat"});
        console.error("Terjadi kesalahan saat mengubah data", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
router.delete("/:id", verifikasiAdmin, async(req, res)=>{
    try{
        const {id} = req.params;
        const result = await pool.query("DELETE FROM jadwal WHERE id_jadwal = $1 RETURNING *", [id]);
        if(result.rows.length === 0) return res.status(404).json({pesan : "Jadwal tidak ditemukan"});
        res.status(200).json({pesan : "Jadwal berhasil dihapus", data : result.rows[0]});
    }catch(err){
        if(err.code === "23503") return res.status(409).json({pesan : "Jadwal masih digunakan pada data pemesanan"});
        console.error("Terjadi kesalahan saat menghapus data", err.message);
        res.status(500).json({pesan : "Terjadi kesalahan pada server"});
    }
});
module.exports = router;
