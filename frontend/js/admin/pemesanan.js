const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const cariData = document.getElementById("cariData");
const filterStatusPemesanan = document.getElementById("filterStatusPemesanan");
const filterStatusPembayaran = document.getElementById("filterStatusPembayaran");
let daftarData = [];

function badgeStatus(status, jenis){
    const mapPemesanan = {menunggu: "warning", dikonfirmasi: "primary", selesai: "success", ditolak: "danger", dibatalkan: "secondary"};
    const mapBayar = {lunas: "success", menunggu_verifikasi: "info", ditolak: "danger", belum_bayar: "warning"};
    const warna = (jenis === "pemesanan" ? mapPemesanan[status] : mapBayar[status]) || "secondary";
    return `<span class="badge text-bg-${warna}">${escapeHTML(String(status || "-").replace(/_/g, " "))}</span>`;
}
function renderTabel(){
    const q = cariData.value.trim().toLowerCase();
    const stPesan = filterStatusPemesanan.value;
    const stBayar = filterStatusPembayaran.value;
    const hasil = daftarData.filter((item)=>{
        const cocokCari = !q || String(item.kode_pemesanan || "").toLowerCase().includes(q) || String(item.nama_pelanggan || "").toLowerCase().includes(q);
        const cocokPesan = !stPesan || item.status_pemesanan === stPesan;
        const cocokBayar = !stBayar || item.status_pembayaran === stBayar;
        return cocokCari && cocokPesan && cocokBayar;
    });
    if(hasil.length === 0){
        tabelData.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">Tidak ada data pemesanan.</td></tr>`;
        return;
    }
    tabelData.innerHTML = hasil.map((item)=>`<tr>
        <td class="fw-semibold">${escapeHTML(item.kode_pemesanan)}</td>
        <td>${escapeHTML(item.nama_pelanggan)}<br><small class="text-muted">${escapeHTML(item.nomor_whatsapp)}</small></td>
        <td>${escapeHTML(item.nama_kendaraan)}</td>
        <td>${formatTanggal(item.waktu_berangkat)}</td>
        <td>${formatRupiah(item.total_harga)}</td>
        <td>${badgeStatus(item.status_pemesanan, "pemesanan")}</td>
        <td>${badgeStatus(item.status_pembayaran, "pembayaran")}</td>
        <td><a href="pemesanan-detail.html?id=${encodeURIComponent(item.id_pemesanan)}" class="btn btn-primary btn-sm">Detail</a></td>
    </tr>`).join("");
}
async function muatData(){
    try{
        const response = await AdminAuth.apiFetch("/pemesanan");
        daftarData = await response.json();
        renderTabel();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
cariData.addEventListener("input", renderTabel);
filterStatusPemesanan.addEventListener("change", renderTabel);
filterStatusPembayaran.addEventListener("change", renderTabel);
muatData();