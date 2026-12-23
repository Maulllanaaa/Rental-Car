let kategoriAktif = "semua";

function aturTombolFilter(kategori){
    document.querySelectorAll(".filter-btn").forEach((tombol)=>{
        tombol.classList.toggle("active", tombol.dataset.kategori === kategori);
    });
}

function filterKendaraan(kategori){
    kategoriAktif = kategori || "semua";
    aturTombolFilter(kategoriAktif);
    ambilKendaraan(kategoriAktif);
}

async function ambilKendaraan(kategori = kategoriAktif){
    const daftarKendaraan = document.getElementById("daftarKendaraan");
    daftarKendaraan.innerHTML = `<div class="col-12 text-center"><div class="spinner-border text-primary"></div><p class="mt-2 text-muted">Memuat kendaraan...</p></div>`;
    try{
        const url = kategori && kategori !== "semua" ? `${API_URL}/kendaraan?kategori=${encodeURIComponent(kategori)}` : `${API_URL}/kendaraan`;
        const response = await fetch(url);
        if(!response.ok){
            throw new Error("Gagal mengambil data kendaraan");
        }
        const kendaraan = await response.json();
        if(kendaraan.length === 0){
            daftarKendaraan.innerHTML = `<div class="col-12 text-center"><div class="alert alert-light border">Belum ada kendaraan tersedia untuk kategori ini.</div></div>`;
            return;
        }
        daftarKendaraan.innerHTML = kendaraan.map((item)=>{
            const gambar = getGambarKendaraan(item.gambar);
            const hargaHari = Number(item.harga_per_hari || 0);
            const hargaJalan = Number(item.harga_per_perjalanan || 0);
            const tampilHarga = hargaHari > 0
                ? `${formatRupiah(hargaHari)} <small class="text-muted fw-normal">/ hari</small>`
                : hargaJalan > 0 ? `${formatRupiah(hargaJalan)} <small class="text-muted fw-normal">/ perjalanan</small>` : `<small class="text-muted fw-normal">Lihat harga pada jadwal</small>`;
            const badgeStatus = item.status === "tersedia"
                ? `<span class="badge bg-success">Tersedia</span>`
                : `<span class="badge bg-secondary">${escapeHTML(item.status || "Tidak tersedia")}</span>`;
            const badgeKategori = item.nama_kategori ? `<span class="badge bg-primary">${escapeHTML(item.nama_kategori)}</span>` : "";
            return `
                <div class="col-md-6 col-lg-4">
                    <div class="card vehicle-card shadow-sm h-100">
                        <img src="${gambar}" class="card-img-top" alt="${escapeHTML(item.nama_kendaraan)}" onerror="this.src='${DEFAULT_KENDARAAN}'">
                        <div class="card-body d-flex flex-column">
                            <div class="d-flex justify-content-between align-items-center mb-2">${badgeKategori}${badgeStatus}</div>
                            <h5 class="fw-bold mb-1">${escapeHTML(item.nama_kendaraan)}</h5>
                            <p class="text-muted mb-2">${escapeHTML(item.merek || "Merek tidak tersedia")}</p>
                            <p class="mb-2"><i class="bi bi-people-fill text-primary"></i> Kapasitas: ${Number(item.kapasitas)} orang</p>
                            <p class="vehicle-price mb-3">${tampilHarga}</p>
                            <a href="detail.html?id=${encodeURIComponent(item.id_kendaraan)}" class="btn btn-primary w-100 mt-auto">Lihat Detail</a>
                        </div>
                    </div>
                </div>`;
        }).join("");
    }catch(error){
        console.error(error);
        daftarKendaraan.innerHTML = `<div class="col-12 text-center"><div class="alert alert-danger">Gagal memuat kendaraan. Pastikan backend berjalan dan API dapat diakses.</div></div>`;
    }
}

document.addEventListener("DOMContentLoaded", ()=> ambilKendaraan("semua"));
