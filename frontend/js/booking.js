const formPemesanan = document.getElementById("formPemesanan");
const ringkasanPerjalanan = document.getElementById("ringkasanPerjalanan");
const pesan = document.getElementById("pesan");
const btnSubmit = document.getElementById("btnSubmit");
const btnKembali = document.getElementById("btnKembali");
const wadahCaptcha = document.getElementById("wadahCaptcha");
const inputLokasiPenjemputanSopir = document.getElementById("lokasi_penjemputan_sopir");
const inputLokasiPengembalianSopir = document.getElementById("lokasi_pengembalian_sopir");
const selectCabangPengambilan = document.getElementById("cabang_pengambilan");
const selectCabangPengembalian = document.getElementById("cabang_pengembalian");
const wadahInformasiTerminal = document.getElementById("wadahInformasiTerminal");
const judulInformasiLokasi = document.getElementById("judulInformasiLokasi");
const terminalKeberangkatan = document.getElementById("terminal_keberangkatan");
const terminalTujuan = document.getElementById("terminal_tujuan");
const wadahPenjemputanSopir = document.getElementById("wadahPenjemputanSopir");
const wadahCabangLepasKunci = document.getElementById("wadahCabangLepasKunci");
const bagianMobil = document.getElementById("bagianMobil");
const inputTanggalMulai = document.getElementById("tanggal_mulai");
const inputTanggalKembali = document.getElementById("tanggal_kembali");
const selectJenisSewa = document.getElementById("jenis_sewa");
const params = new URLSearchParams(window.location.search);
const idJadwal = params.get("id") ? null : sessionStorage.getItem("id_jadwal");
const idKendaraan = params.get("id") || sessionStorage.getItem("id_kendaraan");
const kursiDipilih = JSON.parse(sessionStorage.getItem("kursi_dipilih") || "[]");
const nomorKursiDipilih = JSON.parse(sessionStorage.getItem("nomor_kursi_dipilih") || "[]");
let dataJadwal = null;
let dataKendaraan = null;
let adalahBus = false;
let captchaWidgetId = null;
let captchaProvider = "";

