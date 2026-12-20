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
