function normalisasiNomorWa(nomor) {
    let hasil = String(nomor || "").replace(/\D/g, "");
    if (hasil.startsWith("62")) {
        hasil = "0" + hasil.slice(2);
    } else if (hasil.startsWith("8")) {
        hasil = "0" + hasil;
    }
    return hasil;
}

module.exports = normalisasiNomorWa;
