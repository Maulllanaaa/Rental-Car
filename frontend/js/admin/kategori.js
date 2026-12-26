const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const formData = document.getElementById("formData");
const judulForm = document.getElementById("judulForm");
const editId = document.getElementById("editId");
const btnBatal = document.getElementById("btnBatal");
let daftarData = [];

async function muatData(){
    try{
        const response = await AdminAuth.apiFetch("/kategori");
        daftarData = await response.json();
        if(daftarData.length === 0){
            tabelData.innerHTML = `<tr><td colspan="4" class="text-center text-muted py-4">Belum ada kategori.</td></tr>`;
            return;
        }
        tabelData.innerHTML = daftarData.map((item)=>`<tr>
            <td>${item.id_kategori}</td>
            <td class="fw-semibold">${escapeHTML(item.nama_kategori)}</td>
            <td>${escapeHTML(item.deskripsi || "-")}</td>
            <td class="text-nowrap">
                <button type="button" class="btn btn-outline-primary btn-sm" onclick="editData(${item.id_kategori})"><i class="bi bi-pencil"></i></button>
                <button type="button" class="btn btn-outline-danger btn-sm" onclick="hapusData(${item.id_kategori})"><i class="bi bi-trash"></i></button>
            </td>
        </tr>`).join("");
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
function resetForm(){
    formData.reset();
    editId.value = "";
    judulForm.textContent = "Tambah Kategori";
    btnBatal.hidden = true;
}
window.editData = (id)=>{
    const item = daftarData.find((d)=> Number(d.id_kategori) === Number(id));
    if(!item) return;
    editId.value = item.id_kategori;
    document.getElementById("nama_kategori").value = item.nama_kategori || "";
    document.getElementById("deskripsi").value = item.deskripsi || "";
    judulForm.textContent = "Edit Kategori";
    btnBatal.hidden = false;
};
window.hapusData = async(id)=>{
    if(!confirm("Yakin ingin menghapus kategori ini?")) return;
    try{
        const response = await AdminAuth.apiFetch(`/kategori/${id}`, {method: "DELETE"});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menghapus kategori");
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
        nama_kategori: document.getElementById("nama_kategori").value.trim(),
        deskripsi: document.getElementById("deskripsi").value.trim()
    };
    try{
        const response = await AdminAuth.apiFetch(id ? `/kategori/${id}` : "/kategori", {
            method: id ? "PUT" : "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menyimpan kategori");
        resetForm();
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
});
muatData();