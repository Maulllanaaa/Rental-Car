const daftarJadwal = document.getElementById("daftarJadwal");
const informasiKendaraan = document.getElementById("informasiKendaraan");
const filterTanggal = document.getElementById("filterTanggal");
const filterRute = document.getElementById("filterRute");
const btnResetFilter = document.getElementById("btnResetFilter");
const btnKembali = document.getElementById("btnKembali");
const params = new URLSearchParams(window.location.search);
const idKendaraan = params.get("id") || sessionStorage.getItem("id_kendaraan");
let kategoriKendaraan = "";
filterTanggal.min = formatTanggalInput(new Date());

async function muatRute(){
    try{
        const response = await fetch(`${API_URL}/rute`);
        if(!response.ok) return;
        const daftarRute = await response.json();
        daftarRute.forEach((item)=>{
            const option = document.createElement("option");
            option.value = item.id_rute;
            option.textContent = `${item.asal} → ${item.tujuan}`;
            filterRute.appendChild(option);
        });
    }catch(error){
        console.error(error);
    }
}
async function muatKendaraan(){
    if(!idKendaraan) throw new Error("ID kendaraan tidak ditemukan. Silakan pilih kendaraan terlebih dahulu.");
    sessionStorage.setItem("id_kendaraan", idKendaraan);
    btnKembali.href = `detail.html?id=${encodeURIComponent(idKendaraan)}`;
    const response = await fetch(`${API_URL}/kendaraan/${encodeURIComponent(idKendaraan)}`);
    if(!response.ok) throw new Error("Kendaraan tidak ditemukan.");
    const kendaraan = await response.json();
    const responseKategori = await fetch(`${API_URL}/kategori/${encodeURIComponent(kendaraan.id_kategori)}`);
    const kategori = responseKategori.ok ? await responseKategori.json() : {nama_kategori: ""};
    kategoriKendaraan = String(kategori.nama_kategori || "").toLowerCase();
    informasiKendaraan.innerHTML = `<strong>${escapeHTML(kendaraan.nama_kendaraan)}</strong> (${escapeHTML(kategori.nama_kategori || "-")}) &middot; Kapasitas ${Number(kendaraan.kapasitas)} orang`;
}
async function muatJadwal(){
    daftarJadwal.innerHTML = `<div class="col-12 text-center py-4"><div class="spinner-border text-primary"></div><p class="text-muted mt-2">Memuat jadwal...</p></div>`;
    try{
        const query = new URLSearchParams({id_kendaraan: idKendaraan, status: "tersedia"});
        if(filterTanggal.value) query.set("tanggal", filterTanggal.value);
        if(filterRute.value) query.set("id_rute", filterRute.value);
        const response = await fetch(`${API_URL}/jadwal?${query.toString()}`);
        if(!response.ok) throw new Error("Gagal mengambil data jadwal.");
        const jadwalTersedia = await response.json();
        if(jadwalTersedia.length === 0){
            daftarJadwal.innerHTML = `<div class="col-12"><div class="alert alert-warning">Belum ada jadwal tersedia untuk filter yang dipilih.</div></div>`;
            return;
        }
        daftarJadwal.innerHTML = jadwalTersedia.map((item)=>{
            const adalahBus = kategoriKendaraan === "bus";
            const sisaKursi = Number(item.total_kursi || 0) - Number(item.kursi_terisi || 0);
            const penuh = adalahBus ? (Number(item.total_kursi || 0) > 0 && sisaKursi <= 0) : Boolean(item.sudah_dipesan);
            const teksRute = item.rute_asal && item.rute_tujuan ? `${escapeHTML(item.rute_asal)} → ${escapeHTML(item.rute_tujuan)}` : "Sesuai permintaan";
            const infoKetersediaan = adalahBus
                ? `<span class="badge ${penuh ? "bg-danger" : "bg-success"}">${penuh ? "Kursi Penuh" : `Sisa ${sisaKursi} kursi`}</span>`
                : `<span class="badge ${penuh ? "bg-danger" : "bg-success"}">${penuh ? "Sudah Dipesan" : "Tersedia"}</span>`;
            const tombol = penuh
                ? `<button type="button" class="btn btn-secondary w-100 mt-auto" disabled>${adalahBus ? "Kursi Penuh" : "Sudah Dipesan"}</button>`
                : `<button type="button" class="btn btn-primary w-100 mt-auto" onclick="pilihJadwal(${Number(item.id_jadwal)}, ${Number(item.harga || 0)})">Pilih Jadwal</button>`;
            return `<div class="col-md-6"><div class="card border-0 shadow-sm h-100"><div class="card-body d-flex flex-column">
                <div class="d-flex justify-content-between align-items-center mb-2"><span class="badge bg-primary">${escapeHTML(item.nama_layanan || "Layanan")}</span>${infoKetersediaan}</div>
                <h5 class="fw-bold mb-2">${teksRute}</h5>
                <p class="mb-1"><i class="bi bi-calendar-event text-primary me-1"></i><strong>Berangkat:</strong> ${escapeHTML(formatTanggal(item.waktu_berangkat))}</p>
                <p class="mb-3"><i class="bi bi-clock text-primary me-1"></i><strong>Kembali:</strong> ${item.waktu_kembali ? escapeHTML(formatTanggal(item.waktu_kembali)) : "-"}</p>
                <h5 class="text-primary fw-bold mb-3">${formatRupiah(item.harga)}${adalahBus ? ` <small class="text-muted fw-normal">/ kursi</small>` : ""}</h5>
                ${tombol}
            </div></div></div>`;
        }).join("");
    }catch(error){
        daftarJadwal.innerHTML = `<div class="col-12"><div class="alert alert-danger">${escapeHTML(error.message)}</div></div>`;
    }
}
function pilihJadwal(idJadwal, harga){
    sessionStorage.setItem("id_kendaraan", idKendaraan);
    sessionStorage.setItem("id_jadwal", idJadwal);
    sessionStorage.setItem("harga_satuan", harga);
    sessionStorage.removeItem("kursi_dipilih");
    sessionStorage.removeItem("nomor_kursi_dipilih");
    window.location.href = kategoriKendaraan === "bus" ? "kursi.html" : "booking.html";
}
async function init(){
    try{
        await muatKendaraan();
        if(kategoriKendaraan === "mobil"){
            window.location.href = `booking.html?id=${encodeURIComponent(idKendaraan)}`;
            return;
        }
        await Promise.all([muatRute(), muatJadwal()]);
    }catch(error){
        informasiKendaraan.className = "alert alert-danger mb-0";
        informasiKendaraan.textContent = error.message;
        daftarJadwal.innerHTML = `<div class="col-12"><a href="index.html#kendaraan" class="btn btn-outline-primary">Kembali ke Daftar Kendaraan</a></div>`;
    }
}
filterTanggal.addEventListener("change", muatJadwal);
filterRute.addEventListener("change", muatJadwal);
btnResetFilter.addEventListener("click", ()=>{
    filterTanggal.value = "";
    filterRute.value = "";
    muatJadwal();
});
init();
