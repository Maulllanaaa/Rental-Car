(function (global) {
    const TOKEN_KEY = "admin_token";
    const ADMIN_KEY = "admin_info";

    function getToken() {
        return localStorage.getItem(TOKEN_KEY);
    }

    function getAdmin() {
        const rawAdmin = localStorage.getItem(ADMIN_KEY);
        if (!rawAdmin) {
            return null;
        }

        try {
            return JSON.parse(rawAdmin);
        } catch (error) {
            localStorage.removeItem(ADMIN_KEY);
            return null;
        }
    }

    function setSession(token, admin) {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(ADMIN_KEY, JSON.stringify(admin || {}));
    }

    function clearSession() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(ADMIN_KEY);
    }

    function redirectToLogin() {
        clearSession();
        global.location.replace("login.html");
    }

    function guard() {
        if (!getToken()) {
            redirectToLogin();
            return false;
        }
        return true;
    }

    function redirectIfAuthenticated() {
        if (getToken()) {
            global.location.replace("dashboard.html");
        }
    }

    async function apiFetch(path, options = {}) {
        const token = getToken();
        if (!token) {
            redirectToLogin();
            throw new Error("Sesi admin tidak ditemukan");
        }

        const headers = new Headers(options.headers || {});
        headers.set("Authorization", `Bearer ${token}`);

        const response = await fetch(`${API_URL}${path}`, {
            ...options,
            headers
        });

        if (response.status === 401 || response.status === 403) {
            redirectToLogin();
            throw new Error("Sesi admin telah berakhir");
        }

        return response;
    }

    global.AdminAuth = {
        getToken,
        getAdmin,
        setSession,
        clearSession,
        guard,
        redirectIfAuthenticated,
        apiFetch,
        redirectToLogin
    };
})(window);
