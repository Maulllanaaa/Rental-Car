const detailKendaraan = document.getElementById("detailKendaraan");
const params = new URLSearchParams(window.location.search);
const id = params.get("id");

async function tampilkanDetail(){
    try{
        if(!id){
            detailKendaraan.innerHTML = `<div class="alert alert-danger">ID kendaraan tidak ditemukan.</div>`;
            return;
        }
        const [responseKendaraan, responseFasilitas] = await Promise.all([
            fetch(`${API_URL}/kendaraan/${encodeURIComponent(id)}`),
            fetch(`${API_URL}/kendaraan/${encodeURIComponent(id)}/fasilitas`)
        ]);
        if(!responseKendaraan.ok){
            throw new Error("Kendaraan tidak ditemukan");
        }
        const kendaraan = await responseKendaraan.json();
        const fasilitas = responseFasilitas.ok ? await responseFasilitas.json() : [];
        const gambar = getGambarKendaraan(kendaraan.gambar);
        const hargaHari = Number(kendaraan.harga_per_hari || 0);
        const hargaJalan = Number(kendaraan.harga_per_perjalanan || 0);
        const harga = hargaHari > 0
            ? `${formatRupiah(hargaHari)} / hari`
            : hargaJalan > 0 ? `${formatRupiah(hargaJalan)} / perjalanan` : "Lihat harga pada jadwal";
        const badgeStatus = kendaraan.status === "tersedia"
            ? `<span class="badge bg-success">Tersedia</span>`
            : `<span class="badge bg-secondary">${escapeHTML(kendaraan.status || "Tidak tersedia")}</span>`;
        const htmlFasilitas = fasilitas.length > 0
            ? fasilitas.map((item)=>`<span class="badge badge-fasilitas px-3 py-2"><i class="bi bi-check-circle-fill me-1"></i>${escapeHTML(item.nama_fasilitas)}</span>`).join("")
            : `<span class="text-muted">Belum ada data fasilitas.</span>`;
        const adalahMobil = String(kendaraan.nama_kategori || "").toLowerCase() === "mobil";
        if(adalahMobil){
            sessionStorage.setItem("id_kendaraan", kendaraan.id_kendaraan);
            sessionStorage.removeItem("id_jadwal");
        }
        const tautanPesan = adalahMobil
            ? `booking.html?id=${encodeURIComponent(kendaraan.id_kendaraan)}`
            : `jadwal.html?id=${encodeURIComponent(kendaraan.id_kendaraan)}`;
        const teksPesan = adalahMobil ? "Pesan Mobil" : "Lihat Jadwal &amp; Pesan";
        const tombolPesan = kendaraan.status === "tersedia"
            ? `<a href="${tautanPesan}" class="btn btn-primary btn-lg w-100 mt-4"><i class="bi bi-calendar-check me-1"></i>${teksPesan}</a>`
            : `<button type="button" class="btn btn-secondary btn-lg w-100 mt-4" disabled>Kendaraan Sedang Tidak Tersedia</button>`;
        detailKendaraan.innerHTML = `
            <div class="row g-4 align-items-start">
                <div class="col-md-6">
                    <img src="${gambar}" alt="${escapeHTML(kendaraan.nama_kendaraan)}" class="img-fluid rounded-4 shadow-sm w-100" style="max-height: 420px; object-fit: cover;" onerror="this.src='${DEFAULT_KENDARAAN}'">
                </div>
                <div class="col-md-6">
                    <div class="mb-2">${badgeStatus}</div>
                    <h2 class="fw-bold mb-1">${escapeHTML(kendaraan.nama_kendaraan)}</h2>
                    <p class="text-muted mb-2">${escapeHTML(kendaraan.merek || "Merek tidak tersedia")}</p>
                    <h4 class="text-primary fw-bold">${harga}</h4>
                    <hr>
                    <p class="mb-2"><i class="bi bi-people-fill text-primary me-1"></i><strong>Kapasitas:</strong> ${Number(kendaraan.kapasitas)} orang</p>
                    <p class="mb-2"><i class="bi bi-card-text text-primary me-1"></i><strong>Nomor Polisi:</strong> ${escapeHTML(kendaraan.nomor_polisi)}</p>
                    <div class="mt-3"><strong>Deskripsi:</strong><p class="text-muted mt-1 mb-0">${escapeHTML(kendaraan.deskripsi || "Belum ada deskripsi")}</p></div>
                    <div class="mt-3"><strong class="d-block mb-2">Fasilitas:</strong><div class="d-flex flex-wrap gap-2">${htmlFasilitas}</div></div>
                    ${tombolPesan}
                </div>
            </div>`;
    }catch(error){
        detailKendaraan.innerHTML = `<div class="alert alert-danger">${escapeHTML(error.message)}</div><a href="index.html" class="btn btn-outline-primary">Kembali ke Beranda</a>`;
    }
}

tampilkanDetail();
