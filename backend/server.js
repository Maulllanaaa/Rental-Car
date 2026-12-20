const cors = require("cors");
const express = require("express");
const app = express();
const pool = require("./db");

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended: true}));

const helmet = require("helmet");
const rateLimit = require("express-rate-Limit");
app.use(helmet());
const pembatasanRequest = rateLimit({
    windowMs : 15 * 60 * 1000,
    max : 100,
    massage : {
        berhasil : false,
        pesan : "terlalu banyak permintaan"
    }
});
app.use(pembatasanRequest);

app.get("/", (req, res) =>{
    res,send("Selamat datang di Server Backend Rental Kendaraan");
})

const kendaraanRoutes = require("./routes/kendaraan");
app.use("/api/kendaraan", kendaraanRoutes);

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Server berhasil berjalan di http://localhost:${PORT}`);
});
