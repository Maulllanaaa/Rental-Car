const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const folderUploads = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(folderUploads)) {
    fs.mkdirSync(folderUploads, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, folderUploads);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const namaUnik = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
        cb(null, namaUnik);
    }
});

const fileFilter = (req, file, cb) => {
    const tipeDiizinkan = ["image/jpeg", "image/jpg", "image/png"];
    if (!tipeDiizinkan.includes(file.mimetype)) {
        return cb(new Error("Format file harus JPG, JPEG, atau PNG"), false);
    }
    cb(null, true);
};

const uploadGambar = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024
    }
});

module.exports = uploadGambar;
