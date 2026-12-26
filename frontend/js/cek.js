const formCek = document.getElementById("formCek");
const kodePemesanan = document.getElementById("kode_pemesanan");
const verifikasi = document.getElementById("verifikasi");
const btnSubmit = document.getElementById("btnSubmit");
const pesan = document.getElementById("pesan");
const hasil = document.getElementById("hasil");

function statusBadge(status) {
    const warna = {
        menunggu: "warning",
        dikonfirmasi: "primary",
        selesai: "success",
        ditolak: "danger",
        dibatalkan: "secondary",
        belum_bayar: "warning",
        menunggu_verifikasi: "info",
        lunas: "success"
    };
    const teks = String(status || "-").replace(/_/g, " ");
    return `<span class="badge text-bg-${warna[status] || "secondary"}">${escapeHTML(teks)}</span>`;
}

function renderHasil(data) {
    const kursi = data.kursi?.map((item) => item.nomor_kursi).join(", ") || "Tidak ada";
    const rute = data.rute_asal && data.rute_tujuan ? `${escapeHTML(data.rute_asal)} - ${escapeHTML(data.rute_tujuan)}` : "Sesuai permintaan";
    const adalahMobil = String(data.nama_kategori || "").toLowerCase() === "mobil";
    const jadwal = adalahMobil
        ? `<div><small class="text-muted">Tanggal Sewa</small><div>${formatTanggalSewa(data.tanggal_mulai)} - ${formatTanggalSewa(data.tanggal_kembali)}</div></div><div class="mt-2"><small class="text-muted">Jenis Sewa</small><div>${data.jenis_sewa === "dengan_sopir" ? "Dengan Sopir" : "Lepas Kunci"}</div></div>`
        : `<div><small class="text-muted">Berangkat</small><div>${formatTanggal(data.waktu_berangkat)}</div></div><div class="mt-2"><small class="text-muted">Kembali</small><div>${formatTanggal(data.waktu_kembali)}</div></div><div class="mt-2"><small class="text-muted">Kursi</small><div>${escapeHTML(kursi)}</div></div>`;
    const pembayaran = data.pembayaran;
    const statusPembayaran = pembayaran?.status_pembayaran || data.status_pembayaran;
    const bolehBayar = !["ditolak", "dibatalkan"].includes(data.status_pemesanan)
        && ["belum_bayar", "ditolak"].includes(data.status_pembayaran);
    const teksBayar = data.status_pembayaran === "ditolak" ? "Upload Ulang Bukti" : "Bayar Sekarang";
    const tombolBayar = bolehBayar
        ? `<a href="pembayaran.html" class="btn btn-primary">${teksBayar}</a>`
        : "";

    hasil.innerHTML = `
        <div class="card shadow-sm border-0">
            <div class="card-body p-4">
                <div class="d-flex flex-wrap justify-content-between gap-3 mb-4">
                    <div>
                        <small class="text-muted d-block">Kode Booking</small>
                        <h3 class="fw-bold text-primary mb-0">${escapeHTML(data.kode_pemesanan)}</h3>
                    </div>
                    <div class="text-end">
                        <div class="mb-2">Status Pemesanan: ${statusBadge(data.status_pemesanan)}</div>
                        <div>Status Pembayaran: ${statusBadge(data.status_pembayaran)}</div>
                    </div>
                </div>
                <div class="row g-4">
                    <div class="col-md-6">
                        <h5>Data Pelanggan</h5>
                        <div><small class="text-muted">Nama</small><div>${escapeHTML(data.nama_pelanggan)}</div></div>
                        <div class="mt-2"><small class="text-muted">Nomor KTP</small><div>${escapeHTML(data.nomor_ktp)}</div></div>
                        <div class="mt-2"><small class="text-muted">WhatsApp</small><div>${escapeHTML(data.nomor_whatsapp)}</div></div>
                    </div>
                    <div class="col-md-6">
                        <h5>Detail Perjalanan</h5>
                        <div><small class="text-muted">Kendaraan</small><div>${escapeHTML(data.nama_kendaraan)} (${escapeHTML(data.nomor_polisi)})</div></div>
                        <div class="mt-2"><small class="text-muted">Rute</small><div>${rute}</div></div>
                        <div class="mt-2"><small class="text-muted">Penjemputan</small><div>${escapeHTML(data.lokasi_penjemputan)}</div></div>
                        <div class="mt-2"><small class="text-muted">Pengembalian</small><div>${escapeHTML(data.lokasi_pengembalian)}</div></div>
                        <div class="mt-2"><small class="text-muted">Tujuan</small><div>${escapeHTML(data.tujuan)}</div></div>
                    </div>
                    <div class="col-md-6">
                        <h5>${adalahMobil ? "Tanggal & Jenis Sewa" : "Jadwal & Kursi"}</h5>
                        ${jadwal}
                    </div>
                    <div class="col-md-6">
                        <h5>Pembayaran Terakhir</h5>
                        <div><small class="text-muted">Status</small><div>${statusBadge(statusPembayaran)}</div></div>
                        <div class="mt-2"><small class="text-muted">Metode</small><div>${escapeHTML(pembayaran?.metode_pembayaran || "-")}</div></div>
                        <div class="mt-2"><small class="text-muted">Jumlah</small><div>${formatRupiah(pembayaran?.jumlah_bayar || data.total_harga)}</div></div>
                    </div>
                </div>
                <div class="d-flex flex-wrap gap-2 mt-4">
                    ${tombolBayar}
                    <a href="tiket.html" class="btn btn-outline-primary">Lihat Tiket / Invoice</a>
                </div>
            </div>
        </div>
    `;
    hasil.hidden = false;
}

formCek.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = {
        kode_pemesanan: kodePemesanan.value.trim(),
        verifikasi: verifikasi.value.trim()
    };
    const teksAsli = btnSubmit.textContent;
    btnSubmit.disabled = true;
    btnSubmit.textContent = "Mencari...";
    pesan.innerHTML = "";
    hasil.hidden = true;

    try {
        const response = await fetch(`${API_URL}/pemesanan/cek`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.pesan || "Pemesanan tidak ditemukan.");
        }
        sessionStorage.setItem("kode_pemesanan", payload.kode_pemesanan);
        sessionStorage.setItem("verifikasi_pemesanan", payload.verifikasi);
        renderHasil(data.data);
    } catch (error) {
        tampilkanPesan(pesan, "danger", error.message);
    } finally {
        btnSubmit.disabled = false;
        btnSubmit.textContent = teksAsli;
    }
});

kodePemesanan.value = sessionStorage.getItem("kode_pemesanan") || "";
verifikasi.value = sessionStorage.getItem("verifikasi_pemesanan") || "";