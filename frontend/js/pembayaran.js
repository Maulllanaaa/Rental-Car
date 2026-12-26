const formPembayaran = document.getElementById("formPembayaran");
const pesan = document.getElementById("pesan");
const ringkasanPemesanan = document.getElementById("ringkasanPemesanan");
const metodePembayaran = document.getElementById("metode_pembayaran");
const jumlahBayar = document.getElementById("jumlah_bayar");
const bagianBukti = document.getElementById("bagianBukti");
const instruksiTransfer = document.getElementById("instruksiTransfer");
const buktiPembayaran = document.getElementById("bukti_pembayaran");
const previewBukti = document.getElementById("previewBukti");
const gambarPreview = document.getElementById("gambarPreview");
const btnSubmit = document.getElementById("btnSubmit");
let dataPemesanan = null;
let urlPreview = null;

function tampilkanSesiKosong() {
    pesan.innerHTML = `
        <div class="alert alert-warning">
            Data pemesanan tidak ditemukan. Silakan cek pemesanan terlebih dahulu.
        </div>
        <a href="cek.html" class="btn btn-primary mb-4">Ke Halaman Cek Pemesanan</a>
    `;
    ringkasanPemesanan.textContent = "Data pemesanan belum tersedia.";
}

function tampilkanRingkasan(data) {
    const kursi = data.kursi?.map((item) => item.nomor_kursi).join(", ") || "Tidak ada";
    const rute = data.rute_asal && data.rute_tujuan ? `${escapeHTML(data.rute_asal)} - ${escapeHTML(data.rute_tujuan)}` : "Sesuai permintaan";
    const adalahMobil = String(data.nama_kategori || "").toLowerCase() === "mobil";
    const jadwal = adalahMobil
        ? `<div class="col-md-6"><small class="text-muted d-block">Tanggal Sewa</small>${formatTanggalSewa(data.tanggal_mulai)} - ${formatTanggalSewa(data.tanggal_kembali)}</div>`
        : `<div class="col-md-6"><small class="text-muted d-block">Berangkat</small>${formatTanggal(data.waktu_berangkat)}</div>`;
    const kursiAtauJenis = adalahMobil
        ? `<div class="col-md-6"><small class="text-muted d-block">Jenis Sewa</small>${data.jenis_sewa === "dengan_sopir" ? "Dengan Sopir" : "Lepas Kunci"}</div>`
        : `<div class="col-md-6"><small class="text-muted d-block">Kursi</small>${escapeHTML(kursi)}</div>`;
    ringkasanPemesanan.innerHTML = `
        <div class="row g-3">
            <div class="col-md-6"><small class="text-muted d-block">Kode Booking</small><strong>${escapeHTML(data.kode_pemesanan)}</strong></div>
            <div class="col-md-6"><small class="text-muted d-block">Total Tagihan</small><strong class="text-primary">${formatRupiah(data.total_harga)}</strong></div>
            <div class="col-md-6"><small class="text-muted d-block">Kendaraan</small>${escapeHTML(data.nama_kendaraan)} (${escapeHTML(data.nomor_polisi)})</div>
            <div class="col-md-6"><small class="text-muted d-block">Rute</small>${rute}</div>
            ${jadwal}
            ${kursiAtauJenis}
        </div>
    `;
}

