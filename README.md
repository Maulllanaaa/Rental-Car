# Car & Bus Rental Booking System

Project tugas magang **Javatekno Internship Project Assignment 2026** — aplikasi sistem pemesanan kendaraan (mobil dan bus) secara online berbasis web. Customer dapat melakukan pemesanan tanpa registrasi atau login, sedangkan Administrator mengelola layanan, armada, rute, jadwal, kursi, pemesanan, pembayaran, laporan, dan konfirmasi WhatsApp melalui halaman admin.

> **Status pengembangan:** Kode inti **backend sudah selesai** (termasuk skema `database.sql` dan `seed.js`). Bagian **frontend customer & halaman admin** sedang dilanjutkan bertahap.

---

## Teknologi yang Digunakan

- **Backend:** Node.js, Express 5, `pg` (PostgreSQL), `jsonwebtoken` (JWT), `multer`, `express-rate-limit`, `dotenv`, `cors`
- **Database:** PostgreSQL (dengan ekstensi `pgcrypto`)
- **Frontend:** HTML, CSS, JavaScript (Vanilla), Bootstrap 5 & Bootstrap Icons

---

## Struktur Folder

```text
Rental Car/
├── backend/
│   ├── middleware/
│   │   ├── auth.js          # Middleware verifikasi JWT admin
│   │   └── upload.js        # Konfigurasi multer (upload JPG/PNG, maks 2MB)
│   ├── routes/
│   │   ├── admin.js         # Dashboard statistik & laporan transaksi
│   │   ├── auth.js          # Login administrator
│   │   ├── fasilitas.js
│   │   ├── jadwal.js        # Filter jadwal & ketersediaan kursi publik
│   │   ├── kategori.js
│   │   ├── kendaraan.js     # Filter, upload foto & fasilitas kendaraan
│   │   ├── kendaraan_fasilitas.js
│   │   ├── kursi_kendaraan.js
│   │   ├── layanan.js
│   │   ├── pelanggan.js
│   │   ├── pembayaran.js    # Upload bukti bayar & verifikasi admin
│   │   ├── pemesanan.js     # Checkout transaksi, cek pesanan & status admin
│   │   ├── pemesanan_kursi.js
│   │   ├── rute.js
│   │   └── whatsapp.js      # Template pesan & pembuat link wa.me
│   ├── .env.example         # Template variabel environment (tanpa secret)
│   ├── database.sql         # Skema database PostgreSQL + tabel template_whatsapp
│   ├── db.js                # Koneksi pool PostgreSQL
│   ├── seed.js              # Data awal (admin demo, armada, kursi, rute, jadwal)
│   ├── server.js            # Entry point server Express + rate limiting
│   └── package.json
├── frontend/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── booking.js
│   │   ├── detail.js
│   │   ├── jadwal.js
│   │   └── kursi.js
│   ├── booking.html
│   ├── detail.html
│   ├── index.html
│   ├── jadwal.html
│   ├── kursi.html
│   └── pembayaran.html
├── .gitignore
└── README.md
```

---

## Daftar Fitur

### 1. Fitur yang Sudah Ada

**Backend API (Selesai — Siap Diuji)**

- Autentikasi login administrator (`POST /api/auth/login`) menggunakan JWT dan middleware `verifikasiAdmin`.
- Rate limiting (`express-rate-limit`) pada login admin dan endpoint publik transaksi (`checkout`, `cek`, `pelanggan/daftar`, `pembayaran`).
- CRUD master data (dilindungi JWT untuk operasi ubah/hapus):
  - Kendaraan (`/api/kendaraan`) — mendukung filter `?kategori=` / `?id_kategori=` / `?status=`, upload foto opsional via `multer`, dan endpoint fasilitas (`GET /api/kendaraan/:id/fasilitas`).
  - Kategori (`/api/kategori`), Layanan (`/api/layanan`), Fasilitas (`/api/fasilitas`), Relasi Kendaraan-Fasilitas (`/api/kendaraan-fasilitas`).
  - Rute (`/api/rute`) dan Kursi Kendaraan (`/api/kursi-kendaraan`).
  - Jadwal bus (`/api/jadwal`) — admin hanya dapat membuat atau mengubah jadwal untuk kendaraan kategori bus; mendukung filter `?id_kendaraan=&tanggal=&id_rute=&id_layanan=&status=` serta endpoint publik ketersediaan kursi per jadwal (`GET /api/jadwal/:id/kursi`, tanpa membocorkan `id_pemesanan`).
