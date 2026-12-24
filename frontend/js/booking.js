const TURNSTILE_SITE_KEY = "";
const formPemesanan = document.getElementById("formPemesanan");
const ringkasanPerjalanan = document.getElementById("ringkasanPerjalanan");
const pesan = document.getElementById("pesan");
const btnSubmit = document.getElementById("btnSubmit");
const btnKembali = document.getElementById("btnKembali");
const wadahCaptcha = document.getElementById("wadahCaptcha");
const inputTujuan = document.getElementById("tujuan");
const idJadwal = sessionStorage.getItem("id_jadwal");
const kursiDipilih = JSON.parse(sessionStorage.getItem("kursi_dipilih") || "[]");
const nomorKursiDipilih = JSON.parse(sessionStorage.getItem("nomor_kursi_dipilih") || "[]");
let dataJadwal = null;
let adalahBus = false;
let captchaWidgetId = null;

function normalisasiWa(nomor){
    return String(nomor || "").replace(/\D/g, "").replace(/^62/, "0");
}
function siapkanCaptcha(){
    if(!TURNSTILE_SITE_KEY){
        wadahCaptcha.innerHTML = `<div class="alert alert-light border small mb-0"><i class="bi bi-shield-check text-primary me-1"></i>Verifikasi anti-bot aktif saat <code>TURNSTILE_SITE_KEY</code> diisi untuk pengujian akhir.</div>`;
        return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = ()=>{
        captchaWidgetId = window.turnstile.render(wadahCaptcha, {sitekey: TURNSTILE_SITE_KEY});
    };
    document.head.appendChild(script);
}
async function muatRingkasan(){
    try{
        if(!idJadwal) throw new Error("Jadwal belum dipilih. Silakan ulangi dari daftar kendaraan.");
        const response = await fetch(`${API_URL}/jadwal/${encodeURIComponent(idJadwal)}`);
        if(!response.ok) throw new Error("Jadwal tidak ditemukan.");
        dataJadwal = await response.json();
        adalahBus = String(dataJadwal.nama_kategori || "").toLowerCase() === "bus";
        btnKembali.href = adalahBus ? "kursi.html" : `jadwal.html?id=${encodeURIComponent(dataJadwal.id_kendaraan)}`;
        if(adalahBus && kursiDipilih.length === 0){
            ringkasanPerjalanan.innerHTML = `<div class="alert alert-warning mb-0">Belum ada kursi bus dipilih. <a href="kursi.html">Pilih kursi terlebih dahulu</a>.</div>`;
            btnSubmit.disabled = true;
            return;
        }
        if(dataJadwal.rute_tujuan && !inputTujuan.value) inputTujuan.value = dataJadwal.rute_tujuan;
        const rute = dataJadwal.rute_asal && dataJadwal.rute_tujuan ? `${escapeHTML(dataJadwal.rute_asal)} → ${escapeHTML(dataJadwal.rute_tujuan)}` : "Sesuai permintaan";
        const jumlahUnit = adalahBus ? kursiDipilih.length : 1;
        const total = Number(dataJadwal.harga || 0) * jumlahUnit;
        const barisKursi = adalahBus ? `<p class="mb-1"><strong>Kursi:</strong> ${escapeHTML(nomorKursiDipilih.join(", "))} (${jumlahUnit} kursi)</p>` : "";
        ringkasanPerjalanan.innerHTML = `<p class="mb-1"><strong>Kendaraan:</strong> ${escapeHTML(dataJadwal.nama_kendaraan)} (${escapeHTML(dataJadwal.nama_kategori)})</p><p class="mb-1"><strong>Layanan:</strong> ${escapeHTML(dataJadwal.nama_layanan)}</p><p class="mb-1"><strong>Rute:</strong> ${rute}</p><p class="mb-1"><strong>Keberangkatan:</strong> ${escapeHTML(formatTanggal(dataJadwal.waktu_berangkat))}</p>${barisKursi}<hr class="my-2"><h5 class="text-primary fw-bold mb-0">Total Pembayaran: ${formatRupiah(total)}</h5>`;
    }catch(error){
        ringkasanPerjalanan.innerHTML = `<div class="alert alert-danger mb-0">${escapeHTML(error.message)}</div>`;
        btnSubmit.disabled = true;
    }
}
formPemesanan.addEventListener("submit", async(event)=>{
    event.preventDefault();
    if(!dataJadwal) return;
    const nama = document.getElementById("nama_pelanggan").value.trim();
    const ktp = document.getElementById("nomor_ktp").value.trim();
    const wa = normalisasiWa(document.getElementById("nomor_whatsapp").value);
    const email = document.getElementById("email").value.trim() || null;
    const lokasi = document.getElementById("lokasi_penjemputan").value.trim();
    const tujuan = inputTujuan.value.trim();
    if(!/^\d{16}$/.test(ktp)) return tampilkanPesan(pesan, "danger", "Nomor KTP harus terdiri dari 16 angka.");
    if(!/^08\d{8,13}$/.test(wa)) return tampilkanPesan(pesan, "danger", "Nomor WhatsApp tidak valid (contoh: 081234567890).");
    if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return tampilkanPesan(pesan, "danger", "Format email tidak valid.");
    let captchaToken = "";
    if(TURNSTILE_SITE_KEY && window.turnstile && captchaWidgetId !== null){
        captchaToken = window.turnstile.getResponse(captchaWidgetId);
        if(!captchaToken) return tampilkanPesan(pesan, "danger", "Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.");
    }
    const payload = {id_jadwal: Number(idJadwal), nama_pelanggan: nama, nomor_ktp: ktp, nomor_whatsapp: wa, email: email, lokasi_penjemputan: lokasi, tujuan: tujuan, kursi: adalahBus ? kursiDipilih.map(Number) : [], captcha_token: captchaToken};
    const teksAsli = btnSubmit.textContent;
    btnSubmit.disabled = true;
    btnSubmit.textContent = "Memproses...";
    pesan.innerHTML = "";
    try{
        const response = await fetch(`${API_URL}/pemesanan/checkout`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(payload)});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal membuat pemesanan.");
        sessionStorage.setItem("kode_pemesanan", hasil.data.kode_pemesanan);
        sessionStorage.setItem("verifikasi_pemesanan", wa);
        sessionStorage.setItem("hasil_pemesanan", JSON.stringify(hasil.data));
        sessionStorage.removeItem("kursi_dipilih");
        sessionStorage.removeItem("nomor_kursi_dipilih");
        tampilkanPesan(pesan, "success", `Pemesanan berhasil! Kode booking: ${hasil.data.kode_pemesanan}. Mengarahkan ke pembayaran...`);
        setTimeout(()=>{ window.location.href = "pembayaran.html"; }, 1000);
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
        if(TURNSTILE_SITE_KEY && window.turnstile && captchaWidgetId !== null) window.turnstile.reset(captchaWidgetId);
        btnSubmit.disabled = false;
        btnSubmit.textContent = teksAsli;
    }
});
siapkanCaptcha();
muatRingkasan();