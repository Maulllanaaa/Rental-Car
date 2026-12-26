const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const folderKendaraan = path.join(__dirname, "..", "uploads", "kendaraan");
const folderBukti = path.join(__dirname, "..", "uploads", "bukti");
if(!fs.existsSync(folderKendaraan)) fs.mkdirSync(folderKendaraan, {recursive: true});
if(!fs.existsSync(folderBukti)) fs.mkdirSync(folderBukti, {recursive: true});

const ekstensiDariMime = {
    "image/jpeg": ".jpg",
    "image/png": ".png"
};

function buatStorage(folder){
    return multer.diskStorage({
        destination: (req, file, cb)=> cb(null, folder),
        filename: (req, file, cb)=>{
            const ext = ekstensiDariMime[file.mimetype] || ".bin";
            const namaUnik = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
            cb(null, namaUnik);
        }
    });
}

function fileFilter(req, file, cb){
    if(!ekstensiDariMime[file.mimetype]){
        return cb(new Error("Format file harus JPG atau PNG"), false);
    }
    cb(null, true);
}

function cekTipeGambarAsli(filePath){
    const fd = fs.openSync(filePath, "r");
    try{
        const header = Buffer.alloc(8);
        const dibaca = fs.readSync(fd, header, 0, 8, 0);
        if(dibaca >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff){
            return {mime: "image/jpeg", ext: ".jpg"};
        }
        if(dibaca >= 8 && header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47 && header[4] === 0x0d && header[5] === 0x0a && header[6] === 0x1a && header[7] === 0x0a){
            return {mime: "image/png", ext: ".png"};
        }
        return null;
    }finally{
        fs.closeSync(fd);
    }
}

function validasiDanRapikanGambar(req, res, next){
    if(!req.file) return next();
    try{
        const hasil = cekTipeGambarAsli(req.file.path);
        if(!hasil){
            if(fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
            return res.status(400).json({pesan: "Isi file bukan gambar JPG atau PNG yang valid"});
        }
        const extSekarang = path.extname(req.file.filename).toLowerCase();
        if(extSekarang !== hasil.ext){
            const namaBaru = req.file.filename.slice(0, -extSekarang.length) + hasil.ext;
            const pathBaru = path.join(path.dirname(req.file.path), namaBaru);
            fs.renameSync(req.file.path, pathBaru);
            req.file.filename = namaBaru;
            req.file.path = pathBaru;
        }
        next();
    }catch(err){
        if(req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.status(400).json({pesan: "File gambar tidak dapat diverifikasi"});
    }
}

const batasUpload = {fileSize: 2 * 1024 * 1024};
const uploadKendaraan = multer({storage: buatStorage(folderKendaraan), fileFilter, limits: batasUpload});
const uploadBukti = multer({storage: buatStorage(folderBukti), fileFilter, limits: batasUpload});

module.exports = {uploadKendaraan, uploadBukti, validasiDanRapikanGambar, folderKendaraan, folderBukti};