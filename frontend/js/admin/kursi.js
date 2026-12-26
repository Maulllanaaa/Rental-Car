const tabelData = document.getElementById("tabelData");
const pesan = document.getElementById("pesan");
const filterKendaraan = document.getElementById("filterKendaraan");

async function muatKendaraan(){
    const response = await AdminAuth.apiFetch("/kendaraan");
    const daftar = await response.json();
    const opsi = daftar.map((k)=> `<option value="${k.id_kendaraan}">${escapeHTML(k.nama_kendaraan)} (${escapeHTML(k.nama_kategori || "-")})</option>`).join("");
    document.getElementById("id_kendaraan").innerHTML = opsi;
    document.getElementById("gen_kendaraan").innerHTML = opsi;
    filterKendaraan.innerHTML = `<option value="">Semua Kendaraan</option>${opsi}`;
}
async function muatData(){
    try{
        const query = filterKendaraan.value ? `?id_kendaraan=${encodeURIComponent(filterKendaraan.value)}` : "";
        const response = await AdminAuth.apiFetch(`/kursi-kendaraan${query}`);
        const data = await response.json();
        if(data.length === 0){
            tabelData.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">Belum ada data kursi.</td></tr>`;
            return;
        }
        data.sort((a, b)=> String(a.nomor_kursi).localeCompare(String(b.nomor_kursi), undefined, {numeric: true}));
        tabelData.innerHTML = data.map((item)=>`<tr>
            <td>${item.id_kursi}</td>
            <td>${escapeHTML(item.nama_kendaraan)}</td>
            <td class="fw-bold">${escapeHTML(item.nomor_kursi)}</td>
            <td>${escapeHTML(item.tipe_kursi || "reguler")}</td>
            <td><button type="button" class="btn btn-outline-danger btn-sm" onclick="hapusData(${item.id_kursi})"><i class="bi bi-trash"></i></button></td>
        </tr>`).join("");
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
}
document.getElementById("formSatuan").addEventListener("submit", async(event)=>{
    event.preventDefault();
    const payload = {
        id_kendaraan: Number(document.getElementById("id_kendaraan").value),
        nomor_kursi: document.getElementById("nomor_kursi").value.trim(),
        tipe_kursi: document.getElementById("tipe_kursi").value.trim() || "reguler"
    };
    try{
        const response = await AdminAuth.apiFetch("/kursi-kendaraan", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menambah kursi");
        document.getElementById("nomor_kursi").value = "";
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
});
document.getElementById("formGenerate").addEventListener("submit", async(event)=>{
    event.preventDefault();
    const payload = {
        id_kendaraan: Number(document.getElementById("gen_kendaraan").value),
        jumlah_kursi: Number(document.getElementById("gen_jumlah").value)
    };
    try{
        const response = await AdminAuth.apiFetch("/kursi-kendaraan/generate", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal membuat kursi otomatis");
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
});
window.hapusData = async(id)=>{
    if(!confirm("Yakin ingin menghapus kursi ini?")) return;
    try{
        const response = await AdminAuth.apiFetch(`/kursi-kendaraan/${id}`, {method: "DELETE"});
        const hasil = await response.json();
        if(!response.ok) throw new Error(hasil.pesan || "Gagal menghapus kursi");
        tampilkanPesan(pesan, "success", hasil.pesan);
        await muatData();
    }catch(error){
        tampilkanPesan(pesan, "danger", error.message);
    }
};
filterKendaraan.addEventListener("change", muatData);
(async()=>{
    await muatKendaraan();
    await muatData();
})();