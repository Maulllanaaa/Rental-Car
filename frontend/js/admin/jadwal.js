const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const pesanModal = document.getElementById("pesanModal");
const formData = document.getElementById("formData");
const judulModal = document.getElementById("judulModal");
const modalForm = new bootstrap.Modal(document.getElementById("modalForm"));
let daftarJadwal = [];

function toDatetimeLocal(nilai){
    if(!nilai) return "";
    const d = new Date(nilai);
    const pad = (n)=> String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
async function muatDropdown(){
    const [resKendaraan, resLayanan, resRute] = await Promise.all([
        AdminAuth.apiFetch("/kendaraan"),
        AdminAuth.apiFetch("/layanan"),
        AdminAuth.apiFetch("/rute")
    ]);
    const kendaraan = await resKendaraan.json();
    const layanan = await resLayanan.json();
    const rute = await resRute.json();
    const daftarBus = kendaraan.filter(
        (k) => String(k.nama_kategori || "").toLowerCase() === "bus"
    );
    document.getElementById("id_kendaraan").innerHTML = daftarBus
        .map((k) => `<option value="${k.id_kendaraan}">${escapeHTML(k.nama_kendaraan)} (${escapeHTML(k.nomor_polisi)})</option>`)
        .join("");
    document.getElementById("id_layanan").innerHTML = layanan.map((l)=> `<option value="${l.id_layanan}">${escapeHTML(l.nama_layanan)}</option>`).join("");
    document.getElementById("id_rute").innerHTML = `<option value="">Tanpa rute khusus</option>` + rute.map((r)=> `<option value="${r.id_rute}">${escapeHTML(r.asal)} → ${escapeHTML(r.tujuan)}</option>`).join("");
}
async function muatData(){
    try{
        const response = await AdminAuth.apiFetch("/jadwal");
        daftarJadwal = await response.json();
        if(daftarJadwal.length === 0){
            tabelData.innerHTML = `<tr><td colspan="9" class="text-center text-muted py-4">Belum ada jadwal.</td></tr>`;
            return;
        }
        tabelData.innerHTML = daftarJadwal.map((item)=>{
            const rute = item.rute_asal && item.rute_tujuan ? `${escapeHTML(item.rute_asal)} → ${escapeHTML(item.rute_tujuan)}` : "-";
            const warna = item.status === "tersedia" ? "success" : item.status === "penuh" ? "warning" : "danger";
            return `<tr>
                <td>${item.id_jadwal}</td>
                <td class="fw-semibold">${escapeHTML(item.nama_kendaraan)}</td>
                <td>${escapeHTML(item.nama_layanan)}</td>
                <td>${rute}</td>
                <td>${formatTanggal(item.waktu_berangkat)}</td>
                <td>${item.waktu_kembali ? formatTanggal(item.waktu_kembali) : "-"}</td>
                <td>${formatRupiah(item.harga)}</td>
                <td><span class="badge text-bg-${warna}">${escapeHTML(item.status)}</span></td>
                <td class="text-nowrap">
                    <button type="button" class="btn btn-outline-primary btn-sm" onclick="editData(${item.id_jadwal})"><i class="bi bi-pencil"></i></button>
                    <button type="button" class="btn btn-outline-danger btn-sm" onclick="hapusData(${item.id_jadwal})"><i class="bi bi-trash"></i></button>
                </td>
            </tr>`;
        }).join("");
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
document.getElementById("btnTambah").addEventListener("click", ()=>{
    formData.reset();
    document.getElementById("editId").value = "";
    pesanModal.innerHTML = "";
    judulModal.textContent = "Tambah Jadwal";
    modalForm.show();
});
window.editData = (id)=>{
    const item = daftarJadwal.find((j)=> Number(j.id_jadwal) === Number(id));
    if(!item) return;
    pesanModal.innerHTML = "";
    document.getElementById("editId").value = item.id_jadwal;
    document.getElementById("id_kendaraan").value = item.id_kendaraan;
    document.getElementById("id_layanan").value = item.id_layanan;
    document.getElementById("id_rute").value = item.id_rute || "";
    document.getElementById("harga").value = item.harga || 0;
    document.getElementById("waktu_berangkat").value = toDatetimeLocal(item.waktu_berangkat);
    document.getElementById("waktu_kembali").value = toDatetimeLocal(item.waktu_kembali);
    document.getElementById("status").value = item.status || "tersedia";
    judulModal.textContent = "Edit Jadwal";
    modalForm.show();
};
formData.addEventListener("submit", async(event)=>{
    event.preventDefault();
    const id = document.getElementById("editId").value;
    const payload = {
        id_kendaraan: Number(document.getElementById("id_kendaraan").value),
        id_layanan: Number(document.getElementById("id_layanan").value),
        id_rute: document.getElementById("id_rute").value ? Number(document.getElementById("id_rute").value) : null,
        harga: Number(document.getElementById("harga").value),
        waktu_berangkat: document.getElementById("waktu_berangkat").value,
        waktu_kembali: document.getElementById("waktu_kembali").value || null,
        status: document.getElementById("status").value
    };
    try{
        const response = await AdminAuth.apiFetch(id ? `/jadwal/${id}` : "/jadwal", {
            method: id ? "PUT" : "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menyimpan jadwal");
        modalForm.hide();
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesanModal, "danger", error.message);
    }
});
window.hapusData = async(id)=>{
    if(!confirm("Yakin ingin menghapus jadwal ini?")) return;
    try{
        const response = await AdminAuth.apiFetch(`/jadwal/${id}`, {method: "DELETE"});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menghapus jadwal");
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
};
(async()=>{
    await muatDropdown();
    await muatData();
})();