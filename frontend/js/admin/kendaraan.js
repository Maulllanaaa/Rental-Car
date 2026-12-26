const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const pesanModal = document.getElementById("pesanModal");
const formData = document.getElementById("formData");
const judulModal = document.getElementById("judulModal");
const modalForm = new bootstrap.Modal(document.getElementById("modalForm"));
const modalFasilitas = new bootstrap.Modal(document.getElementById("modalFasilitas"));
const formFasilitas = document.getElementById("formFasilitas");
const daftarCheckboxFasilitas = document.getElementById("daftarCheckboxFasilitas");
const btnSimpanFasilitas = document.getElementById("btnSimpanFasilitas");
let daftarKendaraan = [];
let sesiFasilitas = 0;

async function muatKategori(){
    const response = await AdminAuth.apiFetch("/kategori");
    const data = await response.json();
    const select = document.getElementById("id_kategori");
    select.innerHTML = data.map((item)=> `<option value="${item.id_kategori}">${escapeHTML(item.nama_kategori)}</option>`).join("");
}
async function muatData(){
    try{
        const response = await AdminAuth.apiFetch("/kendaraan");
        daftarKendaraan = await response.json();
        if(daftarKendaraan.length === 0){
            tabelData.innerHTML = `<tr><td colspan="9" class="text-center text-muted py-4">Belum ada data kendaraan.</td></tr>`;
            return;
        }
        tabelData.innerHTML = daftarKendaraan.map((item)=>{
            const foto = item.gambar ? getGambarKendaraan(item.gambar) : `../${DEFAULT_KENDARAAN}`;
            const warnaStatus = item.status === "tersedia" ? "success" : item.status === "perawatan" ? "warning" : "secondary";
            return `<tr>
                <td><img src="${foto}" alt="${escapeHTML(item.nama_kendaraan)}" class="rounded" style="width: 60px; height: 40px; object-fit: cover;" onerror="this.src='../${DEFAULT_KENDARAAN}'"></td>
                <td><strong>${escapeHTML(item.nama_kendaraan)}</strong><br><small class="text-muted">${escapeHTML(item.merek || "-")}</small></td>
                <td>${escapeHTML(item.nama_kategori || "-")}</td>
                <td>${escapeHTML(item.nomor_polisi)}</td>
                <td>${Number(item.kapasitas)}</td>
                <td>${formatRupiah(item.harga_per_hari)}</td>
                <td>${formatRupiah(item.harga_per_perjalanan)}</td>
                <td><span class="badge text-bg-${warnaStatus}">${escapeHTML(item.status)}</span></td>
                <td class="text-nowrap">
                    <button type="button" class="btn btn-outline-info btn-sm" onclick="bukaFasilitas(${item.id_kendaraan})"><i class="bi bi-stars"></i></button>
                    <button type="button" class="btn btn-outline-primary btn-sm" onclick="editData(${item.id_kendaraan})"><i class="bi bi-pencil"></i></button>
                    <button type="button" class="btn btn-outline-danger btn-sm" onclick="hapusData(${item.id_kendaraan})"><i class="bi bi-trash"></i></button>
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
    judulModal.textContent = "Tambah Kendaraan";
    modalForm.show();
});
window.editData = (id)=>{
    const item = daftarKendaraan.find((k)=> Number(k.id_kendaraan) === Number(id));
    if(!item) return;
    pesanModal.innerHTML = "";
    document.getElementById("editId").value = item.id_kendaraan;
    document.getElementById("id_kategori").value = item.id_kategori;
    document.getElementById("nama_kendaraan").value = item.nama_kendaraan || "";
    document.getElementById("merek").value = item.merek || "";
    document.getElementById("nomor_polisi").value = item.nomor_polisi || "";
    document.getElementById("kapasitas").value = item.kapasitas || 1;
    document.getElementById("harga_per_hari").value = item.harga_per_hari || 0;
    document.getElementById("harga_per_perjalanan").value = item.harga_per_perjalanan || 0;
    document.getElementById("status").value = item.status || "tersedia";
    document.getElementById("deskripsi").value = item.deskripsi || "";
    document.getElementById("gambar").value = "";
    judulModal.textContent = "Edit Kendaraan";
    modalForm.show();
};
formData.addEventListener("submit", async(event)=>{
    event.preventDefault();
    const id = document.getElementById("editId").value;
    const body = new FormData();
    body.append("id_kategori", document.getElementById("id_kategori").value);
    body.append("nama_kendaraan", document.getElementById("nama_kendaraan").value.trim());
    body.append("merek", document.getElementById("merek").value.trim());
    body.append("nomor_polisi", document.getElementById("nomor_polisi").value.trim());
    body.append("kapasitas", document.getElementById("kapasitas").value);
    body.append("harga_per_hari", document.getElementById("harga_per_hari").value || 0);
    body.append("harga_per_perjalanan", document.getElementById("harga_per_perjalanan").value || 0);
    body.append("status", document.getElementById("status").value);
    body.append("deskripsi", document.getElementById("deskripsi").value.trim());
    const file = document.getElementById("gambar").files[0];
    if(file) body.append("gambar", file);
    try{
        const response = await AdminAuth.apiFetch(id ? `/kendaraan/${id}` : "/kendaraan", {method: id ? "PUT" : "POST", body});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || hasil.error || "Gagal menyimpan kendaraan");
        modalForm.hide();
        tampilkanPesan(pesan, "success", hasil.pesan || "Kendaraan berhasil disimpan");
        await muatData();
    }catch(error){
        tampilkanPesan(pesanModal, "danger", error.message);
    }
});
window.hapusData = async(id)=>{
    if(!confirm("Yakin ingin menghapus kendaraan ini?")) return;
    try{
        const response = await AdminAuth.apiFetch(`/kendaraan/${id}`, {method: "DELETE"});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menghapus kendaraan");
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
};
window.bukaFasilitas = async(id)=>{
    const tokenSesi = ++sesiFasilitas;
    const item = daftarKendaraan.find((k)=> Number(k.id_kendaraan) === Number(id));
    document.getElementById("fasilitasKendaraanId").value = id;
    document.getElementById("pesanModalFasilitas").innerHTML = "";
    document.getElementById("judulModalFasilitas").textContent = `Fasilitas - ${item ? item.nama_kendaraan : ""}`;
    daftarCheckboxFasilitas.innerHTML = "Memuat fasilitas...";
    btnSimpanFasilitas.disabled = true;
    modalFasilitas.show();
    try{
        const [resSemua, resTerpasang] = await Promise.all([
            AdminAuth.apiFetch("/fasilitas"),
            AdminAuth.apiFetch(`/kendaraan/${id}/fasilitas`)
        ]);
        if(tokenSesi !== sesiFasilitas) return;
        const semua = await resSemua.json();
        const terpasang = await resTerpasang.json();
        if(tokenSesi !== sesiFasilitas) return;
        const terpasangSet = new Set(terpasang.map((item)=> Number(item.id_fasilitas)));
        if(semua.length === 0){
            daftarCheckboxFasilitas.innerHTML = `<p class="text-muted mb-0">Belum ada data fasilitas. Tambahkan di menu Fasilitas.</p>`;
            return;
        }
        daftarCheckboxFasilitas.innerHTML = semua.map((item)=>`
            <div class="form-check mb-2">
                <input class="form-check-input check-fasilitas" type="checkbox" value="${item.id_fasilitas}" id="fas_${item.id_fasilitas}" ${terpasangSet.has(Number(item.id_fasilitas)) ? "checked" : ""}>
                <label class="form-check-label" for="fas_${item.id_fasilitas}">${escapeHTML(item.nama_fasilitas)}</label>
            </div>`).join("");
        btnSimpanFasilitas.disabled = false;
    }catch(error){
        if(tokenSesi !== sesiFasilitas) return;
        daftarCheckboxFasilitas.innerHTML = `<div class="alert alert-danger mb-0">${escapeHTML(error.message)}</div>`;
    }
};
document.getElementById("modalFasilitas").addEventListener("hidden.bs.modal", ()=>{
    sesiFasilitas++;
    btnSimpanFasilitas.disabled = true;
});
formFasilitas.addEventListener("submit", async(event)=>{
    event.preventDefault();
    const id = document.getElementById("fasilitasKendaraanId").value;
    const fasilitas_ids = [...document.querySelectorAll(".check-fasilitas:checked")].map((el)=> Number(el.value));
    try{
        const response = await AdminAuth.apiFetch(`/kendaraan/${id}/fasilitas`, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({fasilitas_ids})
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menyimpan fasilitas");
        modalFasilitas.hide();
        tampilkanPesan(pesan, "success", hasil.pesan);
    }catch(error){
        tampilkanPesan(document.getElementById("pesanModalFasilitas"), "danger", error.message);
    }
});
(async()=>{
    await muatKategori();
    await muatData();
})();