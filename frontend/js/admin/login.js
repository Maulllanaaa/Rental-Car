document.addEventListener("DOMContentLoaded", () => {
    AdminAuth.redirectIfAuthenticated();

    const form = document.getElementById("formLogin");
    const pesan = document.getElementById("pesanLogin");
    const tombol = document.getElementById("tombolLogin");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (!email || !password) {
            tampilkanPesan(pesan, "danger", "Email dan password wajib diisi.");
            return;
        }

        tombol.disabled = true;
        tombol.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Masuk...';
        tampilkanPesan(pesan, "info", "Memproses login...");

        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.pesan || data.error || "Login gagal");
            }

            if (!data.token) {
                throw new Error("Token login tidak diterima");
            }

            AdminAuth.setSession(data.token, data.admin);
            window.location.replace("dashboard.html");
        } catch (error) {
            tampilkanPesan(pesan, "danger", error.message || "Tidak dapat terhubung ke server.");
        } finally {
            tombol.disabled = false;
            tombol.innerHTML = '<i class="bi bi-box-arrow-in-right me-2"></i>Masuk';
        }
    });
});
