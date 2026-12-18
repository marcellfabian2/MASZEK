export const TOKEN_KEY = "maszek_token";

const base = () => String(window.MASZEK_API_URL || "http://localhost:5080").replace(/\/+$/, "");

export class ApiError extends Error {
    constructor(status, kod, message, extra) {
        super(message);
        this.status = status;
        this.kod = kod;
        this.extra = extra;
    }
}

export const getToken = () => {
    try {
        return localStorage.getItem(TOKEN_KEY) || "";
    } catch (e) {
        return "";
    }
};
export const clearToken = () => {
    try {
        localStorage.removeItem(TOKEN_KEY);
    } catch (e) { }
};

export function logout() {
    clearToken();
    window.location.href = "../index.html";
}

export async function api(method, path, body) {
    const token = getToken();
    let res;
    try {
        res = await fetch(base() + path, {
            method,
            headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    }
    catch (e) {
        throw new ApiError(0, "halozat", "A szerver jelenleg nem érhető el. Kérjük, próbáld újra egy kicsit később.");
    }
    let data = null;
    try {
        data = await res.json();
    }
    catch (e) { }
    if (!res.ok) {
        throw new ApiError(res.status, data && data.hiba, (data && data.uzenet) || "Váratlan hiba történt.", data && data.extra);
    }
    return data;
}