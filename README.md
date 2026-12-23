# Car & Bus Rental Booking System

Project tugas magang **Javatekno Internship Project Assignment 2026** — aplikasi sistem pemesanan kendaraan (mobil dan bus) secara online berbasis web. Customer dapat melakukan pemesanan tanpa registrasi atau login, sedangkan Administrator mengelola layanan, armada, rute, jadwal, kursi, pemesanan, pembayaran, dan laporan melalui halaman admin.

> **Status pengembangan:** Project masih dalam tahap pengerjaan (fondasi backend CRUD & autentikasi admin sudah berjalan, halaman awal customer sudah ada, dan fitur inti transaksi/keamanan/admin sedang dilengkapi bertahap).

---

## Teknologi yang Digunakan

- **Backend:** Node.js, Express 5, `pg` (PostgreSQL), `jsonwebtoken` (JWT), `dotenv`, `cors`
- **Database:** PostgreSQL
- **Frontend:** HTML, CSS, JavaScript (Vanilla), Bootstrap 5 & Bootstrap Icons
- **Package tambahan (sudah terinstall, akan dipakai pada tahap berikutnya):** `multer` (upload bukti bayar), `express-rate-limit` (rate limiting), `bcryptjs`

---

## Struktur Folder

```text
Rental Car/
├── backend/
│   ├── middleware/
│   │   └── auth.js          # Middleware verifikasi JWT admin
│   ├── routes/              # Endpoint API (auth, kendaraan, jadwal, dll.)
│   ├── db.js                # Koneksi pool PostgreSQL
│   ├── server.js            # Entry point server Express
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

**Backend API**
- Autentikasi login administrator (`POST /api/auth/login`) menggunakan JWT.
- Middleware pembatasan hak akses admin (`verifikasiAdmin`).
- CRUD master data (dilindungi JWT untuk operasi ubah/hapus):
  - Kendaraan (`/api/kendaraan`)
  - Kategori (`/api/kategori`)
  - Layanan (`/api/layanan`)
  - Fasilitas (`/api/fasilitas`) & relasi kendaraan-fasilitas (`/api/kendaraan-fasilitas`)
  - Rute (`/api/rute`)
  - Jadwal (`/api/jadwal`)
  - Kursi kendaraan (`/api/kursi-kendaraan`)
- CRUD pelanggan (`/api/pelanggan`) dan endpoint input data pelanggan publik tanpa login (`POST /api/pelanggan/daftar`).
- CRUD pemesanan (`/api/pemesanan`, akses baca & ubah khusus admin), pemesanan kursi (`/api/pemesanan-kursi`), dan pembayaran (`/api/pembayaran`).
- Penyajian file statis `/uploads` untuk gambar kendaraan/bukti pembayaran.

**Frontend Customer (Tahap Awal)**
- Halaman beranda dan daftar kendaraan (`index.html`).
- Halaman detail kendaraan (`detail.html`).
- Formulir data pelanggan & informasi perjalanan tanpa login (`booking.html`).
- Halaman pilihan jadwal tersedia (`jadwal.html`).
- Denah pemilihan kursi bus (`kursi.html`).
- Tampilan halaman pembayaran (`pembayaran.html`).

### 2. Fitur Inti yang Sedang/Akan Dikerjakan

- **Backend & Keamanan:**
  - Endpoint checkout publik dengan transaksi database (`BEGIN/COMMIT/ROLLBACK`), generate kode booking unik, dan pencegahan *double booking* kendaraan/kursi.
  - Endpoint publik ketersediaan kursi per jadwal (tanpa membuka data pemesanan orang lain).
  - Endpoint cek pemesanan publik (kode booking + verifikasi nomor WhatsApp/KTP).
  - Upload bukti transfer manual dengan `multer` + validasi jumlah bayar & sinkronisasi status pembayaran ke tabel pemesanan.
  - Validasi input backend, `express-rate-limit`, dan mekanisme anti-bot / CAPTCHA pada form pemesanan.
  - Endpoint statistik dashboard, laporan pendapatan, ubah status pemesanan/perjalanan, serta pengelolaan template pesan WhatsApp.
  - File skema database (`database.sql`) dan template konfigurasi (`.env.example`).
- **Frontend Customer:**
  - Filter layanan mobil dan bus di beranda, serta tampilan fasilitas kendaraan di halaman detail.
  - Integrasi `pembayaran.js` (rincian biaya, total, upload bukti transfer).
  - Halaman cek pemesanan (`cek.html`) dan halaman bukti pemesanan / invoice / tiket digital.
- **Frontend Administrator:**
  - Login admin, dashboard statistik, CRUD master data, verifikasi pembayaran, terima/tolak pesanan, ubah status perjalanan, data pelanggan, laporan pendapatan, dan kirim konfirmasi WhatsApp.

---

## Cara Menjalankan Project

### Prasyarat
- **Node.js** (disarankan v18+) dan **npm**
- **PostgreSQL** yang sudah berjalan (beserta database dan tabel yang sesuai, serta ekstensi `pgcrypto` jika password admin diverifikasi menggunakan `crypt()`)

### 1. Clone Repository
```bash
git clone <URL_REPOSITORY_KAMU>
cd "Rental Car"
```

### 2. Konfigurasi & Jalankan Backend
```bash
cd backend
npm install
```

Buat file `backend/.env` (file ini tidak di-commit ke Git) dengan variabel berikut:
```env
DB_USER=postgres
DB_PASSWORD=password_kamu
DB_HOST=localhost
DB_PORT=5432
DB_NAME=nama_database_kamu
PORT=5000
JWT_SECRET=rahasia_jwt_yang_panjang_dan_acak
JWT_EXPIRES_IN=1d
```

Jalankan server backend:
```bash
# Mode development (dengan nodemon)
npm run dev

# atau mode biasa
npm start
```

Jika berhasil, backend berjalan di `http://localhost:5000` (endpoint cek: `GET http://localhost:5000/`).

> **Catatan:** Script `npm run seed` ada di `package.json`, tetapi file `seed.js` belum dibuat.

### 3. Jalankan Frontend
Frontend menggunakan HTML, CSS, dan JavaScript statis yang terhubung ke `http://localhost:5000/api`.

Buka folder `frontend/` menggunakan salah satu cara berikut:
- **VS Code Live Server** (disarankan): klik kanan `frontend/index.html` → **Open with Live Server**.
- Atau jalankan server statis sederhana dari terminal, lalu buka `index.html` melalui browser.

---

## Daftar Tools AI yang Digunakan

Sesuai ketentuan tugas 5.7, berikut tools AI yang digunakan selama pengembangan project ini:

| Tool AI | Peran / Pemanfaatan |
|---|---|
| **Google Antigravity** (AI coding assistant) | Review kode terhadap spesifikasi tugas, identifikasi dan perbaikan bug minor (dengan mempertahankan gaya penulisan kode), penyusunan roadmap pengerjaan, dan pembuatan dokumentasi `README.md`. |
| *(Tambahkan tool AI lain jika kamu menggunakannya, misalnya ChatGPT / GitHub Copilot / Claude / dll.)* | *(Jelaskan singkat penggunaannya, misalnya diskusi rancangan database, debugging, atau referensi Bootstrap.)* |

---

## Catatan Keamanan Repository

- Jangan mengunggah file `.env`, password database, `JWT_SECRET`, API key, atau kredensial lainnya ke repository.
- Repository ini bersifat publik untuk keperluan pemeriksaan dan presentasi program magang **Javatekno Mitra Solusi**.
