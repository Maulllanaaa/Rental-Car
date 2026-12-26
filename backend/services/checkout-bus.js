function buatError(status, pesan) {
    const error = new Error(pesan);
    error.status = status;
    error.pesan = pesan;
    return error;
}

async function checkoutBus(client, data) {
    const hasilJadwal = await client.query(
        `SELECT j.id_jadwal, j.id_kendaraan, j.waktu_berangkat, j.waktu_kembali, j.harga,
            j.status AS status_jadwal, k.nama_kendaraan, k.status AS status_kendaraan,
            kt.nama_kategori
        FROM jadwal j
        JOIN kendaraan k ON j.id_kendaraan = k.id_kendaraan
        JOIN kategori kt ON k.id_kategori = kt.id_kategori
        WHERE j.id_jadwal = $1
        FOR UPDATE OF j, k`,
        [data.id_jadwal]
    );

    if (hasilJadwal.rows.length === 0) {
        throw buatError(404, "Jadwal tidak ditemukan");
    }

    const jadwal = hasilJadwal.rows[0];
    if (String(jadwal.nama_kategori).toLowerCase() !== "bus") {
        throw buatError(400, "Mobil harus dipesan dengan tanggal sewa");
    }
    if (jadwal.status_jadwal !== "tersedia") {
        throw buatError(409, "Jadwal ini sudah tidak tersedia");
    }
    if (jadwal.status_kendaraan !== "tersedia") {
        throw buatError(409, "Kendaraan sedang tidak tersedia");
    }
    if (new Date(jadwal.waktu_berangkat).getTime() <= Date.now()) {
        throw buatError(409, "Jadwal bus sudah berangkat");
    }

    if (!Array.isArray(data.kursi) || data.kursi.length === 0) {
        throw buatError(400, "Silakan pilih minimal 1 kursi bus");
    }

    const daftarIdKursi = [...new Set(data.kursi.map((item) => Number(item)))];
    if (daftarIdKursi.some((item) => !Number.isInteger(item) || item <= 0)) {
        throw buatError(400, "Data kursi yang dipilih tidak valid");
    }

    const cekKursiKendaraan = await client.query(
        `SELECT id_kursi, nomor_kursi
        FROM kursi_kendaraan
        WHERE id_kendaraan = $1 AND id_kursi = ANY($2::int[])`,
        [jadwal.id_kendaraan, daftarIdKursi]
    );
    if (cekKursiKendaraan.rows.length !== daftarIdKursi.length) {
        throw buatError(400, "Ada kursi yang tidak terdaftar pada kendaraan ini");
    }

    const cekKursiTerisi = await client.query(
        `SELECT pk.id_kursi, kk.nomor_kursi
        FROM pemesanan_kursi pk
        JOIN kursi_kendaraan kk ON pk.id_kursi = kk.id_kursi
        WHERE pk.id_jadwal = $1 AND pk.id_kursi = ANY($2::int[])`,
        [jadwal.id_jadwal, daftarIdKursi]
    );
    if (cekKursiTerisi.rows.length > 0) {
        const nomorBentrok = cekKursiTerisi.rows.map((item) => item.nomor_kursi).join(", ");
        throw buatError(409, `Kursi ${nomorBentrok} sudah dipesan pelanggan lain`);
    }

    const daftarNomorKursi = cekKursiKendaraan.rows.map((item) => item.nomor_kursi);
    return {
        id_jadwal: jadwal.id_jadwal,
        id_kendaraan: jadwal.id_kendaraan,
        tanggal_mulai: null,
        tanggal_kembali: null,
        jenis_sewa: null,
        biaya_sopir: 0,
        jumlah_hari: 1,
        total_harga: Number(jadwal.harga) * daftarIdKursi.length,
        nama_kendaraan: jadwal.nama_kendaraan,
        nama_kategori: jadwal.nama_kategori,
        nama_layanan: "Bus",
        waktu_berangkat: jadwal.waktu_berangkat,
        waktu_kembali: jadwal.waktu_kembali,
        kursi: daftarNomorKursi,
        daftar_id_kursi: daftarIdKursi
    };
}

module.exports = checkoutBus;
