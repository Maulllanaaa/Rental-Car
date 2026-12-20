const jwt = require("jsonwebtoken");
const verifikasiAdmin = (req,res, next)=>{
    const token = req.headers.authorization?.split(" ")[1];
    if(!token){
        return res.status(401).json({
            pesan: "silahkan login dahulu"
        });
    }
    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role !== "admin"){
            return res.status(403).json({
                pesan: "akses hanya admin"
            });
        }
        req.admin = decoded;
        next();
    }catch(error){
        return res.status(401).json({
            pesan : "token tidak valid"
        });
    }
};
module.exports = verifikasiAdmin;