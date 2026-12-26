-- Skema Database PostgreSQL
-- Car & Bus Rental Booking System (Javatekno 2026)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS admin (
    id_admin SERIAL PRIMARY KEY,
    nama_admin VARCHAR NOT NULL,
    email VARCHAR NOT NULL UNIQUE,
    kata_sandi VARCHAR NOT NULL,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS kategori (
    id_kategori SERIAL PRIMARY KEY,
    nama_kategori VARCHAR NOT NULL UNIQUE,
    deskripsi TEXT,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS layanan (
    id_layanan SERIAL PRIMARY KEY,
    nama_layanan VARCHAR NOT NULL,
    deskripsi TEXT,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fasilitas (
    id_fasilitas SERIAL PRIMARY KEY,
    nama_fasilitas VARCHAR NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS kendaraan (
    id_kendaraan SERIAL PRIMARY KEY,
    id_kategori INTEGER NOT NULL REFERENCES kategori(id_kategori),
    nama_kendaraan VARCHAR NOT NULL,
    merek VARCHAR,
    nomor_polisi VARCHAR NOT NULL UNIQUE,
    kapasitas INTEGER NOT NULL CHECK (kapasitas > 0),
    harga_per_hari BIGINT DEFAULT 0 CHECK (harga_per_hari >= 0),
    harga_per_perjalanan BIGINT DEFAULT 0 CHECK (harga_per_perjalanan >= 0),
    deskripsi TEXT,
    gambar VARCHAR,
    status VARCHAR DEFAULT 'tersedia' CHECK (status IN ('tersedia', 'tidak_tersedia', 'perawatan')),
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS kendaraan_fasilitas (
    id_kendaraan_fasilitas SERIAL PRIMARY KEY,
    id_kendaraan INTEGER NOT NULL REFERENCES kendaraan(id_kendaraan) ON DELETE CASCADE,
    id_fasilitas INTEGER NOT NULL REFERENCES fasilitas(id_fasilitas) ON DELETE CASCADE,
    UNIQUE (id_kendaraan, id_fasilitas)
);

CREATE TABLE IF NOT EXISTS kursi_kendaraan (
    id_kursi SERIAL PRIMARY KEY,
    id_kendaraan INTEGER NOT NULL REFERENCES kendaraan(id_kendaraan) ON DELETE CASCADE,
    nomor_kursi VARCHAR NOT NULL,
    tipe_kursi VARCHAR DEFAULT 'reguler',
    UNIQUE (id_kendaraan, nomor_kursi),
    UNIQUE (id_kursi, id_kendaraan)
);

CREATE TABLE IF NOT EXISTS rute (
    id_rute SERIAL PRIMARY KEY,
    asal VARCHAR NOT NULL,
    tujuan VARCHAR NOT NULL,
    deskripsi TEXT,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS jadwal (
    id_jadwal SERIAL PRIMARY KEY,
    id_kendaraan INTEGER NOT NULL REFERENCES kendaraan(id_kendaraan),
    id_layanan INTEGER NOT NULL REFERENCES layanan(id_layanan),
    id_rute INTEGER REFERENCES rute(id_rute),
    waktu_berangkat TIMESTAMP NOT NULL,
    waktu_kembali TIMESTAMP,
    harga BIGINT NOT NULL CHECK (harga >= 0),
    status VARCHAR DEFAULT 'tersedia' CHECK (status IN ('tersedia', 'penuh', 'dibatalkan')),
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CHECK (waktu_kembali IS NULL OR waktu_kembali > waktu_berangkat),
    UNIQUE (id_jadwal, id_kendaraan)
);

CREATE TABLE IF NOT EXISTS pelanggan (
    id_pelanggan SERIAL PRIMARY KEY,
    nama_pelanggan VARCHAR NOT NULL,
    nomor_ktp VARCHAR NOT NULL UNIQUE,
    nomor_whatsapp VARCHAR NOT NULL,
    email VARCHAR,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pemesanan (
    id_pemesanan SERIAL PRIMARY KEY,
    kode_pemesanan VARCHAR NOT NULL UNIQUE,
    id_pelanggan INTEGER NOT NULL REFERENCES pelanggan(id_pelanggan),
    id_jadwal INTEGER REFERENCES jadwal(id_jadwal),
    id_kendaraan INTEGER NOT NULL REFERENCES kendaraan(id_kendaraan),
    lokasi_penjemputan TEXT NOT NULL,
    lokasi_pengembalian TEXT NOT NULL,
    tujuan TEXT NOT NULL,
    tanggal_mulai DATE,
    tanggal_kembali DATE,
    jenis_sewa VARCHAR CONSTRAINT pemesanan_jenis_sewa_check
        CHECK (jenis_sewa IS NULL OR jenis_sewa IN ('dengan_sopir', 'lepas_kunci')),
    biaya_sopir BIGINT DEFAULT 0 CHECK (biaya_sopir >= 0),
    jumlah_hari INTEGER DEFAULT 1 CHECK (jumlah_hari > 0),
    total_harga BIGINT NOT NULL CHECK (total_harga >= 0),
    status_pemesanan VARCHAR DEFAULT 'menunggu' CHECK (status_pemesanan IN ('menunggu', 'dikonfirmasi', 'ditolak', 'selesai', 'dibatalkan')),
    status_pembayaran VARCHAR DEFAULT 'belum_bayar' CHECK (status_pembayaran IN ('belum_bayar', 'menunggu_verifikasi', 'lunas', 'ditolak')),
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pemesanan_sumber_check CHECK (
        (id_jadwal IS NOT NULL AND jenis_sewa IS NULL)
        OR (id_jadwal IS NULL AND jenis_sewa IN ('dengan_sopir', 'lepas_kunci'))
    ),
    CONSTRAINT pemesanan_tanggal_sewa_check CHECK (
        (id_jadwal IS NULL AND tanggal_mulai IS NOT NULL AND tanggal_kembali IS NOT NULL AND tanggal_kembali >= tanggal_mulai)
        OR (id_jadwal IS NOT NULL AND tanggal_mulai IS NULL AND tanggal_kembali IS NULL)
    )
);

CREATE TABLE IF NOT EXISTS pemesanan_kursi (
    id_pemesanan_kursi SERIAL PRIMARY KEY,
    id_pemesanan INTEGER NOT NULL REFERENCES pemesanan(id_pemesanan) ON DELETE CASCADE,
    id_jadwal INTEGER NOT NULL,
    id_kendaraan INTEGER NOT NULL,
    id_kursi INTEGER NOT NULL,
    UNIQUE (id_jadwal, id_kursi),
    FOREIGN KEY (id_jadwal, id_kendaraan) REFERENCES jadwal(id_jadwal, id_kendaraan),
    FOREIGN KEY (id_kursi, id_kendaraan) REFERENCES kursi_kendaraan(id_kursi, id_kendaraan)
);

CREATE TABLE IF NOT EXISTS pembayaran (
    id_pembayaran SERIAL PRIMARY KEY,
    id_pemesanan INTEGER NOT NULL REFERENCES pemesanan(id_pemesanan) ON DELETE CASCADE,
    metode_pembayaran VARCHAR NOT NULL,
    jumlah_bayar BIGINT NOT NULL CHECK (jumlah_bayar >= 0),
    bukti_pembayaran VARCHAR,
    status_pembayaran VARCHAR DEFAULT 'menunggu' CHECK (status_pembayaran IN ('menunggu', 'terverifikasi', 'ditolak')),
    id_admin INTEGER REFERENCES admin(id_admin),
    waktu_verifikasi TIMESTAMP,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel tambahan untuk template pesan WhatsApp (Admin)
CREATE TABLE IF NOT EXISTS template_whatsapp (
    id_template SERIAL PRIMARY KEY,
    nama_template VARCHAR NOT NULL,
    isi_pesan TEXT NOT NULL,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index pendukung query
CREATE INDEX IF NOT EXISTS idx_kendaraan_kategori ON kendaraan (id_kategori);
CREATE INDEX IF NOT EXISTS idx_jadwal_kendaraan ON jadwal (id_kendaraan);
CREATE INDEX IF NOT EXISTS idx_jadwal_waktu_berangkat ON jadwal (waktu_berangkat);
CREATE INDEX IF NOT EXISTS idx_pemesanan_jadwal ON pemesanan (id_jadwal);
CREATE INDEX IF NOT EXISTS idx_pemesanan_pelanggan ON pemesanan (id_pelanggan);
CREATE INDEX IF NOT EXISTS idx_pemesanan_status ON pemesanan (status_pemesanan);
CREATE INDEX IF NOT EXISTS idx_pembayaran_pemesanan ON pembayaran (id_pemesanan);

-- Contoh data awal template WhatsApp
INSERT INTO template_whatsapp (nama_template, isi_pesan)
SELECT 'Konfirmasi Pemesanan',
'Halo {nama}, pemesanan Anda dengan kode booking {kode_pemesanan} telah {status_pemesanan}. Status pembayaran: {status_pembayaran}. Kendaraan: {kendaraan}. Jadwal: {jadwal}. Total: Rp {total_harga}. Terima kasih telah memesan di Rental Kendaraan!'
WHERE NOT EXISTS (SELECT 1 FROM template_whatsapp WHERE nama_template = 'Konfirmasi Pemesanan');

INSERT INTO template_whatsapp (nama_template, isi_pesan)
SELECT 'Pembayaran Diterima',
'Halo {nama}, pembayaran untuk kode booking {kode_pemesanan} sebesar Rp {total_harga} telah kami verifikasi (LUNAS). Silakan tunjukkan kode booking Anda saat keberangkatan {jadwal}. Terima kasih!'
WHERE NOT EXISTS (SELECT 1 FROM template_whatsapp WHERE nama_template = 'Pembayaran Diterima');

INSERT INTO template_whatsapp (nama_template, isi_pesan)
SELECT 'Pembayaran Ditolak',
'Halo {nama}, mohon maaf bukti pembayaran untuk kode booking {kode_pemesanan} belum dapat kami verifikasi. Silakan kirim ulang bukti pembayaran yang jelas melalui halaman cek pemesanan. Terima kasih.'
WHERE NOT EXISTS (SELECT 1 FROM template_whatsapp WHERE nama_template = 'Pembayaran Ditolak');