function normalisasiWa(nomor){
    return String(nomor || "").replace(/\D/g, "").replace(/^62/, "0");
}
async function siapkanCaptcha(){
    let konfigurasi;
    try{
        const response = await fetch(`${API_URL}/config/captcha`);
        if(!response.ok) throw new Error("Konfigurasi CAPTCHA tidak tersedia.");
        konfigurasi = await response.json();
    }catch(error){
        konfigurasi = {aktif: false};
    }
    if(!konfigurasi.aktif){
        wadahCaptcha.hidden = true;
        return;
    }
    captchaProvider = konfigurasi.provider;
    const script = document.createElement("script");
    script.src = captchaProvider === "recaptcha"
        ? "https://www.google.com/recaptcha/api.js?render=explicit"
        : "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = ()=>{
        if(captchaProvider === "recaptcha"){
            captchaWidgetId = window.grecaptcha.render(wadahCaptcha, {sitekey: konfigurasi.site_key});
        }else{
            captchaWidgetId = window.turnstile.render(wadahCaptcha, {sitekey: konfigurasi.site_key});
        }
    };
    document.head.appendChild(script);
}
function hitungHariSewa(tanggalMulai, tanggalKembali){
    const mulai = new Date(`${tanggalMulai}T00:00:00`);
    const kembali = new Date(`${tanggalKembali}T00:00:00`);
    const selisih = Math.ceil((kembali - mulai) / 86400000);
    return Math.max(1, selisih);
}
function ubahKonteksLokasi(){
    const denganSopir = selectJenisSewa.value === "dengan_sopir";
    const lepasKunci = selectJenisSewa.value === "lepas_kunci";
    wadahPenjemputanSopir.hidden = !denganSopir;
    wadahCabangLepasKunci.hidden = !lepasKunci;
    inputLokasiPenjemputanSopir.required = denganSopir;
    inputLokasiPengembalianSopir.required = denganSopir;
    selectCabangPengambilan.required = lepasKunci;
    selectCabangPengembalian.required = lepasKunci;
}
function perbaruiRingkasanMobil(){
    if(!dataKendaraan || !inputTanggalMulai.value || !inputTanggalKembali.value || !selectJenisSewa.value){
        ringkasanPerjalanan.innerHTML = `<div class="alert alert-info mb-0">Lengkapi tanggal dan jenis sewa untuk melihat rincian biaya.</div>`;
        return;
    }
    const mulai = new Date(`${inputTanggalMulai.value}T00:00:00`);
    const kembali = new Date(`${inputTanggalKembali.value}T00:00:00`);
    if(kembali < mulai){
        ringkasanPerjalanan.innerHTML = `<div class="alert alert-danger mb-0">Tanggal kembali tidak boleh sebelum tanggal mulai sewa.</div>`;
        return;
    }
    const jumlahHari = hitungHariSewa(inputTanggalMulai.value, inputTanggalKembali.value);
    const hargaHarian = Number(dataKendaraan.harga_per_hari || 0);
    const biayaSopir = selectJenisSewa.value === "dengan_sopir"
        ? Number(dataKendaraan.biaya_sopir_per_hari || 0) * jumlahHari
        : 0;
    const subtotal = hargaHarian * jumlahHari;
    const total = subtotal + biayaSopir;
    const jenisSewa = selectJenisSewa.value === "dengan_sopir" ? "Dengan Sopir" : "Lepas Kunci";
    ringkasanPerjalanan.innerHTML = `<p class="mb-1"><strong>Kendaraan:</strong> ${escapeHTML(dataKendaraan.nama_kendaraan)} (${escapeHTML(dataKendaraan.nama_kategori)})</p><p class="mb-1"><strong>Jenis Sewa:</strong> ${jenisSewa}</p><p class="mb-1"><strong>Tanggal Sewa:</strong> ${escapeHTML(inputTanggalMulai.value)} sampai ${escapeHTML(inputTanggalKembali.value)} (${jumlahHari} hari)</p><p class="mb-1"><strong>Harga Sewa:</strong> ${formatRupiah(subtotal)} (${formatRupiah(hargaHarian)} × ${jumlahHari} hari)</p>${biayaSopir > 0 ? `<p class="mb-1"><strong>Biaya Sopir:</strong> ${formatRupiah(biayaSopir)}</p>` : ""}<hr class="my-2"><h5 class="text-primary fw-bold mb-0">Total Pembayaran: ${formatRupiah(total)}</h5>`;
}
async function muatRingkasan(){
    try{
        if(idJadwal){
            const response = await fetch(`${API_URL}/jadwal/${encodeURIComponent(idJadwal)}`);
            if(!response.ok) throw new Error("Jadwal tidak ditemukan.");
            dataJadwal = await response.json();
            adalahBus = String(dataJadwal.nama_kategori || "").toLowerCase() === "bus";
            bagianMobil.hidden = true;
            judulInformasiLokasi.textContent = "Informasi Terminal";
            wadahInformasiTerminal.hidden = false;
            terminalKeberangkatan.textContent = dataJadwal.rute_asal || "-";
            terminalTujuan.textContent = dataJadwal.rute_tujuan || "-";
            wadahPenjemputanSopir.hidden = true;
            wadahCabangLepasKunci.hidden = true;
            inputTanggalMulai.required = false;
            inputTanggalKembali.required = false;
            selectJenisSewa.required = false;
            inputLokasiPenjemputanSopir.required = false;
            inputLokasiPengembalianSopir.required = false;
            selectCabangPengambilan.required = false;
            selectCabangPengembalian.required = false;
            btnKembali.href = adalahBus ? "kursi.html" : `jadwal.html?id=${encodeURIComponent(dataJadwal.id_kendaraan)}`;
            if(adalahBus && kursiDipilih.length === 0){
                ringkasanPerjalanan.innerHTML = `<div class="alert alert-warning mb-0">Belum ada kursi bus dipilih. <a href="kursi.html">Pilih kursi terlebih dahulu</a>.</div>`;
                btnSubmit.disabled = true;
                return;
            }
            const rute = dataJadwal.rute_asal && dataJadwal.rute_tujuan ? `${escapeHTML(dataJadwal.rute_asal)} → ${escapeHTML(dataJadwal.rute_tujuan)}` : "Sesuai permintaan";
            const jumlahUnit = adalahBus ? kursiDipilih.length : 1;
            const total = Number(dataJadwal.harga || 0) * jumlahUnit;
            const barisKursi = adalahBus ? `<p class="mb-1"><strong>Kursi:</strong> ${escapeHTML(nomorKursiDipilih.join(", "))} (${jumlahUnit} kursi)</p>` : "";
            ringkasanPerjalanan.innerHTML = `<p class="mb-1"><strong>Kendaraan:</strong> ${escapeHTML(dataJadwal.nama_kendaraan)} (${escapeHTML(dataJadwal.nama_kategori)})</p><p class="mb-1"><strong>Layanan:</strong> ${escapeHTML(dataJadwal.nama_layanan)}</p><p class="mb-1"><strong>Rute:</strong> ${rute}</p><p class="mb-1"><strong>Keberangkatan:</strong> ${escapeHTML(formatTanggal(dataJadwal.waktu_berangkat))}</p>${barisKursi}<hr class="my-2"><h5 class="text-primary fw-bold mb-0">Total Pembayaran: ${formatRupiah(total)}</h5>`;
            return;
        }
        if(!idKendaraan) throw new Error("Kendaraan belum dipilih. Silakan ulangi dari daftar kendaraan.");
        const response = await fetch(`${API_URL}/kendaraan/${encodeURIComponent(idKendaraan)}`);
        if(!response.ok) throw new Error("Kendaraan tidak ditemukan.");
        dataKendaraan = await response.json();
        adalahBus = String(dataKendaraan.nama_kategori || "").toLowerCase() === "bus";
        if(adalahBus) throw new Error("Pemesanan bus harus memilih jadwal terlebih dahulu.");
        bagianMobil.hidden = false;
        judulInformasiLokasi.textContent = "Informasi Lokasi";
        wadahInformasiTerminal.hidden = true;
        inputTanggalMulai.required = true;
        inputTanggalKembali.required = true;
        selectJenisSewa.required = true;
        inputTanggalMulai.min = formatTanggalInput(new Date());
        inputTanggalKembali.min = inputTanggalMulai.min;
        btnKembali.href = `detail.html?id=${encodeURIComponent(idKendaraan)}`;
        ubahKonteksLokasi();
        perbaruiRingkasanMobil();
    }catch(error){
        ringkasanPerjalanan.innerHTML = `<div class="alert alert-danger mb-0">${escapeHTML(error.message)}</div>`;
        btnSubmit.disabled = true;
    }
}
formPemesanan.addEventListener("submit", async(event)=>{
    event.preventDefault();
    if(!dataJadwal && !dataKendaraan) return;
    const nama = document.getElementById("nama_pelanggan").value.trim();
    const ktp = document.getElementById("nomor_ktp").value.trim();
    const wa = normalisasiWa(document.getElementById("nomor_whatsapp").value);
    const email = document.getElementById("email").value.trim() || null;
    let lokasi = dataJadwal?.rute_asal || "";
    let lokasiPengembalian = dataJadwal?.rute_tujuan || "";
    if(!adalahBus && selectJenisSewa.value === "dengan_sopir"){
        lokasi = inputLokasiPenjemputanSopir.value.trim();
        lokasiPengembalian = inputLokasiPengembalianSopir.value.trim();
    }else if(!adalahBus && selectJenisSewa.value === "lepas_kunci"){
        lokasi = selectCabangPengambilan.value;
        lokasiPengembalian = selectCabangPengembalian.value;
    }
    const tujuan = dataJadwal?.rute_tujuan || "Sesuai permintaan";
    if(!/^\d{16}$/.test(ktp)) return tampilkanPesan(pesan, "danger", "Nomor KTP harus terdiri dari 16 angka.");
    if(!/^08\d{8,13}$/.test(wa)) return tampilkanPesan(pesan, "danger", "Nomor WhatsApp tidak valid (contoh: 081234567890).");
    if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return tampilkanPesan(pesan, "danger", "Format email tidak valid.");
    let captchaToken = "";
    if(captchaProvider === "recaptcha" && window.grecaptcha && captchaWidgetId !== null){
        captchaToken = window.grecaptcha.getResponse(captchaWidgetId);
        if(!captchaToken) return tampilkanPesan(pesan, "danger", "Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.");
    }else if(captchaProvider === "turnstile" && window.turnstile && captchaWidgetId !== null){
        captchaToken = window.turnstile.getResponse(captchaWidgetId);
        if(!captchaToken) return tampilkanPesan(pesan, "danger", "Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.");
    }
    const payload = {
        nama_pelanggan: nama,
        nomor_ktp: ktp,
        nomor_whatsapp: wa,
        email: email,
        lokasi_penjemputan: lokasi,
        lokasi_pengembalian: lokasiPengembalian,
        tujuan: tujuan,
        captcha_token: captchaToken
    };
    if(adalahBus){
        payload.id_jadwal = Number(idJadwal);
        payload.kursi = kursiDipilih.map(Number);
    }else{
        payload.id_kendaraan = Number(idKendaraan);
        payload.tanggal_mulai = inputTanggalMulai.value;
        payload.tanggal_kembali = inputTanggalKembali.value;
        payload.jenis_sewa = selectJenisSewa.value;
        payload.kursi = [];
    }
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
        if(captchaProvider === "recaptcha" && window.grecaptcha && captchaWidgetId !== null){
            window.grecaptcha.reset(captchaWidgetId);
        }else if(captchaProvider === "turnstile" && window.turnstile && captchaWidgetId !== null){
            window.turnstile.reset(captchaWidgetId);
        }
        btnSubmit.disabled = false;
        btnSubmit.textContent = teksAsli;
    }
});
inputTanggalMulai.addEventListener("change", ()=>{
    inputTanggalKembali.min = inputTanggalMulai.value || formatTanggalInput(new Date());
    if(inputTanggalKembali.value && inputTanggalKembali.value < inputTanggalKembali.min){
        inputTanggalKembali.value = "";
    }
    perbaruiRingkasanMobil();
});
inputTanggalKembali.addEventListener("change", perbaruiRingkasanMobil);
selectJenisSewa.addEventListener("change", ()=>{
    ubahKonteksLokasi();
    perbaruiRingkasanMobil();
});
siapkanCaptcha();
muatRingkasan();