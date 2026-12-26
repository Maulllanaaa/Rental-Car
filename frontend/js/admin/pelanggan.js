const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const pesanModal = document.getElementById("pesanModal");
const cariPelanggan = document.getElementById("cariPelanggan");
const modalEdit = new bootstrap.Modal(document.getElementById("modalEdit"));
const formEdit = document.getElementById("formEdit");
let daftarData = [];

function renderTabel(){
    const q = cariPelanggan.value.trim().toLowerCase();
    const hasil = daftarData.filter((item)=>
        !q ||
        String(item.nama_pelanggan || "").toLowerCase().includes(q) ||
        String(item.nomor_ktp || "").toLowerCase().includes(q) ||
        String(item.nomor_whatsapp || "").toLowerCase().includes(q)
    );
    if(hasil.length === 0){
        tabelData.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">Tidak ada data pelanggan.</td></tr>`;
        return;
    }
    tabelData.innerHTML = hasil.map((item)=>`<tr>
        <td>${item.id_pelanggan}</td>
        <td class="fw-semibold">${escapeHTML(item.nama_pelanggan)}</td>
        <td>${escapeHTML(item.nomor_ktp)}</td>
        <td>${escapeHTML(item.nomor_whatsapp)}</td>
        <td>${escapeHTML(item.email || "-")}</td>
        <td><span class="badge text-bg-primary">${Number(item.total_pemesanan || 0)}</span></td>
        <td class="text-nowrap">
            <button type="button" class="btn btn-outline-primary btn-sm" onclick="editData(${item.id_pelanggan})"><i class="bi bi-pencil"></i></button>
            <button type="button" class="btn btn-outline-danger btn-sm" onclick="hapusData(${item.id_pelanggan})"><i class="bi bi-trash"></i></button>
        </td>
    </tr>`).join("");
}
window.editData = (id)=>{
    const item = daftarData.find((d)=> Number(d.id_pelanggan) === Number(id));
    if(!item) return;
    pesanModal.innerHTML = "";
    document.getElementById("editId").value = item.id_pelanggan;
    document.getElementById("nama_pelanggan").value = item.nama_pelanggan || "";
    document.getElementById("nomor_ktp").value = item.nomor_ktp || "";
    document.getElementById("nomor_whatsapp").value = item.nomor_whatsapp || "";
    document.getElementById("email").value = item.email || "";
    modalEdit.show();
};
formEdit.addEventListener("submit", async(event)=>{
    event.preventDefault();
    const id = document.getElementById("editId").value;
    const payload = {
        nama_pelanggan: document.getElementById("nama_pelanggan").value.trim(),
        nomor_ktp: document.getElementById("nomor_ktp").value.trim(),
        nomor_whatsapp: document.getElementById("nomor_whatsapp").value.trim(),
        email: document.getElementById("email").value.trim() || null
    };
    try{
        const response = await AdminAuth.apiFetch(`/pelanggan/${id}`, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal mengubah data pelanggan");
        modalEdit.hide();
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesanModal, "danger", error.message);
    }
});
window.hapusData = async(id)=>{
    if(!confirm("Yakin ingin menghapus pelanggan ini?")) return;
    try{
        const response = await AdminAuth.apiFetch(`/pelanggan/${id}`, {method: "DELETE"});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menghapus pelanggan");
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
};
async function muatData(){
    try{
        const response = await AdminAuth.apiFetch("/pelanggan");
        daftarData = await response.json();
        renderTabel();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
cariPelanggan.addEventListener("input", renderTabel);
muatData();