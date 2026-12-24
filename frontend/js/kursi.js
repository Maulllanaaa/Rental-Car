const daftarKursi = document.getElementById("daftarKursi");
const infoJadwal = document.getElementById("infoJadwal");
const daftarNomorKursi = document.getElementById("daftarNomorKursi");
const jumlahKursi = document.getElementById("jumlahKursi");
const estimasiTotal = document.getElementById("estimasiTotal");
const btnLanjut = document.getElementById("btnLanjut");
const pesan = document.getElementById("pesan");
const idJadwal = sessionStorage.getItem("id_jadwal");
let hargaSatuan = Number(sessionStorage.getItem("harga_satuan") || 0);
let kursiDipilih = [];
let adalahBus = true;

async function tampilkanKursi(){
    try{
        if(!idJadwal) throw new Error("Jadwal belum dipilih. Silakan kembali memilih jadwal.");
        const response = await fetch(`${API_URL}/jadwal/${encodeURIComponent(idJadwal)}/kursi`);
        if(!response.ok) throw new Error("Gagal mengambil ketersediaan kursi.");
        const data = await response.json();
        const jadwal = data.jadwal;
        const kursiKendaraan = data.kursi || [];
        hargaSatuan = Number(jadwal.harga || hargaSatuan);
        sessionStorage.setItem("harga_satuan", hargaSatuan);
        sessionStorage.setItem("id_kendaraan", jadwal.id_kendaraan);
        const rute = jadwal.rute_asal && jadwal.rute_tujuan ? ` &middot; ${escapeHTML(jadwal.rute_asal)} → ${escapeHTML(jadwal.rute_tujuan)}` : "";
        infoJadwal.innerHTML = `<strong>${escapeHTML(jadwal.nama_kendaraan)}</strong>${rute} &middot; ${escapeHTML(formatTanggal(jadwal.waktu_berangkat))} &middot; ${formatRupiah(hargaSatuan)} / kursi`;
        adalahBus = String(jadwal.nama_kategori || "").toLowerCase() === "bus";
        if(!adalahBus){
            daftarKursi.innerHTML = `<p class="text-center text-muted mb-0" style="grid-column: 1 / -1;">Kendaraan ini tidak menggunakan pemilihan kursi.</p>`;
            estimasiTotal.textContent = formatRupiah(hargaSatuan);
            btnLanjut.disabled = false;
            return;
        }
        if(kursiKendaraan.length === 0){
            daftarKursi.innerHTML = `<p class="text-center text-muted mb-0" style="grid-column: 1 / -1;">Belum ada data kursi untuk kendaraan ini.</p>`;
            return;
        }
        kursiKendaraan.sort((a, b)=> String(a.nomor_kursi).localeCompare(String(b.nomor_kursi), undefined, {numeric: true}));
        daftarKursi.innerHTML = "";
        kursiKendaraan.forEach((item, index)=>{
            if(index % 4 === 2){
                const lorong = document.createElement("div");
                lorong.className = "lorong";
                daftarKursi.appendChild(lorong);
            }
            const tombol = document.createElement("button");
            tombol.type = "button";
            tombol.textContent = item.nomor_kursi;
            tombol.className = "kursi";
            if(item.terisi){
                tombol.classList.add("terisi");
                tombol.disabled = true;
                tombol.title = "Kursi sudah terisi";
            }else{
                tombol.addEventListener("click", ()=> pilihKursi(item, tombol));
            }
            daftarKursi.appendChild(tombol);
        });
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
        infoJadwal.className = "alert alert-danger mb-3";
        infoJadwal.textContent = error.message;
        daftarKursi.innerHTML = `<a href="index.html" class="btn btn-outline-primary" style="grid-column: 1 / -1;">Kembali ke Beranda</a>`;
    }
}
function pilihKursi(item, tombol){
    const id = String(item.id_kursi);
    if(kursiDipilih.some((kursi)=> String(kursi.id_kursi) === id)){
        kursiDipilih = kursiDipilih.filter((kursi)=> String(kursi.id_kursi) !== id);
        tombol.classList.remove("dipilih");
    }else{
        kursiDipilih.push(item);
        tombol.classList.add("dipilih");
    }
    jumlahKursi.textContent = kursiDipilih.length;
    daftarNomorKursi.textContent = kursiDipilih.length > 0 ? kursiDipilih.map((k)=> k.nomor_kursi).join(", ") : "-";
    estimasiTotal.textContent = formatRupiah(kursiDipilih.length * hargaSatuan);
    btnLanjut.disabled = kursiDipilih.length === 0;
}
btnLanjut.addEventListener("click", ()=>{
    if(!adalahBus){
        sessionStorage.removeItem("kursi_dipilih");
        sessionStorage.removeItem("nomor_kursi_dipilih");
        window.location.href = "booking.html";
        return;
    }
    if(kursiDipilih.length === 0) return;
    sessionStorage.setItem("kursi_dipilih", JSON.stringify(kursiDipilih.map((item)=> item.id_kursi)));
    sessionStorage.setItem("nomor_kursi_dipilih", JSON.stringify(kursiDipilih.map((item)=> item.nomor_kursi)));
    window.location.href = "booking.html";
});
tampilkanKursi();
