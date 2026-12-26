ALTER TABLE pemesanan ADD COLUMN IF NOT EXISTS id_kendaraan INTEGER REFERENCES kendaraan(id_kendaraan);
ALTER TABLE pemesanan ADD COLUMN IF NOT EXISTS tanggal_mulai DATE;
ALTER TABLE pemesanan ADD COLUMN IF NOT EXISTS tanggal_kembali DATE;
ALTER TABLE pemesanan ADD COLUMN IF NOT EXISTS jenis_sewa VARCHAR;
ALTER TABLE pemesanan ADD COLUMN IF NOT EXISTS lokasi_pengembalian TEXT;
ALTER TABLE pemesanan ADD COLUMN IF NOT EXISTS biaya_sopir BIGINT DEFAULT 0 CHECK (biaya_sopir >= 0);
ALTER TABLE pemesanan ADD COLUMN IF NOT EXISTS jumlah_hari INTEGER DEFAULT 1 CHECK (jumlah_hari > 0);

UPDATE pemesanan p
SET id_kendaraan = j.id_kendaraan
FROM jadwal j
WHERE p.id_jadwal = j.id_jadwal AND p.id_kendaraan IS NULL;

UPDATE pemesanan
SET lokasi_pengembalian = lokasi_penjemputan
WHERE lokasi_pengembalian IS NULL;

ALTER TABLE pemesanan ALTER COLUMN id_jadwal DROP NOT NULL;
ALTER TABLE pemesanan ALTER COLUMN id_kendaraan SET NOT NULL;
ALTER TABLE pemesanan ALTER COLUMN lokasi_pengembalian SET NOT NULL;

ALTER TABLE pemesanan DROP CONSTRAINT IF EXISTS pemesanan_jenis_sewa_check;
ALTER TABLE pemesanan ADD CONSTRAINT pemesanan_jenis_sewa_check
CHECK (jenis_sewa IS NULL OR jenis_sewa IN ('dengan_sopir', 'lepas_kunci'));

ALTER TABLE pemesanan DROP CONSTRAINT IF EXISTS pemesanan_sumber_check;
ALTER TABLE pemesanan ADD CONSTRAINT pemesanan_sumber_check
CHECK (
    (id_jadwal IS NOT NULL AND jenis_sewa IS NULL)
    OR (id_jadwal IS NULL AND jenis_sewa IN ('dengan_sopir', 'lepas_kunci'))
);

ALTER TABLE pemesanan DROP CONSTRAINT IF EXISTS pemesanan_tanggal_sewa_check;
ALTER TABLE pemesanan ADD CONSTRAINT pemesanan_tanggal_sewa_check
CHECK (
    (id_jadwal IS NULL AND tanggal_mulai IS NOT NULL AND tanggal_kembali IS NOT NULL AND tanggal_kembali >= tanggal_mulai)
    OR (id_jadwal IS NOT NULL AND tanggal_mulai IS NULL AND tanggal_kembali IS NULL)
);
