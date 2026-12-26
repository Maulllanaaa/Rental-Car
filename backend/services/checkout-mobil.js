const {BIAYA_SOPIR_PER_HARI} = require("../rental-config");
const {hitungHariSewa, tanggalHariIniWib} = require("../utils/pemesanan");

function buatError(status, pesan) {
    const error = new Error(pesan);
    error.status = status;
    error.pesan = pesan;
    return error;
}

async function checkoutMobil(client, data) {
    if (!data.tanggal_mulai || !data.tanggal_kembali || !["dengan_sopir", "lepas_kunci"].includes(data.jenis_sewa)) {
        throw buatError(400, "Tanggal sewa dan jenis sewa wajib diisi");
    }

    const jumlahHari = hitungHariSewa(data.tanggal_mulai, data.tanggal_kembali);
    if (!jumlahHari) {
        throw buatError(400, "Tanggal kembali tidak boleh sebelum tanggal mulai sewa");
    }
    if (data.tanggal_mulai < tanggalHariIniWib()) {
        throw buatError(400, "Tanggal mulai sewa tidak boleh sudah lewat");
    }

    const hasilKendaraan = await client.query(
        `SELECT k.id_kendaraan, k.nama_kendaraan, k.harga_per_hari, k.status AS status_kendaraan,
            kt.nama_kategori
        FROM kendaraan k
        JOIN kategori kt ON k.id_kategori = kt.id_kategori
        WHERE k.id_kendaraan = $1
        FOR UPDATE OF k`,
        [data.id_kendaraan]
    );
    if (hasilKendaraan.rows.length === 0) {
        throw buatError(404, "Kendaraan tidak ditemukan");
    }

    const kendaraan = hasilKendaraan.rows[0];
    if (String(kendaraan.nama_kategori).toLowerCase() !== "mobil") {
        throw buatError(400, "Kendaraan ini bukan mobil");
    }
    if (kendaraan.status_kendaraan !== "tersedia") {
        throw buatError(409, "Kendaraan sedang tidak tersedia");
    }

    const cekBentrok = await client.query(
        `SELECT p.id_pemesanan
        FROM pemesanan p
        LEFT JOIN jadwal j ON p.id_jadwal = j.id_jadwal
        WHERE COALESCE(p.id_kendaraan, j.id_kendaraan) = $1
          AND p.status_pemesanan NOT IN ('ditolak', 'dibatalkan')
          AND COALESCE(p.tanggal_mulai, j.waktu_berangkat::date) < GREATEST($3::date, $2::date + 1)
          AND GREATEST(
              COALESCE(p.tanggal_kembali, COALESCE(j.waktu_kembali::date, j.waktu_berangkat::date)),
              COALESCE(p.tanggal_mulai, j.waktu_berangkat::date) + 1
          ) > $2::date
        LIMIT 1`,
        [data.id_kendaraan, data.tanggal_mulai, data.tanggal_kembali]
    );
    if (cekBentrok.rows.length > 0) {
        throw buatError(409, "Mobil sudah dipesan pada rentang tanggal yang bertabrakan");
    }

    const biayaSopir = data.jenis_sewa === "dengan_sopir"
        ? BIAYA_SOPIR_PER_HARI * jumlahHari
        : 0;
    const totalHarga = Number(kendaraan.harga_per_hari) * jumlahHari + biayaSopir;

    return {
        id_jadwal: null,
        id_kendaraan: kendaraan.id_kendaraan,
        tanggal_mulai: data.tanggal_mulai,
        tanggal_kembali: data.tanggal_kembali,
        jenis_sewa: data.jenis_sewa,
        biaya_sopir: biayaSopir,
        jumlah_hari: jumlahHari,
        total_harga: totalHarga,
        nama_kendaraan: kendaraan.nama_kendaraan,
        nama_kategori: kendaraan.nama_kategori,
        nama_layanan: "Sewa Mobil",
        waktu_berangkat: null,
        waktu_kembali: null,
        kursi: []
    };
}

module.exports = checkoutMobil;
