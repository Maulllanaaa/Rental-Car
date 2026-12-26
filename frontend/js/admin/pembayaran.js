const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const filterStatus = document.getElementById("filterStatus");
const modalBuktiEl = document.getElementById("modalBukti");
const modalBukti = new bootstrap.Modal(modalBuktiEl);
const imgBuktiModal = document.getElementById("imgBuktiModal");
let daftarData = [];
let urlBuktiAktif = null;

function bersihkanUrlBukti(){
    if(urlBuktiAktif){
        URL.revokeObjectURL(urlBuktiAktif);
        urlBuktiAktif = null;
    }
    imgBuktiModal.removeAttribute("src");
}
modalBuktiEl.addEventListener("hidden.bs.modal", bersihkanUrlBukti);

function badgeStatus(status){
    const warna = {menunggu: "warning", terverifikasi: "success", ditolak: "danger"}[status] || "secondary";
    return `<span class="badge text-bg-${warna}">${escapeHTML(status)}</span>`;
}
function renderTabel(){
    const st = filterStatus.value;
    const hasil = daftarData.filter((item)=> !st || item.status_pembayaran === st);
    if(hasil.length === 0){
        tabelData.innerHTML = `<tr><td colspan="9" class="text-center text-muted py-4">Belum ada data pembayaran.</td></tr>`;
        return;
    }
    tabelData.innerHTML = hasil.map((item)=>{
        const btnBukti = item.bukti_pembayaran
            ? `<button type="button" class="btn btn-outline-info btn-sm" onclick="lihatBukti(${item.id_pembayaran})">Lihat</button>`
            : "-";
        return `<tr>
            <td>#${item.id_pembayaran}</td>
            <td><a href="pemesanan-detail.html?id=${item.id_pemesanan}" class="fw-semibold">${escapeHTML(item.kode_pemesanan)}</a></td>
            <td>${escapeHTML(item.nama_pelanggan)}<br><small class="text-muted">${escapeHTML(item.nomor_whatsapp)}</small></td>
            <td>${escapeHTML(item.metode_pembayaran)}</td>
            <td>${formatRupiah(item.jumlah_bayar)}</td>
            <td>${btnBukti}</td>
            <td>${badgeStatus(item.status_pembayaran)}</td>
            <td>${escapeHTML(item.nama_admin || "-")}</td>
            <td class="text-nowrap">
                <button type="button" class="btn btn-success btn-sm" onclick="ubahStatus(${item.id_pembayaran}, 'terverifikasi')">Verifikasi</button>
                <button type="button" class="btn btn-danger btn-sm" onclick="ubahStatus(${item.id_pembayaran}, 'ditolak')">Tolak</button>
            </td>
        </tr>`;
    }).join("");
}
window.lihatBukti = async(id)=>{
    bersihkanUrlBukti();
    try{
        const response = await AdminAuth.apiFetch(`/pembayaran/${id}/bukti`);
        if(!response.ok){
            const err = await response.json().catch(()=> ({}));
            throw new Error(err.pesan || "Gagal memuat bukti pembayaran");
        }
        const blob = await response.blob();
        urlBuktiAktif = URL.createObjectURL(blob);
        imgBuktiModal.src = urlBuktiAktif;
        modalBukti.show();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
};
window.ubahStatus = async(id, status_pembayaran)=>{
    try{
        const response = await AdminAuth.apiFetch(`/pembayaran/${id}`, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({status_pembayaran})
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal memperbarui pembayaran");
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
};
async function muatData(){
    try{
        const response = await AdminAuth.apiFetch("/pembayaran");
        daftarData = await response.json();
        renderTabel();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
filterStatus.addEventListener("change", renderTabel);
window.addEventListener("beforeunload", bersihkanUrlBukti);
muatData();