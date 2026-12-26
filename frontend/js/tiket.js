const pesan = document.getElementById("pesan");
const invoice = document.getElementById("invoice");
const btnCetak = document.getElementById("btnCetak");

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

function labelMetode(metode) {
    return {
        transfer_bank: "Transfer Bank",
        tunai: "Tunai"
    }[metode] || metode || "-";
}

function renderInvoice(data) {
    const kursi = data.kursi?.map((item) => item.nomor_kursi).join(", ") || "Tidak ada";
    const pembayaran = data.pembayaran;
    const adalahMobil = String(data.nama_kategori || "").toLowerCase() === "mobil";
    const jumlahItem = adalahMobil ? Number(data.jumlah_hari || 1) : (data.kursi?.length || 1);
    const subtotal = adalahMobil
        ? Number(data.harga_satuan || 0) * jumlahItem + Number(data.biaya_sopir || 0)
        : Number(data.harga_satuan || 0) * jumlahItem;
    const metode = labelMetode(pembayaran?.metode_pembayaran);
    const rute = data.rute_asal && data.rute_tujuan ? `${escapeHTML(data.rute_asal)} - ${escapeHTML(data.rute_tujuan)}` : "Sesuai permintaan";
    const jadwal = adalahMobil
        ? `<div><small class="text-muted">Tanggal Sewa</small><div>${formatTanggalSewa(data.tanggal_mulai)} - ${formatTanggalSewa(data.tanggal_kembali)}</div></div><div class="mt-2"><small class="text-muted">Jenis Sewa</small><div>${data.jenis_sewa === "dengan_sopir" ? "Dengan Sopir" : "Lepas Kunci"}</div></div>`
        : `<div><small class="text-muted">Berangkat</small><div>${formatTanggal(data.waktu_berangkat)}</div></div><div class="mt-2"><small class="text-muted">Kembali</small><div>${formatTanggal(data.waktu_kembali)}</div></div>`;
    const kursiAtauJenis = adalahMobil
        ? `<div><small class="text-muted">Jenis Sewa</small><div>${data.jenis_sewa === "dengan_sopir" ? "Dengan Sopir" : "Lepas Kunci"}</div></div>`
        : `<div><small class="text-muted">Kursi</small><div>${escapeHTML(kursi)}</div></div>`;
    const rincianBiaya = adalahMobil
        ? `<div class="d-flex justify-content-between"><span>Harga sewa per hari</span><strong>${formatRupiah(data.harga_satuan)}</strong></div><div class="d-flex justify-content-between mt-2"><span>Jumlah hari</span><strong>${jumlahItem}</strong></div><div class="d-flex justify-content-between mt-2"><span>Biaya sopir</span><strong>${formatRupiah(data.biaya_sopir)}</strong></div>`
        : `<div class="d-flex justify-content-between"><span>Harga satuan</span><strong>${formatRupiah(data.harga_satuan)}</strong></div><div class="d-flex justify-content-between mt-2"><span>Jumlah item / kursi</span><strong>${jumlahItem}</strong></div>`;

    invoice.innerHTML = `
        <div class="card shadow-sm border-0">
            <div class="card-body p-4 p-md-5">
                <div class="text-center border-bottom pb-4 mb-4">
                    <h5 class="text-muted mb-1">E-TICKET / INVOICE DIGITAL</h5>
                    <h2 class="fw-bold text-primary mb-2">${escapeHTML(data.kode_pemesanan)}</h2>
                    <div class="d-flex justify-content-center flex-wrap gap-3">
                        <div>Status Pemesanan: ${statusBadge(data.status_pemesanan)}</div>
                        <div>Status Bayar: ${statusBadge(data.status_pembayaran)}</div>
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
                        <h5>Informasi Kendaraan</h5>
                        <div><small class="text-muted">Kendaraan</small><div>${escapeHTML(data.nama_kendaraan)} (${escapeHTML(data.nomor_polisi)})</div></div>
                        <div class="mt-2"><small class="text-muted">Kategori / Layanan</small><div>${escapeHTML(data.nama_kategori)} / ${escapeHTML(data.nama_layanan)}</div></div>
                        <div class="mt-2"><small class="text-muted">Merek</small><div>${escapeHTML(data.merek)}</div></div>
                    </div>
                    <div class="col-md-6">
                        <h5>${adalahMobil ? "Rute & Tanggal Sewa" : "Rute & Jadwal"}</h5>
                        <div><small class="text-muted">Rute</small><div>${rute}</div></div>
                        <div class="mt-2"><small class="text-muted">Penjemputan</small><div>${escapeHTML(data.lokasi_penjemputan)}</div></div>
                        <div class="mt-2"><small class="text-muted">Pengembalian</small><div>${escapeHTML(data.lokasi_pengembalian)}</div></div>
                        <div class="mt-2"><small class="text-muted">Tujuan</small><div>${escapeHTML(data.tujuan)}</div></div>
                        ${jadwal}
                    </div>
                    <div class="col-md-6">
                        <h5>${adalahMobil ? "Sewa" : "Kursi"} &amp; Pembayaran</h5>
                        ${kursiAtauJenis}
                        <div class="mt-2"><small class="text-muted">Metode Pembayaran</small><div>${escapeHTML(metode)}</div></div>
                        <div class="mt-2"><small class="text-muted">Status Pembayaran Terakhir</small><div>${statusBadge(pembayaran?.status_pembayaran || data.status_pembayaran)}</div></div>
                    </div>
                </div>
                <div class="mt-4 border-top pt-4">
                    <h5>Rincian Biaya</h5>
                    ${rincianBiaya}
                    <div class="d-flex justify-content-between mt-2"><span>Subtotal</span><strong>${formatRupiah(subtotal)}</strong></div>
                    <div class="d-flex justify-content-between mt-3 border-top pt-3 fs-5"><span>Total Tagihan</span><strong class="text-primary">${formatRupiah(data.total_harga)}</strong></div>
                </div>
            </div>
        </div>
    `;
    invoice.hidden = false;
}

async function muatTiket() {
    const kodePemesanan = sessionStorage.getItem("kode_pemesanan");
    const verifikasi = sessionStorage.getItem("verifikasi_pemesanan");
    if (!kodePemesanan || !verifikasi) {
        pesan.innerHTML = `
            <div class="alert alert-warning">Data pemesanan tidak ditemukan.</div>
            <a href="cek.html" class="btn btn-primary mb-4">Ke Halaman Cek Pemesanan</a>
        `;
        btnCetak.hidden = true;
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
        renderInvoice(hasil.data);
    } catch (error) {
        tampilkanPesan(pesan, "danger", error.message);
        btnCetak.hidden = true;
    }
}

btnCetak.addEventListener("click", () => window.print());
muatTiket();