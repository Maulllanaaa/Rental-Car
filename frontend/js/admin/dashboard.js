(function () {
    const pesanDashboard = document.getElementById("pesanDashboard");
    const daftarTransaksi = document.getElementById("daftarTransaksi");

    function tampilkanErrorPesan(teks) {
        tampilkanPesan(pesanDashboard, "danger", teks);
    }

    function tampilkanStatistik(statistik) {
        document.querySelectorAll("[data-stat]").forEach((elemen) => {
            const key = elemen.dataset.stat;
            const value = statistik[key];

            if (key === "total_pendapatan") {
                elemen.textContent = formatRupiah(value);
            } else {
                elemen.textContent = Number(value || 0).toLocaleString("id-ID");
            }
        });
    }

    function badgeStatus(status, jenis) {
        const text = String(status || "-");
        let className = "secondary";

        if (jenis === "pemesanan") {
            if (text === "menunggu") className = "warning";
            if (text === "dikonfirmasi") className = "primary";
            if (text === "selesai") className = "success";
            if (text === "ditolak" || text === "dibatalkan") className = "danger";
        } else {
            if (text === "lunas") className = "success";
            if (text === "menunggu_verifikasi") className = "warning";
            if (text === "ditolak") className = "danger";
            if (text === "belum_bayar") className = "secondary";
        }

        return `<span class="badge text-bg-${className}">${escapeHTML(text)}</span>`;
    }

    function tampilkanTransaksi(transaksi) {
        if (!Array.isArray(transaksi) || transaksi.length === 0) {
            daftarTransaksi.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted py-4">Belum ada transaksi.</td>
                </tr>
            `;
            return;
        }

        daftarTransaksi.innerHTML = transaksi.map((item) => `
            <tr>
                <td class="fw-semibold"><a href="pemesanan-detail.html?id=${encodeURIComponent(item.id_pemesanan)}">${escapeHTML(item.kode_pemesanan)}</a></td>
                <td>${escapeHTML(item.nama_pelanggan)}</td>
                <td>${escapeHTML(item.nama_kendaraan)}</td>
                <td>${formatRupiah(item.total_harga)}</td>
                <td>${badgeStatus(item.status_pemesanan, "pemesanan")}</td>
                <td>${badgeStatus(item.status_pembayaran, "pembayaran")}</td>
                <td>${formatTanggal(item.dibuat_pada)}</td>
            </tr>
        `).join("");
    }

    async function muatDashboard() {
        try {
            const response = await AdminAuth.apiFetch("/admin/dashboard");
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.pesan || "Gagal mengambil data dashboard");
            }

            tampilkanStatistik(data.statistik || {});
            tampilkanTransaksi(data.transaksi_terbaru);
        } catch (error) {
            tampilkanErrorPesan(error.message || "Gagal memuat dashboard.");
        }
    }

    document.addEventListener("DOMContentLoaded", muatDashboard);
})();
