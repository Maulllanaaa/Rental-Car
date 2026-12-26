const crypto = require("crypto");

function validasiEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function buatKodePemesanan() {
    const sekarang = new Date();
    const tahun = sekarang.getFullYear();
    const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
    const tanggal = String(sekarang.getDate()).padStart(2, "0");
    const acak = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `BK-${tahun}${bulan}${tanggal}-${acak}`;
}

function hitungHariSewa(tanggalMulai, tanggalKembali) {
    const mulai = new Date(`${tanggalMulai}T00:00:00Z`);
    const kembali = new Date(`${tanggalKembali}T00:00:00Z`);
    if (Number.isNaN(mulai.getTime()) || Number.isNaN(kembali.getTime()) || kembali < mulai) {
        return null;
    }
    return Math.max(1, Math.ceil((kembali - mulai) / 86400000));
}

function tanggalHariIniWib() {
    return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function verifikasiCaptcha(token) {
    const secret = process.env.CAPTCHA_SECRET_KEY;
    if (!secret) {
        return { ok: false, status: 503, pesan: "Verifikasi keamanan belum aktif. Silakan coba lagi nanti" };
    }
    if (!token) {
        return { ok: false, status: 400, pesan: "Silakan selesaikan verifikasi keamanan terlebih dahulu" };
    }

    const provider = (process.env.CAPTCHA_PROVIDER || "turnstile").toLowerCase();
    const url = provider === "recaptcha"
        ? "https://www.google.com/recaptcha/api/siteverify"
        : "https://challenges.cloudflare.com/turnstile/v0/siteverify";

    const body = new URLSearchParams({
        secret: secret,
        response: token
    });

    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: body.toString()
    });

    if (!response.ok) {
        return { ok: false, status: 503, pesan: "Layanan verifikasi keamanan sedang tidak dapat diakses" };
    }
    const data = await response.json();
    if (data.success !== true) {
        return { ok: false, status: 400, pesan: "Verifikasi keamanan gagal. Silakan coba lagi" };
    }
    return { ok: true };
}

module.exports = {
    validasiEmail,
    buatKodePemesanan,
    hitungHariSewa,
    tanggalHariIniWib,
    verifikasiCaptcha
};