- Pemesanan tanpa login:
  - `POST /api/pemesanan/checkout` — validasi KTP (16 digit), nomor WhatsApp, & email; hook verifikasi CAPTCHA (Cloudflare Turnstile / Google reCAPTCHA); transaksi PostgreSQL (`BEGIN/COMMIT/ROLLBACK`); lock jadwal `FOR UPDATE`; pencegahan _double booking_ kursi (bus) maupun jadwal (mobil); hitung ulang `total_harga` di server; `ON CONFLICT (nomor_ktp)` agar pelanggan lama dapat memesan ulang; dan pembuatan `kode_pemesanan` unik (`BK-YYYYMMDD-XXXXXX`).
  - `POST /api/pemesanan/cek` — cek status pemesanan & pembayaran menggunakan kode booking + verifikasi nomor WhatsApp/KTP (nomor KTP disensor pada response publik).
  - Operasional admin: `GET /api/pemesanan`, `GET /api/pemesanan/:id/detail`, dan `PATCH /api/pemesanan/:id/status` (terima/tolak/selesai/batal; kursi otomatis dilepas jika ditolak/dibatalkan).
- Pembayaran:
  - `POST /api/pembayaran` (`multipart/form-data`) — verifikasi kode booking + WA/KTP, wajib upload gambar bukti transfer (JPG/PNG maks 2MB) untuk `transfer_bank`, validasi nominal terhadap `total_harga` database, dan sinkronisasi status ke `pemesanan` (`menunggu_verifikasi`).
  - `PUT /api/pembayaran/:id` (admin) — verifikasi pembayaran menggunakan `id_admin` dari token JWT dan sinkronisasi otomatis ke `pemesanan.status_pembayaran` (`lunas` / `ditolak`).
- Dashboard, laporan & WhatsApp (admin):
  - `GET /api/admin/dashboard` — statistik kendaraan, pelanggan, pemesanan, pembayaran menunggu verifikasi, total pendapatan lunas, dan transaksi terbaru.
  - `GET /api/admin/laporan` — filter tanggal/status transaksi beserta ringkasan total pendapatan.
  - `/api/whatsapp/template` (CRUD template pesan) & `POST /api/whatsapp/link` (pembuat link `https://wa.me/...` otomatis dari template).
- Penyajian file statis `/uploads` (folder diabaikan oleh Git lewat `.gitignore`) dan penanganan error upload `multer` dalam format JSON.
- Dokumentasi skema database (`backend/database.sql`) dan data awal (`backend/seed.js`).

**Frontend Customer (Tahap Awal)**

- Halaman beranda dan daftar kendaraan (`index.html`).
- Halaman detail kendaraan (`detail.html`).
- Formulir data pelanggan & informasi perjalanan (`booking.html`).
- Halaman pilihan jadwal (`jadwal.html`).
- Denah pemilihan kursi bus (`kursi.html`).
- Tampilan halaman pembayaran (`pembayaran.html`).

### 2. Tahap Berikutnya yang Belum Dikerjakan

- **Finalisasi Keamanan Kecil Backend:**
  - Menambahkan `verifikasiAdmin` pada `GET /api/pemesanan-kursi` setelah `frontend/js/kursi.js` dipindahkan ke `GET /api/jadwal/:id/kursi`.
  - Mengisi `CAPTCHA_SECRET_KEY` di `backend/.env` untuk verifikasi Cloudflare Turnstile / Google reCAPTCHA saat pengujian akhir & presentasi.
