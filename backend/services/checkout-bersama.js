const normalisasiNomorWa = require("../utils/normalisasi");
const {buatKodePemesanan} = require("../utils/pemesanan");

async function cekDanSimpanPelanggan(client, data) {
    const cekPelanggan = await client.query(
        `SELECT id_pelanggan, nama_pelanggan, nomor_whatsapp
        FROM pelanggan
        WHERE nomor_ktp = $1`,
        [data.ktpBersih]
    );
    let pelanggan = null;
    if (cekPelanggan.rows.length > 0) {
        const pelangganLama = cekPelanggan.rows[0];
        if (normalisasiNomorWa(pelangganLama.nomor_whatsapp) !== data.waBersih) {
            const error = new Error("Nomor KTP sudah terdaftar dengan nomor WhatsApp lain. Gunakan nomor WhatsApp yang sama atau hubungi admin");
            error.status = 409;
            error.pesan = error.message;
            throw error;
        }
        pelanggan = {
            id_pelanggan: pelangganLama.id_pelanggan,
            nama_pelanggan: pelangganLama.nama_pelanggan
        };
    } else {
        const hasilPelanggan = await client.query(
            `INSERT INTO pelanggan (nama_pelanggan, nomor_ktp, nomor_whatsapp, email)
            VALUES ($1, $2, $3, $4)
            RETURNING id_pelanggan, nama_pelanggan`,
            [data.nama_pelanggan.trim(), data.ktpBersih, data.waBersih, data.emailBersih]
        );
        pelanggan = hasilPelanggan.rows[0];
    }
    return pelanggan;
}

async function simpanPemesanan(client, data) {
    const kodePemesanan = buatKodePemesanan();
    const hasilPemesanan = await client.query(
        `INSERT INTO pemesanan (
            kode_pemesanan, id_pelanggan, id_jadwal, id_kendaraan,
            lokasi_penjemputan, lokasi_pengembalian, tujuan,
            tanggal_mulai, tanggal_kembali, jenis_sewa,
            biaya_sopir, jumlah_hari, total_harga,
            status_pemesanan, status_pembayaran
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *`,
        [
            kodePemesanan,
            data.pelanggan.id_pelanggan,
            data.id_jadwal,
            data.id_kendaraan,
            data.lokasi_penjemputan.trim(),
            data.lokasi_pengembalian.trim(),
            data.tujuan.trim(),
            data.tanggal_mulai,
            data.tanggal_kembali,
            data.jenis_sewa,
            data.biaya_sopir,
            data.jumlah_hari,
            data.total_harga,
            "menunggu",
            "belum_bayar"
        ]
    );
    return hasilPemesanan.rows[0];
}

module.exports = {
    cekDanSimpanPelanggan,
    simpanPemesanan
};
