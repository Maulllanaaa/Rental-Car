(function(){
    const sidebarContainer = document.querySelector("[data-admin-sidebar]");
    if(!sidebarContainer) return;
    sidebarContainer.innerHTML = `
        <aside class="admin-sidebar" id="adminSidebar">
            <a class="admin-sidebar-brand" href="dashboard.html">
                <i class="bi bi-car-front-fill fs-4 me-2"></i>
                <span class="fw-bold">Rental Admin</span>
            </a>
            <nav class="admin-sidebar-nav" aria-label="Navigasi admin">
                <a class="nav-link" href="dashboard.html" data-admin-nav="dashboard"><i class="bi bi-speedometer2"></i><span>Dashboard</span></a>
                <a class="nav-link" href="pemesanan.html" data-admin-nav="pemesanan"><i class="bi bi-receipt-cutoff"></i><span>Pemesanan</span></a>
                <a class="nav-link" href="pembayaran.html" data-admin-nav="pembayaran"><i class="bi bi-wallet2"></i><span>Pembayaran</span></a>
                <a class="nav-link" href="kendaraan.html" data-admin-nav="kendaraan"><i class="bi bi-car-front"></i><span>Kendaraan</span></a>
                <a class="nav-link" href="kategori.html" data-admin-nav="kategori"><i class="bi bi-tags"></i><span>Kategori</span></a>
                <a class="nav-link" href="layanan.html" data-admin-nav="layanan"><i class="bi bi-briefcase"></i><span>Layanan</span></a>
                <a class="nav-link" href="fasilitas.html" data-admin-nav="fasilitas"><i class="bi bi-stars"></i><span>Fasilitas</span></a>
                <a class="nav-link" href="rute.html" data-admin-nav="rute"><i class="bi bi-signpost-2"></i><span>Rute</span></a>
                <a class="nav-link" href="jadwal.html" data-admin-nav="jadwal"><i class="bi bi-calendar-event"></i><span>Jadwal</span></a>
                <a class="nav-link" href="kursi.html" data-admin-nav="kursi"><i class="bi bi-grid-3x3-gap"></i><span>Kursi Bus</span></a>
                <a class="nav-link" href="pelanggan.html" data-admin-nav="pelanggan"><i class="bi bi-people"></i><span>Pelanggan</span></a>
                <a class="nav-link" href="laporan.html" data-admin-nav="laporan"><i class="bi bi-bar-chart-line"></i><span>Laporan</span></a>
                <a class="nav-link" href="whatsapp.html" data-admin-nav="whatsapp"><i class="bi bi-whatsapp"></i><span>Template WA</span></a>
                <button type="button" class="nav-link border-0 bg-transparent w-100 text-start" id="tombolLogout">
                    <i class="bi bi-box-arrow-right"></i><span>Logout</span>
                </button>
            </nav>
        </aside>`;
    const page = document.body.dataset.adminPage;
    const activeLink = sidebarContainer.querySelector(`[data-admin-nav="${page}"]`);
    if(activeLink) activeLink.classList.add("active");
    const admin = AdminAuth.getAdmin();
    const namaAdmin = document.getElementById("namaAdminTopbar");
    if(namaAdmin) namaAdmin.textContent = admin?.nama_admin || admin?.email || "Administrator";
    const tombolSidebar = document.getElementById("tombolSidebar");
    const sidebar = document.getElementById("adminSidebar");
    if(tombolSidebar && sidebar){
        tombolSidebar.addEventListener("click", ()=> sidebar.classList.toggle("show"));
    }
    const tombolLogout = document.getElementById("tombolLogout");
    if(tombolLogout) tombolLogout.addEventListener("click", ()=> AdminAuth.redirectToLogin());
    document.addEventListener("click", (event)=>{
        if(window.innerWidth < 992 && sidebar && sidebar.classList.contains("show") && !sidebar.contains(event.target) && tombolSidebar && !tombolSidebar.contains(event.target)){
            sidebar.classList.remove("show");
        }
    });
})();