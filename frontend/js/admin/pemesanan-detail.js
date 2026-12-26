const pesan = document.getElementById("pesan");
const kontenDetail = document.getElementById("kontenDetail");
const params = new URLSearchParams(window.location.search);
const idPemesanan = params.get("id");
let daftarTemplate = [];
let daftarUrlBukti = [];

function bersihkanUrlBukti(){
    daftarUrlBukti.forEach((url)=> URL.revokeObjectURL(url));
    daftarUrlBukti = [];
}
window.addEventListener("beforeunload", bersihkanUrlBukti);

function badgeStatus(status, jenis){
    const mapPemesanan = {menunggu: "warning", dikonfirmasi: "primary", selesai: "success", ditolak: "danger", dibatalkan: "secondary"};
    const mapBayar = {lunas: "success", menunggu_verifikasi: "info", terverifikasi: "success", menunggu: "warning", ditolak: "danger", belum_bayar: "warning"};
    const warna = (jenis === "pemesanan" ? mapPemesanan[status] : mapBayar[status]) || "secondary";
    return `<span class="badge text-bg-${warna}">${escapeHTML(String(status || "-").replace(/_/g, " "))}</span>`;
}
async function muatTemplate(){
    try{
        const response = await AdminAuth.apiFetch("/whatsapp/template");
        if(response.ok){
            daftarTemplate = await response.json();
        }
    }catch(error){
        console.error(error);
    }
}
function renderDetail(data){
    const kursi = data.kursi?.length > 0 ? data.kursi.map((k)=> k.nomor_kursi).join(", ") : "-";
    const rute = data.rute_asal && data.rute_tujuan ? `${escapeHTML(data.rute_asal)} → ${escapeHTML(data.rute_tujuan)}` : "Sesuai permintaan";
    const adalahMobil = String(data.nama_kategori || "").toLowerCase() === "mobil";
    const jadwal = adalahMobil
        ? `<div>Tanggal sewa: ${formatTanggalSewa(data.tanggal_mulai)} - ${formatTanggalSewa(data.tanggal_kembali)}</div><div>Jenis sewa: ${data.jenis_sewa === "dengan_sopir" ? "Dengan Sopir" : "Lepas Kunci"}</div>`
        : `<div>Rute: ${rute}</div><div>Berangkat: ${formatTanggal(data.waktu_berangkat)}</div>`;
    const riwayatBayar = data.riwayat_pembayaran?.length > 0
        ? data.riwayat_pembayaran.map((pb)=>{
            const foto = pb.bukti_pembayaran
                ? `<img id="buktiImg_${pb.id_pembayaran}" alt="Bukti pembayaran #${pb.id_pembayaran}" class="img-thumbnail d-none" style="max-height: 110px;"><span id="buktiStatus_${pb.id_pembayaran}" class="small text-muted">Memuat...</span>`
                : `<span class="text-muted">Tidak ada bukti</span>`;
            return `<tr>
                <td>#${pb.id_pembayaran}</td>
                <td>${escapeHTML(pb.metode_pembayaran)}</td>
                <td>${formatRupiah(pb.jumlah_bayar)}</td>
                <td>${foto}</td>
                <td>${badgeStatus(pb.status_pembayaran, "bayar")}</td>
                <td>${escapeHTML(pb.nama_admin || "-")}</td>
                <td class="text-nowrap">
                    <button type="button" class="btn btn-success btn-sm" onclick="verifikasiBayar(${pb.id_pembayaran}, 'terverifikasi')">Verifikasi</button>
                    <button type="button" class="btn btn-danger btn-sm" onclick="verifikasiBayar(${pb.id_pembayaran}, 'ditolak')">Tolak</button>
                </td>
            </tr>`;
        }).join("")
        : `<tr><td colspan="7" class="text-center text-muted py-3">Belum ada pembayaran dikirim.</td></tr>`;
    const opsiTemplate = `<option value="">Pesan default konfirmasi</option>` + daftarTemplate.map((t)=> `<option value="${t.id_template}">${escapeHTML(t.nama_template)}</option>`).join("");
    kontenDetail.className = "";
    kontenDetail.innerHTML = `
        <div class="row g-4">
            <div class="col-lg-7">
                <div class="card admin-table-card mb-4">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
                            <div><small class="text-muted d-block">Kode Booking</small><h3 class="fw-bold text-primary mb-0">${escapeHTML(data.kode_pemesanan)}</h3></div>
                            <div class="text-end">
                                <div class="mb-1">Pesanan: ${badgeStatus(data.status_pemesanan, "pemesanan")}</div>
                                <div>Pembayaran: ${badgeStatus(data.status_pembayaran, "bayar")}</div>
                            </div>
                        </div>
                        <hr>
                        <div class="row g-3">
                            <div class="col-md-6"><small class="text-muted d-block">Pelanggan</small><strong>${escapeHTML(data.nama_pelanggan)}</strong><div>KTP: ${escapeHTML(data.nomor_ktp)}</div><div>WA: ${escapeHTML(data.nomor_whatsapp)}</div><div>Email: ${escapeHTML(data.email || "-")}</div></div>
                            <div class="col-md-6"><small class="text-muted d-block">Kendaraan &amp; ${adalahMobil ? "Sewa" : "Jadwal"}</small><strong>${escapeHTML(data.nama_kendaraan)} (${escapeHTML(data.nomor_polisi)})</strong><div>${escapeHTML(data.nama_kategori)} / ${escapeHTML(data.nama_layanan)}</div>${jadwal}</div>
                            <div class="col-md-6"><small class="text-muted d-block">Jemput, Pengembalian &amp; Tujuan</small>${escapeHTML(data.lokasi_penjemputan)} → ${escapeHTML(data.lokasi_pengembalian)} → ${escapeHTML(data.tujuan)}</div>
                            <div class="col-md-6"><small class="text-muted d-block">${adalahMobil ? "Jenis Sewa" : "Kursi"} &amp; Total</small>${adalahMobil ? "Jenis Sewa" : "Kursi"}: <strong>${adalahMobil ? (data.jenis_sewa === "dengan_sopir" ? "Dengan Sopir" : "Lepas Kunci") : escapeHTML(kursi)}</strong><br>Total: <strong class="text-primary">${formatRupiah(data.total_harga)}</strong></div>
                        </div>
                    </div>
                </div>
                <div class="card admin-table-card">
                    <div class="card-header py-3"><h2 class="h6 fw-bold mb-0">Riwayat &amp; Verifikasi Pembayaran</h2></div>
                    <div class="table-responsive">
                        <table class="table align-middle">
                            <thead><tr><th>ID</th><th>Metode</th><th>Jumlah</th><th>Bukti</th><th>Status</th><th>Admin</th><th>Aksi</th></tr></thead>
                            <tbody>${riwayatBayar}</tbody>
                        </table>
                    </div>
                </div>
            </div>
            <div class="col-lg-5">
                <div class="card admin-table-card mb-4">
                    <div class="card-header py-3"><h2 class="h6 fw-bold mb-0">Ubah Status Pemesanan</h2></div>
                    <div class="card-body">
                        <div class="input-group">
                            <select id="selectStatusPemesanan" class="form-select">
                                ${["menunggu", "dikonfirmasi", "selesai", "ditolak", "dibatalkan"].map((s)=> `<option value="${s}" ${data.status_pemesanan === s ? "selected" : ""}>${s}</option>`).join("")}
                            </select>
                            <button type="button" class="btn btn-primary" id="btnSimpanStatus">Simpan Status</button>
                        </div>
                    </div>
                </div>
                <div class="card admin-table-card">
                    <div class="card-header py-3"><h2 class="h6 fw-bold mb-0"><i class="bi bi-whatsapp text-success me-1"></i>Kirim Konfirmasi WhatsApp</h2></div>
                    <div class="card-body">
                        <div class="mb-3"><label class="form-label">Pilih Template</label><select id="pilihTemplateWa" class="form-select">${opsiTemplate}</select></div>
                        <div class="mb-3"><label class="form-label">Pesan Tambahan / Custom (Opsional)</label><textarea id="pesanCustomWa" class="form-control" rows="3" placeholder="Kosongkan untuk memakai template terpilih"></textarea></div>
                        <button type="button" class="btn btn-outline-success w-100 mb-3" id="btnBuatWa">Siapkan Pesan WhatsApp</button>
                        <div id="hasilWa" hidden>
                            <textarea id="previewPesanWa" class="form-control mb-2" rows="4" readonly></textarea>
                            <a id="linkBukaWa" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-success w-100"><i class="bi bi-whatsapp me-1"></i>Buka WhatsApp</a>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
    bersihkanUrlBukti();
    (data.riwayat_pembayaran || []).forEach(async(pb)=>{
        if(!pb.bukti_pembayaran) return;
        const imgEl = document.getElementById(`buktiImg_${pb.id_pembayaran}`);
        const statusEl = document.getElementById(`buktiStatus_${pb.id_pembayaran}`);
        try{
            const res = await AdminAuth.apiFetch(`/pembayaran/${pb.id_pembayaran}/bukti`);
            if(!res.ok) throw new Error("Bukti tidak tersedia");
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            daftarUrlBukti.push(url);
            if(imgEl){
                imgEl.src = url;
                imgEl.classList.remove("d-none");
            }
            if(statusEl) statusEl.remove();
        }catch(error){
            if(statusEl) statusEl.textContent = "Gagal memuat";
        }
    });
    document.getElementById("btnSimpanStatus").addEventListener("click", async()=>{
        const status_pemesanan = document.getElementById("selectStatusPemesanan").value;
        try{
            const res = await AdminAuth.apiFetch(`/pemesanan/${idPemesanan}/status`, {
                method: "PATCH",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({status_pemesanan})
            });
            const hasil = await res.json();
            if(!res.ok) throw new Error(hasil.pesan || "Gagal mengubah status");
            tampilkanPesan(pesan, "success", hasil.pesan);
            await muatDetail();
        }catch(error){
            tampilkanPesan(pesan, "danger", error.message);
        }
    });
    document.getElementById("btnBuatWa").addEventListener("click", async()=>{
        const id_template = document.getElementById("pilihTemplateWa").value || null;
        const pesan_custom = document.getElementById("pesanCustomWa").value.trim() || null;
        try{
            const res = await AdminAuth.apiFetch("/whatsapp/link", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({id_pemesanan: Number(idPemesanan), id_template, pesan_custom})
            });
            const hasil = await res.json();
            if(!res.ok) throw new Error(hasil.pesan || "Gagal membuat link WhatsApp");
            document.getElementById("previewPesanWa").value = hasil.data.isi_pesan;
            document.getElementById("linkBukaWa").href = hasil.data.url_wa;
            document.getElementById("hasilWa").hidden = false;
        }catch(error){
            tampilkanPesan(pesan, "danger", error.message);
        }
    });
}
window.verifikasiBayar = async(idBayar, status_pembayaran)=>{
    try{
        const res = await AdminAuth.apiFetch(`/pembayaran/${idBayar}`, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({status_pembayaran})
        });
        const hasil = await res.json();
        if(!res.ok) throw new Error(hasil.pesan || "Gagal verifikasi pembayaran");
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatDetail();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
};
async function muatDetail(){
    if(!idPemesanan){
        kontenDetail.innerHTML = `<div class="alert alert-danger">ID pemesanan tidak ditemukan.</div>`;
        return;
    }
    try{
        const response = await AdminAuth.apiFetch(`/pemesanan/${encodeURIComponent(idPemesanan)}/detail`);
        const data = await response.json();
        if(!response.ok) throw new Error(data.pesan || "Pemesanan tidak ditemukan");
        renderDetail(data);
    }catch(error){
        kontenDetail.innerHTML = `<div class="alert alert-danger">${escapeHTML(error.message)}</div>`;
    }
}
(async()=>{
    await muatTemplate();
    await muatDetail();
})();