- **Frontend Customer:**
  - Membuat `js/common.js`, merapikan alur pemesanan (`detail`, `jadwal`, `kursi`, `booking`) termasuk filter mobil/bus, tampilan fasilitas, perbaikan filter tanggal timezone, dan integrasi CAPTCHA.
  - Membuat `js/pembayaran.js` (upload bukti transfer + rincian biaya), `cek.html` + `js/cek.js`, dan `tiket.html` + `js/tiket.js` (bukti/invoice/tiket digital siap cetak).
- **Frontend Administrator:**
  - Halaman `admin/login.html`, `admin/dashboard.html`, CRUD master data (`kendaraan` + modal fasilitas, `kategori`, `layanan`, `fasilitas`, `rute`, `jadwal`, `kursi`), kelola `pemesanan` & `pemesanan-detail` (terima/tolak, status perjalanan, verifikasi bayar, kirim WA), `pembayaran`, `pelanggan`, `laporan`, dan `whatsapp`.

---

## Cara Menjalankan Project

### Prasyarat

- **Node.js** (disarankan v18+) dan **npm**
- **PostgreSQL** yang sudah berjalan

### 1. Clone Repository

```bash
git clone <URL_REPOSITORY_KAMU>
cd "Rental Car"
```

### 2. Konfigurasi Database & Backend

```bash
cd backend
npm install
```

Salin file `backend/.env.example` menjadi `backend/.env`, lalu isi sesuai konfigurasi lokal kamu (file `.env` **tidak boleh** di-commit ke Git):

```env
DB_USER=postgres
DB_PASSWORD=password_kamu
DB_HOST=localhost
DB_PORT=5432
DB_NAME=nama_database_kamu
PORT=5000
JWT_SECRET=rahasia_jwt_yang_panjang_dan_acak
JWT_EXPIRES_IN=1d

# Opsional: isi jika memakai Cloudflare Turnstile atau Google reCAPTCHA
# CAPTCHA_PROVIDER=turnstile
# CAPTCHA_SECRET_KEY=isi_secret_key_kamu
```

Buat struktur tabel (jika database masih kosong) menggunakan `backend/database.sql`, lalu isi data awal dengan seeder:

```bash
npm run seed
```

Akun admin demo yang dibuat oleh `seed.js` (hanya untuk pengembangan lokal — segera ganti sebelum dipakai di luar lokal):

- **Email:** `admin@rental.test`
- **Password:** `admin123`

Jalankan server backend:

```bash
# Mode development (dengan nodemon)
npm run dev

# atau mode biasa
npm start
```

Jika berhasil, server berjalan di `http://localhost:5000` (cek: `GET http://localhost:5000/`).

### 3. Jalankan Frontend

Frontend menggunakan HTML, CSS, dan JavaScript statis yang terhubung ke `http://localhost:5000/api`.

Buka folder `frontend/` menggunakan **VS Code Live Server**:

- Klik kanan `frontend/index.html` → **Open with Live Server**.

---

## Daftar Tools AI yang Digunakan

Sesuai ketentuan tugas 5.7, berikut tools AI yang digunakan selama pengembangan project ini:

| Tool AI                                      | Peran / Pemanfaatan                                                                                                                                   |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Google Antigravity** (AI coding assistant) | Review kode terhadap spesifikasi tugas, identifikasi dan membantu menemukan serta perbaikan bug, perancangan struktur folder frontend, membantu penyelesaian endpoint backend.

---

## Catatan Keamanan Repository

- Jangan mengunggah file `.env`, password database, `JWT_SECRET`, API key, folder `backend/uploads/`, atau kredensial lainnya ke repository.
- Repository ini bersifat publik untuk keperluan pemeriksaan dan presentasi program magang **Javatekno Mitra Solusi**.