async function muatPemesanan() {
    const kodePemesanan = sessionStorage.getItem("kode_pemesanan");
    const verifikasi = sessionStorage.getItem("verifikasi_pemesanan");
    if (!kodePemesanan || !verifikasi) {
        tampilkanSesiKosong();
        return;
    }

    try {
        const response = await fetch(`${API_URL}/pemesanan/cek`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kode_pemesanan: kodePemesanan, verifikasi })
        });
        const hasil = await response.json();
        if (!response.ok) {
            throw new Error(hasil.pesan || "Gagal mengambil data pemesanan.");
        }
        dataPemesanan = hasil.data;
        tampilkanRingkasan(dataPemesanan);
        if (["ditolak", "dibatalkan"].includes(dataPemesanan.status_pemesanan)) {
            tampilkanPesan(pesan, "danger", "Pemesanan ini sudah dibatalkan atau ditolak.");
            return;
        }
        if (dataPemesanan.status_pembayaran === "lunas" || dataPemesanan.status_pembayaran === "menunggu_verifikasi") {
            const ket = dataPemesanan.status_pembayaran === "lunas" ? "Pembayaran sudah lunas." : "Bukti pembayaran sudah dikirim dan sedang menunggu verifikasi admin.";
            pesan.innerHTML = `<div class="alert alert-info">${ket}</div><a href="tiket.html" class="btn btn-primary mb-3">Lihat Tiket / Invoice</a>`;
            return;
        }
        jumlahBayar.value = Number(dataPemesanan.total_harga);
        formPembayaran.hidden = false;
    } catch (error) {
        tampilkanPesan(pesan, "danger", error.message);
        ringkasanPemesanan.textContent = "Data pemesanan gagal dimuat.";
    }
}

function hapusPreview() {
    if (urlPreview) {
        URL.revokeObjectURL(urlPreview);
        urlPreview = null;
    }
    gambarPreview.removeAttribute("src");
    previewBukti.hidden = true;
}

function ubahMetode() {
    const transfer = metodePembayaran.value === "transfer_bank";
    bagianBukti.hidden = !transfer;
    instruksiTransfer.hidden = !transfer;
    buktiPembayaran.required = transfer;
    if (!transfer) {
        buktiPembayaran.value = "";
        hapusPreview();
    }
}

function validasiBukti(file) {
    if (!file) {
        return "Silakan pilih bukti transfer.";
    }
    if (!["image/jpeg", "image/png"].includes(file.type)) {
        return "Bukti transfer harus berupa file JPG atau PNG.";
    }
    if (file.size > 2 * 1024 * 1024) {
        return "Ukuran bukti transfer maksimal 2 MB.";
    }
    return "";
}

buktiPembayaran.addEventListener("change", () => {
    hapusPreview();
    const file = buktiPembayaran.files[0];
    const error = validasiBukti(file);
    if (error) {
        tampilkanPesan(pesan, "danger", error);
        buktiPembayaran.value = "";
        return;
    }
    urlPreview = URL.createObjectURL(file);
    gambarPreview.src = urlPreview;
    previewBukti.hidden = false;
    pesan.innerHTML = "";
});

metodePembayaran.addEventListener("change", ubahMetode);

formPembayaran.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!dataPemesanan) {
        tampilkanPesan(pesan, "danger", "Data pemesanan belum tersedia.");
        return;
    }

    const file = buktiPembayaran.files[0];
    if (metodePembayaran.value === "transfer_bank") {
        const error = validasiBukti(file);
        if (error) {
            tampilkanPesan(pesan, "danger", error);
            return;
        }
    }

    const formData = new FormData();
    formData.append("kode_pemesanan", dataPemesanan.kode_pemesanan);
    formData.append("verifikasi", sessionStorage.getItem("verifikasi_pemesanan"));
    formData.append("metode_pembayaran", metodePembayaran.value);
    formData.append("jumlah_bayar", jumlahBayar.value);
    if (file) {
        formData.append("bukti_pembayaran", file);
    }

    const teksAsli = btnSubmit.textContent;
    btnSubmit.disabled = true;
    btnSubmit.textContent = "Mengirim...";
    pesan.innerHTML = "";

    try {
        const response = await fetch(`${API_URL}/pembayaran`, {
            method: "POST",
            body: formData
        });
        const hasil = await response.json();
        if (response.status !== 201) {
            throw new Error(hasil.pesan || "Gagal mengirim pembayaran.");
        }
        tampilkanPesan(pesan, "success", hasil.pesan);
        window.location.href = "tiket.html";
    } catch (error) {
        tampilkanPesan(pesan, "danger", error.message);
        btnSubmit.disabled = false;
        btnSubmit.textContent = teksAsli;
    }
});

window.addEventListener("beforeunload", hapusPreview);
muatPemesanan();