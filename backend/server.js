const cors = require("cors");
const express = require("express");
const path = require("path");
require("dotenv").config();
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (req, res) =>{
    res.send("Selamat datang di Server Backend Rental Kendaraan");
});

const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

// kendaraan
const kendaraanRoutes = require("./routes/kendaraan");
app.use("/api/kendaraan", kendaraanRoutes);

// fasilitas
const fasilitasRoutes = require("./routes/fasilitas");
app.use("/api/fasilitas", fasilitasRoutes);

// kategori
const kategoriRoutes = require("./routes/kategori");
app.use("/api/kategori", kategoriRoutes);

// layanan
const layananRoutes = require("./routes/layanan");
app.use("/api/layanan", layananRoutes);

// kendaraan_fasilitas
const kendaraanFasilitasRoutes = require("./routes/kendaraan_fasilitas");
app.use("/api/kendaraan-fasilitas", kendaraanFasilitasRoutes);

// rute
const ruteRoutes = require("./routes/rute");
app.use("/api/rute", ruteRoutes);

// jadwal
const jadwalRoutes = require("./routes/jadwal");
app.use("/api/jadwal", jadwalRoutes);

// kursi_kendaraan
const kursiKendaraanRoutes = require("./routes/kursi_kendaraan");
app.use("/api/kursi-kendaraan", kursiKendaraanRoutes);

// pelanggan
const pelangganRoutes = require("./routes/pelanggan");
app.use("/api/pelanggan", pelangganRoutes);

// pemesanan
const pemesananRoutes = require("./routes/pemesanan");
app.use("/api/pemesanan", pemesananRoutes);

// pemesanan_kursi
const pemesananKursiRoutes = require("./routes/pemesanan_kursi");
app.use("/api/pemesanan-kursi", pemesananKursiRoutes);

// pembayaran
const pembayaranRoutes = require("./routes/pembayaran");
app.use("/api/pembayaran", pembayaranRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server berhasil berjalan di http://localhost:${PORT}`);
});
