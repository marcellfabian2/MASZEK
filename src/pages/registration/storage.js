//A regisztrált felhasználók tárolása a böngészőben (localStorage, "maszek_felhasznalok")
//Ha a localStorage nem elérhető (pl. privát mód), memóriában tartja őket az oldal bezárásáig
const STORAGE_KEY = "maszek_felhasznalok";

let memoryUsers = [];
//Betölti a felhasználók listáját (hiba esetén a memóriabeli listát adja)
export function loadUsers() {
    try {
        const list = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(list) ? list : memoryUsers;
    } catch (e) { return memoryUsers; }
}
//Elmenti a listát
export function saveUsers(list) {
    memoryUsers = list;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
}
//Felhasználó keresése felhasználónév alapján (kis/nagybetű és szóköz nem számít)
export function findUser(name) {
    const n = String(name).trim().toLowerCase();
    return loadUsers().find(function (u) { return String(u.f_nev || "").toLowerCase() === n; });
}
