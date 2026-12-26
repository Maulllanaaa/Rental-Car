const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const formFilter = document.getElementById("formFilter");

async function muatLaporan(){
    try{
        const query = new URLSearchParams();
        const mulai = document.getElementById("mulai").value;
        const sampai = document.getElementById("sampai").value;
        const statusPemesanan = document.getElementById("status_pemesanan").value;
        const statusPembayaran = document.getElementById("status_pembayaran").value;
        if(mulai) query.set("mulai", mulai);
        if(sampai) query.set("sampai", sampai);
        if(statusPemesanan) query.set("status_pemesanan", statusPemesanan);
        if(statusPembayaran) query.set("status_pembayaran", statusPembayaran);
        const qs = query.toString() ? `?${query.toString()}` : "";
        const response = await AdminAuth.apiFetch(`/admin/laporan${qs}`);
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal memuat laporan");
        const r = hasil.ringkasan || {};
        document.getElementById("statTotalTransaksi").textContent = Number(r.total_transaksi || 0).toLocaleString("id-ID");
        document.getElementById("statPendapatanLunas").textContent = formatRupiah(r.total_pendapatan_lunas);
        document.getElementById("statNilaiTotal").textContent = formatRupiah(r.total_nilai_pemesanan);
        const rows = hasil.data || [];
        if(rows.length === 0){
            tabelData.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">Tidak ada transaksi sesuai filter.</td></tr>`;
            return;
        }
        tabelData.innerHTML = rows.map((item)=>`<tr>
            <td class="fw-semibold">${escapeHTML(item.kode_pemesanan)}</td>
            <td>${escapeHTML(item.nama_pelanggan)}</td>
            <td>${escapeHTML(item.nama_kendaraan)}</td>
            <td>${escapeHTML(item.nama_layanan)}</td>
            <td>${formatTanggal(item.dibuat_pada)}</td>
            <td>${formatRupiah(item.total_harga)}</td>
            <td>${escapeHTML(item.status_pemesanan)}</td>
            <td>${escapeHTML(item.status_pembayaran)}</td>
        </tr>`).join("");
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
formFilter.addEventListener("submit", (event)=>{
    event.preventDefault();
    muatLaporan();
});
document.getElementById("btnCetak").addEventListener("click", ()=> window.print());
muatLaporan();