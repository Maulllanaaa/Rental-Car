const express = require("express");
const router = express.Router();
const pool = require("../db");
const jwt = require("jsonwebtoken");

router.post("/login", async (req, res)=>{
    try{
        const{email, password} = req.body
        if(!email || !password){
            return res.status(400).json({
                pesan :" email/password wajib diisi"
            });
        }

        const result = await pool.query("SELECT * FROM admin WHERE email = $1", [email]);
        if(result.rows.length === 0 ){
            return res.status(401).json({
                 pesan: "Email atau password salah"
            });
        }
        const admin = result.rows[0];
        const cekPassword = await pool.query("SELECT crypt($1, $2)=$2 AS cocok", [password, admin.kata_sandi]);
        const passwordValid = cekPassword.rows[0].cocok;
        if(!passwordValid){
            return res.status(401).json({
                pesan : "email/password salah"
            })
        }

        const token = jwt.sign(
            {
                id_admin : admin.id_admin,
                email : admin.email,
                role : "admin"
            },
            process.env.JWT_SECRET,
            {
                expiresIn : process.env.JWT_EXPIRES_IN || "1d"
            }
        );
        res.json({
            pesan : "loagin berhasil",
            token : token,
            admin : {
                id_admin : admin.id_admin,
                nama_admin : admin.nama_admin,
                email : admin.email
            }
        });
    }catch(err){
        console.error(err.message);
        res.status(500).json({
            error : "terjadi keslahan pada server"
        })
    }
})

module.exports = router;