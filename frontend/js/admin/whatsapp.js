const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const formData = document.getElementById("formData");
const judulForm = document.getElementById("judulForm");
const editId = document.getElementById("editId");
const btnBatal = document.getElementById("btnBatal");
let daftarData = [];

async function muatData(){
    try{
        const response = await AdminAuth.apiFetch("/whatsapp/template");
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal mengambil template");
        daftarData = hasil;
        if(daftarData.length === 0){
            tabelData.innerHTML = `<tr><td colspan="3" class="text-center text-muted py-4">Belum ada template WhatsApp.</td></tr>`;
            return;
        }
        tabelData.innerHTML = daftarData.map((item)=>`<tr>
            <td class="fw-semibold">${escapeHTML(item.nama_template)}</td>
            <td class="small">${escapeHTML(item.isi_pesan)}</td>
            <td class="text-nowrap">
                <button type="button" class="btn btn-outline-primary btn-sm" onclick="editData(${item.id_template})"><i class="bi bi-pencil"></i></button>
                <button type="button" class="btn btn-outline-danger btn-sm" onclick="hapusData(${item.id_template})"><i class="bi bi-trash"></i></button>
            </td>
        </tr>`).join("");
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
function resetForm(){
    formData.reset();
    editId.value = "";
    judulForm.textContent = "Tambah Template";
    btnBatal.hidden = true;
}
window.editData = (id)=>{
    const item = daftarData.find((d)=> Number(d.id_template) === Number(id));
    if(!item) return;
    editId.value = item.id_template;
    document.getElementById("nama_template").value = item.nama_template || "";
    document.getElementById("isi_pesan").value = item.isi_pesan || "";
    judulForm.textContent = "Edit Template";
    btnBatal.hidden = false;
};
window.hapusData = async(id)=>{
    if(!confirm("Yakin ingin menghapus template ini?")) return;
    try{
        const response = await AdminAuth.apiFetch(`/whatsapp/template/${id}`, {method: "DELETE"});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menghapus template");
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
        nama_template: document.getElementById("nama_template").value.trim(),
        isi_pesan: document.getElementById("isi_pesan").value.trim()
    };
    try{
        const response = await AdminAuth.apiFetch(id ? `/whatsapp/template/${id}` : "/whatsapp/template", {
            method: id ? "PUT" : "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menyimpan template");
        resetForm();
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
});
muatData();