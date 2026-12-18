//A fiókok a szerveren (adatbázisban) élnek, az API-n keresztül érhetők el. Az API címe a public/assets/script/api-config.js fájlban állítható.
export const API = String(window.MASZEK_API_URL || "http://localhost:5080").replace(/\/+$/, "");
export const TOKEN_KEY = "maszek_token";
export const APP_URL = "app/index.html";

//A szerver által már foglaltnak jelzett felhasználónevek (a regisztrációnál a foglaltság jelzéséhez)
const takenNames = new Set();
export function markTaken(name) {
    takenNames.add(String(name).trim().toLowerCase());
}
export function findUser(name) {
    return takenNames.has(String(name).trim().toLowerCase());
}

//POST kérés az API-nak; hálózati hiba esetén is egységes választ ad ({ ok, status, data })
export async function api(path, body) {
    try {
        const r = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        let data = {};
        try {
            data = await r.json();
        } catch (e) {
            data = {};
        }
        return { ok: r.ok, status: r.status, data: data };
    } catch (e) {
        return { ok: false, status: 0, data: { hiba: "halozat", uzenet: "A szerver jelenleg nem érhető el. Kérjük, próbáld újra egy kicsit később." } };
    }
}