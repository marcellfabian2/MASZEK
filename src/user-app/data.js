export const TRADES = [
    { id: "villany", label: "Villanyszerelés", icon: "M13 2L4 14h7l-1 8 9-12h-7z", base: 42000 },
    { id: "viz", label: "Vízvezeték", icon: "M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z", base: 38000 },
    { id: "festes", label: "Festés-mázolás", icon: "M4 4h13v6H4zM17 7h3v6h-9v3M11 16v5", base: 2800 },
    { id: "kom", label: "Kőművesmunka", icon: "M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6", base: 9000 },
    { id: "klima", label: "Klímaszerelés", icon: "M3 6h18v7H3zM7 17v3M12 17v3M17 17v3", base: 65000 },
    { id: "takaritas", label: "Takarítás", icon: "M5 21l4-12M9 9l6 3M14 4l6 8-5 3", base: 18000 },
    { id: "tanar", label: "Magántanár", icon: "M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5", base: 6000 }
];

export const tradeById = (id) => TRADES.find((t) => t.id === id) || TRADES[0];
export const dayDiff = (isoStr) => Math.round((fromIso(isoStr) - fromIso(todayIso())) / 86400000);

export const MASTERS = [];
export function setMasters(list) {
    MASTERS.length = 0;
    MASTERS.push(...list);
}

const GENERIC_ICON = "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z";
const norm = (v) => String(v || "").toLowerCase();

export function tradeIdFor(name, price) {
    const n = norm(name);
    let t = TRADES.find((x) => norm(x.label) === n) || TRADES.find((x) => n.length >= 5 && n.startsWith(norm(x.label).slice(0, 5)));
    if (!t) {
        t = { id: `sz-${n.replace(/[^a-z0-9]+/g, "-")}`, label: name, icon: GENERIC_ICON, base: price || 0 };
        TRADES.push(t);
    }
    return t.id;
}
const NO_MASTER = { id: "?", name: "Ismeretlen mester", trade: "villany", city: "", distance: 0, rating: 0, reviews: 0, jobs: 0, response: null, exp: 0, price: 0, hourly: 0, bio: "", tags: [], slots: [], phone: "" };
export const masterById = (id) => MASTERS.find((m) => m.id === id) || NO_MASTER;

export const cityOf = (addr) => {
    if (!addr) {
        return "";
    }
    const m = String(addr).match(/^\s*(?:\d{4}\s+)?([^,]+)/);
    return m ? m[1].trim() : "";
};

export const DOW_LONG = ["vasárnap", "hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat"];
export const DOW_SHORT = ["V", "H", "K", "Sze", "Cs", "P", "Szo"];
export const DOW_3 = ["VAS", "HÉT", "KED", "SZE", "CSÜT", "PÉN", "SZO"];
export const MONTHS = ["január", "február", "március", "április", "május", "június", "július", "augusztus", "szeptember", "október", "november", "december"];

export const pad = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromIso = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
};
export const addDays = (d, n) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
};
export const todayIso = () => iso(new Date());
export const isoPlus = (n) => iso(addDays(new Date(), n));

export const fmtFt = (n) => `${Math.round(n).toLocaleString("hu-HU").replace(/ /g, " ")} Ft`;
export const fmtNum = (n) => Math.round(n).toLocaleString("hu-HU").replace(/ /g, " ");

export function slotLabel(offset, time) {
    if (offset === 0) {
        return `Ma ${time}`;
    }
    if (offset === 1) {
        return `Holnap ${time}`;
    }
    const d = addDays(new Date(), offset);
    return `${DOW_SHORT[d.getDay()]} ${d.getDate()}. ${time}`;
}

export function dateLabel(isoStr) {
    const d = fromIso(isoStr);
    const diff = Math.round((d - fromIso(todayIso())) / 86400000);
    if (diff === 0) {
        return "Ma";
    }
    if (diff === 1) {
        return "Holnap";
    }
    if (diff === -1) {
        return "Tegnap";
    }
    return `${MONTHS[d.getMonth()].slice(0, 3)}. ${d.getDate()}.`;
}

export function timeAgo(ts) {
    const s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 60) {
        return "most";
    }
    if (s < 3600) {
        return `${Math.floor(s / 60)} perce`;
    }
    if (s < 86400) {
        return `${Math.floor(s / 3600)} órája`;
    }
    return `${Math.floor(s / 86400)} napja`;
}

export function responseLabel(min) {
    if (!min) {
        return "–";
    }
    if (min < 60) {
        return `~${min} perc`;
    }
    return `~${Math.round(min / 60)} óra`;
}

export const initials = (name) => (name || "").trim().split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "?";

export const POPULAR = [
    { id: "villany", count: 48 }, { id: "viz", count: 37 }, { id: "festes", count: 52 },
    { id: "kom", count: 29 }, { id: "klima", count: 21 }, { id: "takaritas", count: 64 }
];

export function estimate(tradeId, area) {
    const t = tradeById(tradeId);
    const a = Math.max(1, Number(area) || 1);
    let low;
    let high;
    if (tradeId === "festes") {
        low = t.base * a * 0.85;
        high = t.base * a * 1.2;
    }
    else if (tradeId === "kom") {
        low = t.base * a * 0.8;
        high = t.base * a * 1.3;
    }
    else if (tradeId === "takaritas") {
        low = t.base * (0.7 + a / 80);
        high = t.base * (1.1 + a / 60);
    }
    else {
        low = t.base * (0.8 + a / 60);
        high = t.base * (1.2 + a / 40);
    }
    const r = (n) => Math.round(n / 1000) * 1000;
    return [r(low), r(high)];
}