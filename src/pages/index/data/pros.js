export const PROS = [
    { n: "Szabó Gergely", t: "Villanyszerelés", k: "villanyszerelő villany", c: "Budapest", r: 4.9, j: 126, p: "25 000 Ft / kiállás" },
    { n: "Tóth Bence", t: "Villanyszerelés", k: "villanyszerelő villany", c: "Debrecen", r: 4.8, j: 84, p: "24 000 Ft / kiállás" },
    { n: "Kiss Dávid", t: "Vízvezeték", k: "vízvezeték-szerelő víz csap", c: "Szeged", r: 4.9, j: 97, p: "30 000 Ft / pont" },
    { n: "Horváth Péter", t: "Vízvezeték", k: "vízvezeték-szerelő víz csap", c: "Győr", r: 4.7, j: 61, p: "28 000 Ft / pont" },
    { n: "Varga Zsolt", t: "Festés", k: "festő mázoló tapéta", c: "Szombathely", r: 5.0, j: 143, p: "15 000 Ft / m²" },
    { n: "Molnár Ádám", t: "Festés", k: "festő mázoló tapéta", c: "Pécs", r: 4.8, j: 72, p: "14 500 Ft / m²" },
    { n: "Nagy László", t: "Kőművesmunka", k: "kőműves vakolás", c: "Miskolc", r: 4.7, j: 58, p: "12 000 Ft / m²" },
    { n: "Farkas Imre", t: "Burkolás", k: "burkoló csempe járólap", c: "Kecskemét", r: 4.9, j: 88, p: "9 500 Ft / m²" },
    { n: "Balogh Márton", t: "Asztalos", k: "asztalos bútor", c: "Veszprém", r: 4.8, j: 49, p: "8 000 Ft / óra" },
    { n: "Papp Tamás", t: "Fűtésszerelés", k: "fűtésszerelő kazán radiátor", c: "Székesfehérvár", r: 4.6, j: 41, p: "18 000 Ft / radiátor" },
    { n: "Takács Norbert", t: "Klímaszerelés", k: "klímaszerelő klíma", c: "Budapest", r: 4.9, j: 112, p: "45 000 Ft / db" },
    { n: "Juhász Attila", t: "Tetőfedés", k: "tetőfedő tető", c: "Zalaegerszeg", r: 4.7, j: 37, p: "11 000 Ft / m²" },
    { n: "Simon Roland", t: "Nyílászárók", k: "ablak ajtó redőny", c: "Nyíregyháza", r: 4.8, j: 63, p: "22 000 Ft / db" },
    { n: "Lakatos Gábor", t: "Lakatos, zárszerelő", k: "lakatos zár zárszerelő", c: "Budapest", r: 4.9, j: 154, p: "18 000 Ft / kiállás" },
    { n: "Mészáros Viktor", t: "Kertészet", k: "kertész kert fűnyírás", c: "Eger", r: 4.8, j: 76, p: "3 500 Ft / m²" },
    { n: "Oláh Katalin", t: "Takarítás", k: "takarító takarítás", c: "Budapest", r: 5.0, j: 201, p: "4 500 Ft / óra" },
    { n: "Fehér Zoltán", t: "Költöztetés", k: "költöztető szállítás", c: "Szolnok", r: 4.6, j: 55, p: "9 000 Ft / óra" },
    { n: "Kovács Anna", t: "Magántanár", k: "tanár korrepetálás matematika", c: "Szombathely", r: 5.0, j: 168, p: "6 000 Ft / óra" },
    { n: "Németh Eszter", t: "Nyelvoktatás", k: "nyelvtanár angol német", c: "Budapest", r: 4.9, j: 132, p: "6 500 Ft / óra" },
    { n: "Gál Boglárka", t: "Zenetanár", k: "zene zongora gitár", c: "Pécs", r: 4.8, j: 47, p: "5 500 Ft / óra" },
    { n: "Sípos Máté", t: "Számítástechnika", k: "informatikus számítógép laptop", c: "Debrecen", r: 4.8, j: 119, p: "8 000 Ft / óra" },
    { n: "Bíró Krisztián", t: "Autószerelés", k: "autószerelő autó szerviz", c: "Győr", r: 4.7, j: 93, p: "12 000 Ft / óra" },
    { n: "Szűcs Dóra", t: "Fotózás", k: "fotós fotó", c: "Budapest", r: 4.9, j: 66, p: "40 000 Ft / alkalom" },
    { n: "Pál Renáta", t: "Fodrász, kozmetikus", k: "fodrász kozmetikus haj", c: "Szeged", r: 4.8, j: 109, p: "9 000 Ft / alkalom" },
    { n: "Rácz Sándor", t: "Barkács, kisjavítás", k: "barkács szerelő javítás", c: "Kaposvár", r: 4.7, j: 138, p: "7 000 Ft / óra" },
    { n: "Vincze Lajos", t: "Szárazépítés", k: "gipszkarton álmennyezet", c: "Tatabánya", r: 4.8, j: 52, p: "7 500 Ft / m²" }
];

export function norm(v) {
    return String(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
        .replace(/ő/g, "o").replace(/ű/g, "u");
}
export function stem(t) {
    if (t.length >= 7) {
        return t.slice(0, -2);
    }
    if (t.length >= 4) {
        return t.slice(0, -1);
    }
    return t;
}
export function initials(name) {
    return name.split(" ").map(function (w) {
        return w.charAt(0);
    }).slice(0, 2).join("");
}
export function stars(r) {
    return "★ " + r.toFixed(1).replace(".", ",");
}

PROS.forEach(function (p) {
    p.hay = norm([p.n, p.t, p.k, p.c].join(" "));
});

export function searchPros(q) {
    const tokens = norm(q).split(/\s+/).filter(Boolean).map(stem);
    if (!tokens.length) {
        return [];
    }
    return PROS.filter(function (p) {
        return tokens.every(function (t) {
            return p.hay.indexOf(t) !== -1;
        });
    }).sort(function (a, b) {
        return b.r - a.r || b.j - a.j;
    });
}