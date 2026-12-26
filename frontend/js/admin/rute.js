const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const formData = document.getElementById("formData");
const judulForm = document.getElementById("judulForm");
const editId = document.getElementById("editId");
const btnBatal = document.getElementById("btnBatal");
let daftarData = [];

async function muatData(){
    try{
        const response = await AdminAuth.apiFetch("/rute");
        daftarData = await response.json();
        if(daftarData.length === 0){
            tabelData.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">Belum ada rute.</td></tr>`;
            return;
        }
        tabelData.innerHTML = daftarData.map((item)=>`<tr>
            <td>${item.id_rute}</td>
            <td class="fw-semibold">${escapeHTML(item.asal)}</td>
            <td class="fw-semibold">${escapeHTML(item.tujuan)}</td>
            <td>${escapeHTML(item.deskripsi || "-")}</td>
            <td class="text-nowrap">
                <button type="button" class="btn btn-outline-primary btn-sm" onclick="editData(${item.id_rute})"><i class="bi bi-pencil"></i></button>
                <button type="button" class="btn btn-outline-danger btn-sm" onclick="hapusData(${item.id_rute})"><i class="bi bi-trash"></i></button>
            </td>
        </tr>`).join("");
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
function resetForm(){
    formData.reset();
    editId.value = "";
    judulForm.textContent = "Tambah Rute";
    btnBatal.hidden = true;
}
window.editData = (id)=>{
    const item = daftarData.find((d)=> Number(d.id_rute) === Number(id));
    if(!item) return;
    editId.value = item.id_rute;
    document.getElementById("asal").value = item.asal || "";
    document.getElementById("tujuan").value = item.tujuan || "";
    document.getElementById("deskripsi").value = item.deskripsi || "";
    judulForm.textContent = "Edit Rute";
    btnBatal.hidden = false;
};
window.hapusData = async(id)=>{
    if(!confirm("Yakin ingin menghapus rute ini?")) return;
    try{
        const response = await AdminAuth.apiFetch(`/rute/${id}`, {method: "DELETE"});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menghapus rute");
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
        asal: document.getElementById("asal").value.trim(),
        tujuan: document.getElementById("tujuan").value.trim(),
        deskripsi: document.getElementById("deskripsi").value.trim()
    };
    try{
        const response = await AdminAuth.apiFetch(id ? `/rute/${id}` : "/rute", {
            method: id ? "PUT" : "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menyimpan rute");
        resetForm();
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
});
muatData();