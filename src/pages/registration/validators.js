//Az űrlapmezők ellenőrző (check...) és formázó (...Format) függvényei
//A check függvények { ok, err } vagy { ok, warn } jellegű eredményt adnak hibaüzenettel
//A formázók gépelés közben / elhagyáskor szebbre alakítják a beírt szöveget (név, telefon, e-mail...)
import { findUser } from "./storage.js";

const MIN_AGE = 18;

//Magyar szövegjavítás: felesleges szóközök és az ő/ű nyomtatott változatainak cseréje
function fixHu(v) {
    return String(v)
        .normalize("NFC")
        .replace(/õ/g, "ő").replace(/Õ/g, "Ő").replace(/û/g, "ű").replace(/Û/g, "Ű")
        .replace(/[‘’ʼ´`]/g, "'")
        .replace(/[‐-―−]/g, "-");
}
//Szöveg tisztítása: szóközök összevonása, szélek levágása
export function cleanText(v) {
    return fixHu(v).replace(/[  -​ ]/g, " ").replace(/\s+/g, " ").trim();
}
//Ékezetek eltávolítása (összehasonlításhoz)
export function stripAccents(v) {
    return v.normalize("NFD").replace(/[̀-ͯ]/g, "");
}
//Két szó szerkesztési távolsága (elgépelés-felismeréshez, pl. gmial.com)
function levenshtein(a, b) {
    const dp = [];
    for (let i = 0; i <= a.length; i++) {
        dp[i] = [i];
    }
    for (let j = 1; j <= b.length; j++) {
        dp[0][j] = j;
    }
    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
    }
    return dp[a.length][b.length];
}

//A névben megengedett titulusok és előtagok (dr., prof., id., ifj. ...)
const TITLE_RE = /^(dr|prof|ifj|id|özv|néhai)\.?$/i;
const PARTICLES = ["von", "van", "de", "di", "da", "del", "der", "den", "la", "le", "du", "zu", "af", "al", "el", "bin", "ibn", "ben", "dos", "das"];
const NAME_WORD_RE = /^\p{Lu}\p{Ll}*(?:[-"]\p{Lu}\p{Ll}*)*$/u;
const INITIAL_RE = /^\p{Lu}\.$/u;

//Teljes név ellenőrzése: legalább két szó, nagybetűs, értelmes névrészek, titulusok engedve
export function checkFullName(v) {
    if (!v) {
        return "Add meg a teljes neved.";
    }
    if (v.length > 80) {
        return "A név legfeljebb 80 karakter lehet.";
    }
    if (/\d/.test(v)) {
        return "A név nem tartalmazhat számot.";
    }
    if (/[^\p{L}\p{M}\-". ]/u.test(v)) {
        return "Csak betűket használj (szóköz, kötőjel és pont megengedett).";
    }
    if (/(.)\1{3,}/iu.test(v)) {
        return "Ez nem tűnik valódi névnek – ellenőrizd az írásmódot.";
    }
    const tokens = v.split(" ").filter(Boolean);
    let i = 0;
    while (i < tokens.length - 1 && TITLE_RE.test(tokens[i])) {
        i++;
    }
    const words = tokens.slice(i);
    const real = words.filter(function (w) {
        return !INITIAL_RE.test(w) && PARTICLES.indexOf(w) === -1;
    });
    if (real.length < 2) {
        return "Add meg a vezeték- és a keresztneved is (pl. Kovács Péter).";
    }
    for (let k = 0; k < words.length; k++) {
        const w = words[k];
        if (INITIAL_RE.test(w)) {
            continue;
        }
        if (PARTICLES.indexOf(w) !== -1 && k > 0 && k < words.length - 1) {
            continue;
        }
        if (w.length > 25) {
            return "Egy névrész legfeljebb 25 karakter lehet.";
        }
        if (w.length < 2) {
            return "Egy névrész legalább 2 betűs legyen.";
        }
        if (!/^\p{Lu}/u.test(w)) {
            return "Minden névrész nagybetűvel kezdődjön (pl. Kovács Péter).";
        }
        if (!NAME_WORD_RE.test(w)) {
            return "Csak a névrészek első betűje lehet nagybetű (pl. Nagy-Kovács Éva).";
        }
    }
    return "";
}

//Életkor kiszámítása ÉÉÉÉ-HH-NN dátumból
function ageFromISO(iso) {
    const p = iso.split("-").map(Number);
    const t = new Date();
    let age = t.getFullYear() - p[0];
    const m = t.getMonth() + 1;
    if (m < p[1] || (m === p[1] && t.getDate() < p[2])) {
        age--;
    }
    return age;
}
//Születési dátum ellenőrzése: létező, nem jövőbeli, legalább 18 éves, nem irreálisan régi
export function checkBirth(v) {
    if (!v) {
        return "Add meg a születési dátumodat.";
    }
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m) {
        return "Kérlek, valós dátumot adj meg.";
    }
    const y = +m[1], mo = +m[2], da = +m[3];
    const d = new Date(y, mo - 1, da);
    if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) {
        return "Ez a dátum nem létezik (pl. február 30.).";
    }
    if (d > new Date()) {
        return "A dátum nem lehet a jövőben.";
    }
    const age = ageFromISO(v);
    if (y < 1900 || age > 120) {
        return "Kérlek, valós születési dátumot adj meg.";
    }
    if (age < MIN_AGE) {
        return "A regisztrációhoz legalább " + MIN_AGE + " évesnek kell lenned.";
    }
    return "";
}

//A város és az utca/házszám alakja
const CITY_RE = /^\p{Lu}[\p{L}.\- ]*$/u;
const STREET_RE = /^\p{Lu}[\p{L}.\-" ]*\s\d+(?:[\/-][0-9A-Za-z]+)?[A-Za-z]?\.?(?:[,\s]+[\p{L}0-9.\/\- ]+)?$/u;
//Lakcím ellenőrzése: irányítószám, város, utca és házszám (emelet/ajtó opcionális)
export function checkAddress(v) {
    if (!v) {
        return "Add meg a lakcímedet.";
    }
    const zm = /^(\d+)\s*(.*)$/.exec(v);
    if (!zm) {
        return "Az irányítószámmal kezdd (4 számjegy), pl. 9700 Szombathely, Király utca 10.";
    }
    const zip = zm[1], rest = zm[2];
    if (zip.length < 4) {
        return "Az irányítószám 4 számjegyű.";
    }
    if (zip.length > 4) {
        return "Az irányítószám csak 4 számjegy lehet.";
    }
    if (+zip < 1011) {
        return "Ilyen irányítószám nincs (1011 és 9999 között van).";
    }
    if (!rest) {
        return "Az irányítószám után add meg a település nevét.";
    }
    const parts = rest.split(",");
    const city = parts[0].trim();
    if (!/^\p{Lu}/u.test(city)) {
        return "A településnév nagybetűvel kezdődjön (pl. Szombathely).";
    }
    if (parts.length === 1 && /\d/.test(city)) {
        return "Vesszővel válaszd el a települést az utcától (pl. 9700 Szombathely, Király utca 10.).";
    }
    if (!CITY_RE.test(city)) {
        return "A településnév csak betűket tartalmazhat.";
    }
    const street = parts.slice(1).join(",").trim();
    if (!street) {
        return "Vesszővel elválasztva add meg az utcát és a házszámot (pl. 9700 Szombathely, Király utca 10.).";
    }
    if (!/^\p{Lu}/u.test(street)) {
        return "Az utcanév nagybetűvel kezdődjön (pl. Király utca 10.).";
    }
    if (!/\d/.test(street)) {
        return "A házszámot is add meg (pl. Király utca 10.).";
    }
    if (!STREET_RE.test(street)) {
        return "Az utca és a házszám formátuma nem megfelelő. Példa: Király utca 10. vagy Fő tér 3/A.";
    }
    return "";
}

//Érvényes magyar mobil előhívók és vezetékes körzetszámok
const MOBILE_PREFIXES = ["20", "30", "31", "50", "70"];
const LANDLINE_AREAS = ["22", "23", "24", "25", "26", "27", "28", "29", "32", "33", "34", "35", "36", "37", "38", "42", "44", "45", "46", "47", "48", "49", "52", "53", "54", "55", "56", "57", "59", "62", "63", "66", "68", "69", "72", "73", "74", "75", "76", "77", "78", "79", "82", "83", "84", "85", "87", "88", "89", "92", "93", "94", "95", "96", "99"];
//A hazai szám hossza az országkód / 06 nélkül
export function nationalLength(d) {
    if (d.charAt(0) === "1") {
        return 8;
    }
    return MOBILE_PREFIXES.indexOf(d.slice(0, 2)) !== -1 ? 9 : 8;
}
//Telefonszám ellenőrzése magyar szabályok szerint (+36 / 06, mobil vagy vezetékes)
export function checkPhone(v) {
    if (!v) {
        return "Add meg a telefonszámodat.";
    }
    if (!/^\+36/.test(v)) {
        return "A számot +36-tal kezdd (pl. +36 20 123 4567).";
    }
    const d = v.replace(/\D/g, "").slice(2);
    if (!d) {
        return "Írd be a számot a +36 után.";
    }
    if (d.charAt(0) === "0") {
        return "Az előhívó nem kezdődhet 0-val – a 06 helyett elég a +36.";
    }
    const isBp = d.charAt(0) === "1";
    const pre = d.slice(0, 2);
    if (!isBp && d.length >= 2 && MOBILE_PREFIXES.indexOf(pre) === -1 && LANDLINE_AREAS.indexOf(pre) === -1) {
        return "Ismeretlen előhívó. Mobil: 20, 30, 31, 50, 70 – vezetékes: pl. 1 (Budapest), 22, 94.";
    }
    if (d.length < 2 && !isBp) {
        return "Még hiányzik néhány számjegy (pl. +36 20 123 4567).";
    }
    const need = nationalLength(d);
    if (d.length < need) {
        return "Még hiányzik " + (need - d.length) + " számjegy.";
    }
    if (d.length > need) {
        return "Túl sok számjegy – ennek a számnak " + need + " jegyűnek kell lennie.";
    }
    if (/^(\d)\1+$/.test(d.slice(isBp ? 1 : 2))) {
        return "Ez nem tűnik valódi telefonszámnak.";
    }
    return "";
}

//E-mail részek: helyi rész és domain-címke alakja, ismert domainek (elgépelés-javaslathoz)
const EMAIL_LOCAL_RE = /^[A-Za-z0-9!#$%&"*+\/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&"*+\/=?^_`{|}~-]+)*$/;
const DOMAIN_LABEL_RE = /^[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?$/u;
const KNOWN_DOMAINS = ["gmail.com", "freemail.hu", "citromail.hu", "t-online.hu", "hotmail.com", "outlook.com", "outlook.hu",
    "yahoo.com", "icloud.com", "indamail.hu", "vipmail.hu", "protonmail.com", "live.com", "mailbox.hu", "upcmail.hu",
    "invitel.hu", "vodafonemail.hu", "azet.hu", "gmx.com", "me.com", "msn.com", "freemail.com"];
//Hasonló ismert domain keresése ("Erre gondoltál: gmail.com?")
function suggestDomain(domain) {
    if (KNOWN_DOMAINS.indexOf(domain) !== -1) {
        return "";
    }
    let best = "", bestD = 3;
    KNOWN_DOMAINS.forEach(function (k) {
        const dist = levenshtein(domain, k);
        if (dist < bestD) {
            bestD = dist;
            best = k;
        }
    });
    return bestD <= 2 && domain.length >= 6 ? best : "";
}
//E-mail cím ellenőrzése, elgépelt domain esetén javaslattal
export function checkEmail(v) {
    if (!v) {
        return "Add meg az e-mail címedet.";
    }
    if (/\s/.test(v)) {
        return "Az e-mail cím nem tartalmazhat szóközt.";
    }
    const at = v.indexOf("@");
    if (at === -1) {
        return "Az e-mail címben szerepelnie kell egy @ jelnek.";
    }
    if (at !== v.lastIndexOf("@")) {
        return "Csak egy @ jel lehet az e-mail címben.";
    }
    const local = v.slice(0, at), domain = v.slice(at + 1);
    if (!local) {
        return "A @ jel előtt add meg a címed első részét (pl. nev).";
    }
    if (!domain) {
        return "A @ jel után add meg a szolgáltatót (pl. gmail.com).";
    }
    if (v.length > 254 || local.length > 64) {
        return "Ez az e-mail cím túl hosszú.";
    }
    if (/[^\x00-\x7F]/.test(local)) {
        return "A @ előtti rész ékezet nélkül írandó (pl. " + stripAccents(local) + ").";
    }
    if (/^\.|\.$/.test(local)) {
        return "A cím eleje és vége nem lehet pont.";
    }
    if (/\.\./.test(local)) {
        return "Két pont nem állhat egymás mellett.";
    }
    if (!EMAIL_LOCAL_RE.test(local)) {
        return "A @ előtt nem megengedett karakter szerepel.";
    }
    if (domain.indexOf(".") === -1) {
        return "A szolgáltató neve után pont és végződés kell (pl. gmail.com).";
    }
    const labels = domain.split(".");
    if (labels.some(function (l) {
        return !l;
    })) {
        return "A szolgáltató neve után nem állhat üres rész vagy dupla pont.";
    }
    if (labels.some(function (l) {
        return l.length > 63 || !DOMAIN_LABEL_RE.test(l);
    })) {
        return "A szolgáltató neve nem megfelelő (pl. gmail.com).";
    }
    if (!/^\p{L}{2,}$/u.test(labels[labels.length - 1])) {
        return "A végződés legalább 2 betű legyen (pl. .hu, .com).";
    }
    const sug = suggestDomain(domain.toLowerCase());
    if (sug) {
        return { text: "Biztosan jó? Talán erre gondoltál: " + local + "@" + sug, warn: true };
    }
    return "";
}

//Nem engedélyezett (foglalt) felhasználónevek
const RESERVED_NAMES = ["admin", "administrator", "root", "maszek", "support", "info", "mester", "felhasznalo", "system", "null", "undefined", "test"];
//Felhasználónév ellenőrzése: hossz, megengedett karakterek, nem foglalt név
export function checkUsername(v) {
    if (!v) {
        return "Válassz egy felhasználónevet.";
    }
    if (/[áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/.test(v)) {
        return "Ékezet nélkül add meg (pl. " + stripAccents(v).toLowerCase() + ").";
    }
    if (v.length < 3) {
        return "Legalább 3 karakter legyen.";
    }
    if (v.length > 20) {
        return "Legfeljebb 20 karakter lehet.";
    }
    if (!/^[A-Za-z0-9._-]+$/.test(v)) {
        return "Csak betű, szám, pont, kötőjel és alsóvonás használható.";
    }
    if (/^[._-]|[._-]$/.test(v)) {
        return "Ne kezdődjön és ne végződjön ponttal, kötőjellel vagy alsóvonással.";
    }
    if (/[._-]{2}/.test(v)) {
        return "Két írásjel ne álljon egymás mellett.";
    }
    if (/^\d+$/.test(v)) {
        return "Legyen benne legalább egy betű.";
    }
    if (RESERVED_NAMES.indexOf(v.toLowerCase()) !== -1) {
        return "Ez a név le van foglalva, válassz másikat.";
    }
    if (findUser(v)) {
        return "Ez a felhasználónév már foglalt.";
    }
    return { text: "Szabad felhasználónév!" };
}

//A jelszó-szabályok ellenőrzői, a hiányzó szabályok magyar neve, tiltott gyakori szavak és sorozatok
export const PW_RULES = {
    hossz: function (v) {
        return v.length >= 8;
    },
    nagybetu: function (v) {
        return /\p{Lu}/u.test(v);
    },
    szam: function (v) {
        return /[0-9]/.test(v);
    },
    specialis: function (v) {
        return /[^\p{L}\p{N}\s]/u.test(v);
    }
};
export const PW_MISSING = { hossz: "legalább 8 karakter", nagybetu: "nagybetű", szam: "szám", specialis: "speciális karakter" };
const COMMON_WORDS = ["jelszo", "password", "qwerty", "qwertz", "asdf", "asdfgh", "maszek", "admin", "welcome", "letmein", "iloveyou",
    "budapest", "magyarorszag", "szia", "titok", "kutya", "macska", "foci", "alma", "abc", "test", "teszt", "login", "master"];
const SEQUENCES = ["0123456789", "abcdefghijklmnopqrstuvwxyz", "qwertzuiop", "asdfghjkl", "yxcvbnm", "qwertyuiop", "zyxwvutsrqponmlkjihgfedcba", "9876543210"];
//A jelszó legnagyobb gyengeségét adja vissza (ismétlődés, sorozat, gyakori szó)
export function pwIssue(v) {
    const base = stripAccents(v).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (COMMON_WORDS.indexOf(base.replace(/\d+$/, "")) !== -1 || /^(\d)\1*$/.test(base) || base === "12345678") {
        return "Ez a jelszó túl gyakori és könnyen kitalálható.";
    }
    if (/(.)\1{3,}/u.test(v)) {
        return "Ne ismételj ugyanazt a karaktert 4-nél többször egymás után.";
    }
    const low = stripAccents(v).toLowerCase();
    for (let i = 0; i < SEQUENCES.length; i++) {
        for (let k = 0; k + 5 <= SEQUENCES[i].length; k++) {
            if (low.indexOf(SEQUENCES[i].slice(k, k + 5)) !== -1) {
                return "Kerüld az egymás utáni karaktereket (pl. 12345, abcde, qwert).";
            }
        }
    }
    return "";
}
//Jelszó ellenőrzése: szabályok, gyenge minták, és nem hasonlíthat a felhasználónévre (getUsername)
export function checkPassword(v, getUsername) {
    if (!v) {
        return "Adj meg egy jelszót.";
    }
    if (/^\s|\s$/.test(v)) {
        return "A jelszó ne kezdődjön és ne végződjön szóközzel.";
    }
    const missing = Object.keys(PW_RULES).filter(function (k) {
        return !PW_RULES[k](v);
    });
    if (missing.length) {
        return "Még hiányzik: " + missing.map(function (k) {
            return PW_MISSING[k];
        }).join(", ") + ".";
    }
    if (v.length > 64) {
        return "A jelszó legfeljebb 64 karakter lehet.";
    }
    const uname = (getUsername ? getUsername() : "").toLowerCase();
    if (uname.length >= 3 && v.toLowerCase().indexOf(uname) !== -1) {
        return "A jelszó ne tartalmazza a felhasználónevedet.";
    }
    return pwIssue(v);
}

//Névszavak nagy kezdőbetűsítése (a kötőszavak és titulusok kivételével)
export function titleCaseName(v) {
    if (!v) {
        return v;
    }
    if (v !== v.toLowerCase() && v !== v.toUpperCase()) {
        return v;
    }
    return v.toLowerCase().split(" ").map(function (w, i) {
        if (i > 0 && PARTICLES.indexOf(w) !== -1) {
            return w;
        }
        return w.replace(/(^|[-"])(\p{Ll})/gu, function (m, sep, ch) {
            return sep + ch.toUpperCase();
        });
    }).join(" ");
}

//Telefonszám szép alakra hozása (pl. +36 30 123 4567)
export function formatPhone(raw) {
    const plus = raw.trim().charAt(0) === "+";
    let d = raw.replace(/\D/g, "");
    if (plus) {
        if (d.length <= 2 && "36".indexOf(d) === 0) {
            return "+" + d;
        }
        if (d.indexOf("36") === 0) {
            d = d.slice(2);
        }
    } else if (d.indexOf("0036") === 0) {
        d = d.slice(4);
    } else if (d.indexOf("06") === 0) {
        d = d.slice(2);
    } else if (d === "0" || d === "00" || d === "003") {
        return d;
    } else if (d.indexOf("36") === 0 && d.length >= 10) {
        d = d.slice(2);
    }
    d = d.slice(0, nationalLength(d));
    let parts;
    if (d.charAt(0) === "1") {
        parts = [d.slice(0, 1), d.slice(1, 4), d.slice(4, 8)];
    } else if (MOBILE_PREFIXES.indexOf(d.slice(0, 2)) !== -1) {
        parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 9)];
    } else {
        parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8)];
    }
    parts = parts.filter(Boolean);
    return "+36" + (parts.length ? " " + parts.join(" ") : " ");
}

