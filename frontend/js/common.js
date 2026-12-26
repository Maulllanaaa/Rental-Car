const API_URL = "http://localhost:5000/api";
const UPLOADS_URL = "http://localhost:5000/uploads/kendaraan";
const DEFAULT_KENDARAAN = "assets/img/default-kendaraan.svg";

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];
    });
}

function formatRupiah(angka) {
    return "Rp " + Number(angka || 0).toLocaleString("id-ID");
}

function formatTanggal(tanggal) {
    if (!tanggal) {
        return "-";
    }

    function formatTanggalSewa(tanggal) {
        if (!tanggal) {
            return "-";
        }
        const tanggalSaja = String(tanggal).slice(0, 10);
        return new Date(`${tanggalSaja}T00:00:00`).toLocaleDateString("id-ID", {
            dateStyle: "long"
        });
    }
    return new Date(tanggal).toLocaleString("id-ID", {
        dateStyle: "long",
        timeStyle: "short"
    });
}

function formatTanggalInput(tanggal) {
    const waktu = new Date(tanggal);
    const tahun = waktu.getFullYear();
    const bulan = String(waktu.getMonth() + 1).padStart(2, "0");
    const hari = String(waktu.getDate()).padStart(2, "0");
    return `${tahun}-${bulan}-${hari}`;
}

function getGambarKendaraan(namaFile) {
    if (!namaFile) {
        return DEFAULT_KENDARAAN;
    }
    return `${UPLOADS_URL}/${encodeURIComponent(namaFile)}`;
}

function tampilkanPesan(elemen, tipe, teks) {
    if (!elemen) {
        return;
    }
    elemen.innerHTML = `
        <div class="alert alert-${escapeHTML(tipe)} mb-3">
            ${escapeHTML(teks)}
        </div>
    `;
}
