const pool = require("./db");

async function seed() {
    const client = await pool.connect();
    try {
        console.log("Memulai pengisian data awal database...");
        await client.query("BEGIN");

        // Pastikan ekstensi pgcrypto dan tabel template_whatsapp tersedia
        await client.query("CREATE EXTENSION IF NOT EXISTS pgcrypto");
        await client.query(`
            CREATE TABLE IF NOT EXISTS template_whatsapp (
                id_template SERIAL PRIMARY KEY,
                nama_template VARCHAR NOT NULL,
                isi_pesan TEXT NOT NULL,
                dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // 1. Admin demo (ganti password sebelum dipakai di luar lokal)
        await client.query(
            `INSERT INTO admin (nama_admin, email, kata_sandi)
            VALUES ($1, $2, crypt($3, gen_salt('bf')))
            ON CONFLICT (email) DO NOTHING`,
            ["Admin Rental", "admin@rental.test", "admin123"]
        );

        // 2. Kategori
        const daftarKategori = [
            { nama: "Mobil", deskripsi: "Penyewaan mobil untuk perjalanan pribadi, keluarga, dan bisnis" },
            { nama: "Bus", deskripsi: "Penyewaan bus untuk perjalanan rombongan, wisata, dan antar kota" }
        ];
        const mapKategori = {};
        for (const item of daftarKategori) {
            await client.query(
                `INSERT INTO kategori (nama_kategori, deskripsi)
                VALUES ($1, $2)
                ON CONFLICT (nama_kategori) DO NOTHING`,
                [item.nama, item.deskripsi]
            );
            const hasil = await client.query(
                "SELECT id_kategori FROM kategori WHERE nama_kategori = $1",
                [item.nama]
            );
            mapKategori[item.nama] = hasil.rows[0].id_kategori;
        }

        // 3. Layanan
        const daftarLayanan = [
            { nama: "Sewa Harian", deskripsi: "Layanan rental kendaraan berdasarkan durasi hari" },
            { nama: "Antar Kota", deskripsi: "Layanan perjalanan antar kota sesuai rute dan jadwal" },
            { nama: "Wisata", deskripsi: "Layanan perjalanan rombongan dan pariwisata" }
        ];
        const mapLayanan = {};
        for (const item of daftarLayanan) {
            const cek = await client.query(
                "SELECT id_layanan FROM layanan WHERE nama_layanan = $1 LIMIT 1",
                [item.nama]
            );
            if (cek.rows.length > 0) {
                mapLayanan[item.nama] = cek.rows[0].id_layanan;
            } else {
                const hasil = await client.query(
                    `INSERT INTO layanan (nama_layanan, deskripsi)
                    VALUES ($1, $2)
                    RETURNING id_layanan`,
                    [item.nama, item.deskripsi]
                );
                mapLayanan[item.nama] = hasil.rows[0].id_layanan;
            }
        }

        // 4. Fasilitas
        const daftarFasilitas = [
            "AC",
            "WiFi",
            "USB Charger",
            "TV / Hiburan",
            "Reclining Seat",
            "Bagasi Luas",
            "Supir"
        ];
        const mapFasilitas = {};
        for (const nama of daftarFasilitas) {
            await client.query(
                `INSERT INTO fasilitas (nama_fasilitas)
                VALUES ($1)
                ON CONFLICT (nama_fasilitas) DO NOTHING`,
                [nama]
            );
            const hasil = await client.query(
                "SELECT id_fasilitas FROM fasilitas WHERE nama_fasilitas = $1",
                [nama]
            );
            mapFasilitas[nama] = hasil.rows[0].id_fasilitas;
        }

        // 5. Kendaraan
        const daftarKendaraan = [
            {
                kategori: "Mobil",
                nama: "Toyota Avanza",
                merek: "Toyota",
                nopol: "B 1234 RNT",
                kapasitas: 7,
                harga_per_hari: 350000,
                harga_per_perjalanan: 0,
                deskripsi: "Mobil keluarga nyaman dan irit untuk perjalanan dalam maupun luar kota.",
                fasilitas: ["AC", "USB Charger", "Supir"]
            },
            {
                kategori: "Mobil",
                nama: "Toyota Innova Zenix",
                merek: "Toyota",
                nopol: "B 5678 RNT",
                kapasitas: 7,
                harga_per_hari: 650000,
                harga_per_perjalanan: 0,
                deskripsi: "MPV premium dengan kabin lega untuk perjalanan bisnis dan keluarga.",
                fasilitas: ["AC", "USB Charger", "Bagasi Luas", "Supir"]
            },
            {
                kategori: "Bus",
                nama: "Bus Executive 20 Seat",
                merek: "Mercedes-Benz",
                nopol: "D 7001 BUS",
                kapasitas: 20,
                harga_per_hari: 0,
                harga_per_perjalanan: 150000,
                deskripsi: "Bus executive dengan konfigurasi kursi 2-2 yang nyaman untuk perjalanan antar kota.",
                fasilitas: ["AC", "WiFi", "USB Charger", "TV / Hiburan", "Reclining Seat", "Bagasi Luas", "Supir"]
            },
            {
                kategori: "Bus",
                nama: "Bus Pariwisata 16 Seat",
                merek: "Hino",
                nopol: "D 7002 BUS",
                kapasitas: 16,
                harga_per_hari: 0,
                harga_per_perjalanan: 120000,
                deskripsi: "Bus medium yang cocok untuk perjalanan wisata dan rombongan kecil.",
                fasilitas: ["AC", "USB Charger", "TV / Hiburan", "Reclining Seat", "Bagasi Luas", "Supir"]
            }
        ];

        const mapKendaraan = {};
        for (const item of daftarKendaraan) {
            await client.query(
                `INSERT INTO kendaraan (
                    id_kategori, nama_kendaraan, merek, nomor_polisi,
                    kapasitas, harga_per_hari, harga_per_perjalanan,
                    deskripsi, gambar, status
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                ON CONFLICT (nomor_polisi) DO NOTHING`,
                [
                    mapKategori[item.kategori],
                    item.nama,
                    item.merek,
                    item.nopol,
                    item.kapasitas,
                    item.harga_per_hari,
                    item.harga_per_perjalanan,
                    item.deskripsi,
                    null,
                    "tersedia"
                ]
            );
            const hasil = await client.query(
                "SELECT id_kendaraan FROM kendaraan WHERE nomor_polisi = $1",
                [item.nopol]
            );
            const idKendaraan = hasil.rows[0].id_kendaraan;
            mapKendaraan[item.nopol] = idKendaraan;

            // Relasi fasilitas kendaraan
            for (const namaFasilitas of item.fasilitas) {
                await client.query(
                    `INSERT INTO kendaraan_fasilitas (id_kendaraan, id_fasilitas)
                    VALUES ($1, $2)
                    ON CONFLICT (id_kendaraan, id_fasilitas) DO NOTHING`,
                    [idKendaraan, mapFasilitas[namaFasilitas]]
                );
            }

            // Konfigurasi kursi khusus bus (4 kursi per baris: A, B, C, D)
            if (item.kategori === "Bus") {
                const kolom = ["A", "B", "C", "D"];
                for (let i = 0; i < item.kapasitas; i++) {
                    const baris = Math.floor(i / 4) + 1;
                    const nomorKursi = `${baris}${kolom[i % 4]}`;
                    await client.query(
                        `INSERT INTO kursi_kendaraan (id_kendaraan, nomor_kursi, tipe_kursi)
                        VALUES ($1, $2, $3)
                        ON CONFLICT (id_kendaraan, nomor_kursi) DO NOTHING`,
                        [idKendaraan, nomorKursi, "reguler"]
                    );
                }
            }
        }

        // 6. Rute
        const daftarRute = [
            { asal: "Jakarta", tujuan: "Bandung", deskripsi: "Via Tol Cipularang" },
            { asal: "Jakarta", tujuan: "Yogyakarta", deskripsi: "Via Tol Trans Jawa" },
            { asal: "Bandung", tujuan: "Surabaya", deskripsi: "Via Tol Trans Jawa" }
        ];
        const mapRute = {};
        for (const item of daftarRute) {
            const key = `${item.asal}-${item.tujuan}`;
            const cek = await client.query(
                "SELECT id_rute FROM rute WHERE asal = $1 AND tujuan = $2 LIMIT 1",
                [item.asal, item.tujuan]
            );
            if (cek.rows.length > 0) {
                mapRute[key] = cek.rows[0].id_rute;
            } else {
                const hasil = await client.query(
                    `INSERT INTO rute (asal, tujuan, deskripsi)
                    VALUES ($1, $2, $3)
                    RETURNING id_rute`,
                    [item.asal, item.tujuan, item.deskripsi]
                );
                mapRute[key] = hasil.rows[0].id_rute;
            }
        }

        // 7. Jadwal contoh (dibuat relatif dari hari ini agar selalu aktif)
        const cekJadwal = await client.query("SELECT COUNT(*)::int AS total FROM jadwal");
        if (cekJadwal.rows[0].total === 0) {
            const daftarJadwal = [
                {
                    id_kendaraan: mapKendaraan["B 1234 RNT"],
                    id_layanan: mapLayanan["Sewa Harian"],
                    id_rute: null,
                    tambahHari: 1,
                    jamBerangkat: "08:00:00",
                    jamKembali: "20:00:00",
                    harga: 350000
                },
                {
                    id_kendaraan: mapKendaraan["B 5678 RNT"],
                    id_layanan: mapLayanan["Sewa Harian"],
                    id_rute: null,
                    tambahHari: 1,
                    jamBerangkat: "09:00:00",
                    jamKembali: "21:00:00",
                    harga: 650000
                },
                {
                    id_kendaraan: mapKendaraan["D 7001 BUS"],
                    id_layanan: mapLayanan["Antar Kota"],
                    id_rute: mapRute["Jakarta-Bandung"],
                    tambahHari: 1,
                    jamBerangkat: "07:00:00",
                    jamKembali: "11:00:00",
                    harga: 150000
                },
                {
                    id_kendaraan: mapKendaraan["D 7001 BUS"],
                    id_layanan: mapLayanan["Antar Kota"],
                    id_rute: mapRute["Jakarta-Bandung"],
                    tambahHari: 1,
                    jamBerangkat: "14:00:00",
                    jamKembali: "18:00:00",
                    harga: 150000
                },
                {
                    id_kendaraan: mapKendaraan["D 7002 BUS"],
                    id_layanan: mapLayanan["Wisata"],
                    id_rute: mapRute["Jakarta-Yogyakarta"],
                    tambahHari: 2,
                    jamBerangkat: "19:00:00",
                    jamKembali: "05:00:00",
                    tambahHariKembali: 3,
                    harga: 120000
                }
            ];

            for (const item of daftarJadwal) {
                const hariKembali = item.tambahHariKembali ?? item.tambahHari;
                await client.query(
                    `INSERT INTO jadwal (
                        id_kendaraan, id_layanan, id_rute,
                        waktu_berangkat, waktu_kembali, harga, status
                    )
                    VALUES (
                        $1, $2, $3,
                        (CURRENT_DATE + $4::int) + $5::time,
                        (CURRENT_DATE + $6::int) + $7::time,
                        $8, 'tersedia'
                    )`,
                    [
                        item.id_kendaraan,
                        item.id_layanan,
                        item.id_rute,
                        item.tambahHari,
                        item.jamBerangkat,
                        hariKembali,
                        item.jamKembali,
                        item.harga
                    ]
                );
            }
        }

        // 8. Template WhatsApp
        const daftarTemplate = [
            {
                nama: "Konfirmasi Pemesanan",
                isi: "Halo {nama}, pemesanan Anda dengan kode booking {kode_pemesanan} telah {status_pemesanan}. Status pembayaran: {status_pembayaran}. Kendaraan: {kendaraan}. Jadwal: {jadwal}. Total: Rp {total_harga}. Terima kasih telah memesan di Rental Kendaraan!"
            },
            {
                nama: "Pembayaran Diterima",
                isi: "Halo {nama}, pembayaran untuk kode booking {kode_pemesanan} sebesar Rp {total_harga} telah kami verifikasi (LUNAS). Silakan tunjukkan kode booking Anda saat keberangkatan {jadwal}. Terima kasih!"
            },
            {
                nama: "Pembayaran Ditolak",
                isi: "Halo {nama}, mohon maaf bukti pembayaran untuk kode booking {kode_pemesanan} belum dapat kami verifikasi. Silakan kirim ulang bukti pembayaran yang jelas melalui halaman cek pemesanan. Terima kasih."
            }
        ];
        for (const item of daftarTemplate) {
            const cek = await client.query(
                "SELECT id_template FROM template_whatsapp WHERE nama_template = $1 LIMIT 1",
                [item.nama]
            );
            if (cek.rows.length === 0) {
                await client.query(
                    "INSERT INTO template_whatsapp (nama_template, isi_pesan) VALUES ($1, $2)",
                    [item.nama, item.isi]
                );
            }
        }

        await client.query("COMMIT");
        console.log("Seed selesai! Data awal berhasil ditambahkan.");
        console.log("Akun admin demo -> email: admin@rental.test | password: admin123");
    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Gagal menjalankan seed:", err.message);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
}

seed();