//A jelszóerősség szintjeinek felirata
export const LEVEL_LABELS = ["Add meg a jelszavad", "Gyenge", "Közepes", "Jó", "Erős"];

//Formázók: a mezőre kapcsolva gépelés (input) / elhagyás (blur) közben átírják az értéket
export function nameFormat(el, when) {
    if (when !== "blur") {
        return;
    }
    el.value = titleCaseName(cleanText(el.value));
}
export function addressFormat(el, when) {
    if (when !== "blur") {
        return;
    }
    el.value = cleanText(el.value).replace(/\s*,\s*/g, ", ").replace(/,$/, "");
}
export function noSpaceFormat(el, when) {
    if (when === "input") {
        const pos = el.selectionStart, before = el.value;
        const cleaned = before.replace(/\s+/g, "");
        if (cleaned !== before) {
            el.value = cleaned;
            try {
                el.setSelectionRange(pos - 1, pos - 1);
            } catch (e) { }
        }
    }
}
export function emailFormat(el, when) {
    noSpaceFormat(el, when);
    if (when === "blur") {
        el.value = el.value.trim().toLowerCase();
    }
}
export function noteFormat(el, when) {
    if (when === "blur") {
        el.value = cleanText(el.value);
    }
}
export function phoneFormat(el, when) {
    if (!el.value) {
        return;
    }
    if (when === "input" && el.selectionStart !== el.value.length) {
        return;
    }
    const formatted = formatPhone(el.value);
    if (formatted !== el.value) {
        el.value = formatted;
    }
    if (when === "blur") {
        el.value = el.value.trim();
    }
}