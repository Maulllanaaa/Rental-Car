const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const formData = document.getElementById("formData");
const judulForm = document.getElementById("judulForm");
const editId = document.getElementById("editId");
const btnBatal = document.getElementById("btnBatal");
let daftarData = [];

async function muatData(){
    try{
        const response = await AdminAuth.apiFetch("/layanan");
        daftarData = await response.json();
        if(daftarData.length === 0){
            tabelData.innerHTML = `<tr><td colspan="4" class="text-center text-muted py-4">Belum ada layanan.</td></tr>`;
            return;
        }
        tabelData.innerHTML = daftarData.map((item)=>`<tr>
            <td>${item.id_layanan}</td>
            <td class="fw-semibold">${escapeHTML(item.nama_layanan)}</td>
            <td>${escapeHTML(item.deskripsi || "-")}</td>
            <td class="text-nowrap">
                <button type="button" class="btn btn-outline-primary btn-sm" onclick="editData(${item.id_layanan})"><i class="bi bi-pencil"></i></button>
                <button type="button" class="btn btn-outline-danger btn-sm" onclick="hapusData(${item.id_layanan})"><i class="bi bi-trash"></i></button>
            </td>
        </tr>`).join("");
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
function resetForm(){
    formData.reset();
    editId.value = "";
    judulForm.textContent = "Tambah Layanan";
    btnBatal.hidden = true;
}
window.editData = (id)=>{
    const item = daftarData.find((d)=> Number(d.id_layanan) === Number(id));
    if(!item) return;
    editId.value = item.id_layanan;
    document.getElementById("nama_layanan").value = item.nama_layanan || "";
    document.getElementById("deskripsi").value = item.deskripsi || "";
    judulForm.textContent = "Edit Layanan";
    btnBatal.hidden = false;
};
window.hapusData = async(id)=>{
    if(!confirm("Yakin ingin menghapus layanan ini?")) return;
    try{
        const response = await AdminAuth.apiFetch(`/layanan/${id}`, {method: "DELETE"});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menghapus layanan");
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
};
btnBatal.addEventListener("click", resetForm);
formData.addEventListener("submit", async(event)=>{
    event.preventDefault();
    const id = editId.value;
    const payload = {
        nama_layanan: document.getElementById("nama_layanan").value.trim(),
        deskripsi: document.getElementById("deskripsi").value.trim()
    };
    try{
        const response = await AdminAuth.apiFetch(id ? `/layanan/${id}` : "/layanan", {
            method: id ? "PUT" : "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menyimpan layanan");
        resetForm();
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
});
muatData();