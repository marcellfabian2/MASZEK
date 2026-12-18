import React from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError, clearToken, getToken, logout } from "./api.js";
import { setMasters, masterById, isoPlus, dayDiff, fmtFt, tradeById, tradeIdFor, initials, cityOf } from "./data.js";

let counter = 0;
const nid = (p = "x") => `${p}${Date.now().toString(36)}${(counter++).toString(36)}`;

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const localKey = (username) => `maszek_helyi_${username || "x"}`;
const readLocal = (username) => {
    try {
        return { settings: { email: true, push: true, sms: false, news: false }, cards: [], readIds: [], notifs: [], ...JSON.parse(localStorage.getItem(localKey(username))) };
    }
    catch (e) {
        return { settings: { email: true, push: true, sms: false, news: false }, cards: [], readIds: [], notifs: [] };
    }
};

function mapBootstrap(b, local) {
    (b.szakmak || []).forEach((s) => tradeIdFor(s.name, s.price));
    const masters = (b.masters || []).map((m) => ({
        ...m,
        trade: tradeIdFor(m.trade, m.price),
        tags: m.tags || [],
        slots: (m.slots || []).map(([d, t]) => [dayDiff(d), t]),
        hourly: 0, response: 0, invoice: false, warranty: false, instant: false
    }));
    setMasters(masters);

    const addresses = b.addresses || [];
    const def = addresses.find((a) => a.def) || addresses[0];
    const jobs = (b.jobs || []).map((j) => ({
        ...j,
        trade: tradeIdFor(j.tradeName || "Munka", 0),
        offers: (j.offers || []).map((o) => ({ ...o, offset: dayDiff(o.date), time: o.time }))
    }));

    const notifs = [...local.notifs];
    jobs.forEach((j) => {
        if (j.unread > 0) {
            const last = j.messages[j.messages.length - 1];
            notifs.push({ id: `uzenet-${j.id}-${last ? last.id : 0}`, text: `Új üzenet a ˝${j.title}˝ munkához.`, ts: last ? last.ts : j.createdAt, to: `/megbizasaim?j=${j.id}&chat=1` });
        }
        if (j.status === "open" && j.offers.length) {
            notifs.push({ id: `ajanlat-${j.id}-${j.offers.length}`, text: `${j.offers.length} ajánlat érkezett a ˝${j.title}˝ munkádra.`, ts: j.createdAt, to: `/megbizasaim?j=${j.id}` });
        }
    });
    notifs.sort((a, b) => b.ts - a.ts);

    return {
        tipus: b.tipus,
        user: { ...b.user, city: cityOf(def && def.addr) },
        wallet: b.wallet || { balance: 0, held: 0, tx: [] },
        favs: b.favs || [],
        cards: local.cards,
        addresses,
        jobs,
        reviews: b.reviews || [],
        events: b.events || [],
        notifs: notifs.slice(0, 40).map((n) => ({ ...n, read: local.readIds.includes(n.id) })),
        settings: local.settings,
        seenAt: Date.now()
    };
}

export function AppProvider({ children }) {
    const [state, setState] = useState(null);
    const [status, setStatus] = useState("loading");
    const [error, setError] = useState("");
    const [toasts, setToasts] = useState([]);
    const ref = useRef(null);
    const localRef = useRef(null);
    const lastJson = useRef("");

    const toast = useCallback((text, kind = "ok") => {
        const id = nid("toast");
        setToasts((t) => [...t.slice(-2), { id, text, kind }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
    }, []);
    const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

    const saveLocal = useCallback(() => {
        const l = localRef.current;
        if (!l) {
            return;
        }
        try {
            localStorage.setItem(localKey(l.username), JSON.stringify({ settings: l.settings, cards: l.cards, readIds: l.readIds.slice(-200), notifs: l.notifs.slice(0, 30) }));
        }
        catch (e) {

        }
    }, []);

    const apply = useCallback((b) => {
        if (!localRef.current || localRef.current.username !== (b.user && b.user.username)) {
            localRef.current = { ...readLocal(b.user && b.user.username), username: b.user && b.user.username };
        }
        if (b.tipus !== "felhasznalo") {
            ref.current = { user: b.user };
            setState({ user: b.user });
            setStatus("master");
            return;
        }
        const next = mapBootstrap(b, localRef.current);
        const json = JSON.stringify(next);
        if (json !== lastJson.current) {
            lastJson.current = json;
            ref.current = next;
            setState(next);
        }
        setStatus("ready");
    }, []);

    const refresh = useCallback(async () => {
        const b = await api("GET", "/api/me");
        apply(b);
    }, [apply]);

    const boot = useCallback(async () => {
        if (!getToken()) {
            logout();
            return;
        }
        setStatus("loading");
        try {
            await refresh();
        }
        catch (e) {
            if (e instanceof ApiError && e.status === 401) {
                logout();
                return;
            }
            setError(e.message);
            setStatus("error");
        }
    }, [refresh]);
    useEffect(() => {
        boot();
    }, [boot]);

    useEffect(() => {
        if (status !== "ready") {
            return undefined;
        }
        const iv = setInterval(() => {
            if (!document.hidden) {
                refresh().catch(() => { });
            }
        }, 12000);
        return () => clearInterval(iv);
    }, [status, refresh]);

    const run = useCallback(async (fn, okText) => {
        try {
            const r = await fn();
            await refresh();
            if (okText) {
                toast(okText);
            }
            return { ok: true, ...(r || {}) };
        }
        catch (e) {
            if (e instanceof ApiError && e.status === 401) {
                logout();
                return { ok: false };
            }
            if (e instanceof ApiError && e.kod === "keves_egyenleg") {
                return { ok: false, need: e.extra.szukseges, deposit: e.extra.foglalo };
            }
            toast(e.message || "Hiba történt.", "err");
            return { ok: false, error: e.message };
        }
    }, [refresh, toast]);

    const addLocalNotif = (text, to) => {
        const l = localRef.current;
        if (!l) {
            return;
        }
        l.notifs.unshift({ id: nid("n"), text, ts: Date.now(), to });
        saveLocal();
    };

    const actions = useMemo(() => ({
        toast,
        async toggleFav(id) {
            const had = ref.current.favs.includes(id);
            setState((s) => ({ ...s, favs: had ? s.favs.filter((x) => x !== id) : [...s.favs, id] }));
            ref.current = { ...ref.current, favs: had ? ref.current.favs.filter((x) => x !== id) : [...ref.current.favs, id] };
            try {
                await api(had ? "DELETE" : "PUT", `/api/kedvencek/${id}`);
                toast(had ? "Eltávolítva a kedvencek közül" : `${masterById(id).name} a kedvenceid közé került`, had ? "info" : "ok");
            }
            catch (e) {
                toast(e.message, "err");
                await refresh().catch(() => { });
            }
        },
        async createJob(d) {
            const r = await run(() => api("POST", "/api/munkak", {
                megnevezes: d.title, leiras: d.desc, szakma: tradeById(d.trade).label, cim: d.address,
                keretMin: d.budgetLow || null, keretMax: d.budgetHigh || null, surgosseg: d.urgency
            }));
            return r.ok ? r.id : null;
        },
        async book(masterId, offset, time, note) {
            const r = await run(() => api("POST", "/api/munkak/foglalas", { mesterId: Number(masterId), datum: isoPlus(offset), ido: time, megjegyzes: note || null }));
            if (r.ok) {
                addLocalNotif(`Foglalás rögzítve: ${masterById(masterId).name}, ${isoPlus(offset)} ${time}.`, `/megbizasaim?j=${r.id}`);
            }
            return r;
        },
        async acceptOffer(jobId, offerId) {
            const r = await run(() => api("POST", `/api/munkak/${jobId}/ajanlat/${offerId}/elfogad`));
            if (r.ok) {
                toast("Ajánlat elfogadva, az időpont rögzítve");
            }
            return r;
        },
        async reschedule(jobId, pick) {
            const j = ref.current.jobs.find((x) => x.id === jobId);
            const m = masterById(j.masterId);
            const [off, t] = m.slots[pick];
            return run(() => api("POST", `/api/munkak/${jobId}/idopont`, { datum: isoPlus(off), ido: t }), "Az időpont módosult");
        },
        cancelJob(jobId) {
            return run(() => api("POST", `/api/munkak/${jobId}/lemondas`), "A megbízást lemondtad, a foglaló visszakerült a tárcádba");
        },
        async completeJob(jobId, stars, text) {
            const r = await run(() => api("POST", `/api/munkak/${jobId}/lezaras`, { csillag: stars || 0, szoveg: text || "" }));
            if (r.ok) {
                toast("Köszönjük! A munka lezárva, az összeg a mesterhez került");
            }
            return r;
        },
        rateJob(jobId, stars, text) {
            return run(() => api("POST", `/api/munkak/${jobId}/ertekeles`, { csillag: stars, szoveg: text || "" }), "Köszönjük az értékelést!");
        },
        async sendMessage(jobId, text) {
            const t = text.trim();
            if (!t) {
                return;
            }
            const tmp = { id: nid("m"), from: "me", text: t, ts: Date.now() };
            setState((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, messages: [...j.messages, tmp] } : j)) }));
            try {
                await api("POST", `/api/munkak/${jobId}/uzenetek`, { szoveg: t });
                await refresh();
            }
            catch (e) {
                toast(e.message, "err");
                await refresh().catch(() => { });
            }
        },
        markRead(jobId) {
            const j = ref.current && ref.current.jobs.find((x) => x.id === jobId);
            if (!j || !j.unread) {
                return;
            }
            setState((s) => ({ ...s, jobs: s.jobs.map((x) => (x.id === jobId ? { ...x, unread: 0 } : x)) }));
            api("POST", `/api/munkak/${jobId}/olvasott`).then(refresh).catch(() => { });
        },
        topUp(amount, method) {
            return run(() => api("POST", "/api/tarca/feltoltes", { osszeg: amount, mod: method }), `${fmtFt(amount)} került a tárcádra`);
        },
        withdraw(amount) {
            return run(() => api("POST", "/api/tarca/kifizetes", { osszeg: amount }), `${fmtFt(amount)} kifizetés elindítva`);
        },
        addAddress(title, addr) {
            return run(() => api("POST", "/api/cimek", { megnevezes: title, cim: addr }), "Új cím elmentve");
        },
        removeAddress(id) {
            return run(() => api("DELETE", `/api/cimek/${id}`), "A cím törölve");
        },
        defaultAddress(id) {
            return run(() => api("POST", `/api/cimek/${id}/alapertelmezett`), "Alapértelmezett cím módosítva");
        },
        updateUser(p) {
            return run(() => api("PUT", "/api/me", { nev: p.name, email: p.email, telszam: p.phone }), "Adataid elmentve");
        },
        addCard(card) {
            const l = localRef.current;
            if (!l.cards.length) {
                card.def = true;
            }
            l.cards = [...l.cards, { id: nid("c"), ...card }];
            saveLocal();
            setState((s) => ({ ...s, cards: l.cards }));
            toast("Kártya hozzáadva");
        },
        removeCard(id) {
            const l = localRef.current;
            l.cards = l.cards.filter((c) => c.id !== id);
            if (l.cards.length && !l.cards.some((c) => c.def)) {
                l.cards[0] = { ...l.cards[0], def: true };
            }
            saveLocal();
            setState((s) => ({ ...s, cards: l.cards }));
            toast("Kártya törölve", "info");
        },
        toggleSetting(k) {
            const l = localRef.current;
            l.settings = { ...l.settings, [k]: !l.settings[k] };
            saveLocal();
            setState((s) => ({ ...s, settings: l.settings }));
        },
        addEvent(ev) {
            return run(() => api("POST", "/api/naptar", { cim: ev.title, datum: ev.date, ido: ev.time, megjegyzes: ev.meta, fajta: ev.kind }), "Időpont a naptárba került");
        },
        removeEvent(id) {
            return run(() => api("DELETE", `/api/naptar/${id}`), "Időpont törölve");
        },
        markAllRead() {
            const l = localRef.current;
            l.readIds = [...l.readIds, ...ref.current.notifs.map((n) => n.id)];
            l.notifs = [];
            saveLocal();
            setState((s) => ({ ...s, notifs: s.notifs.map((n) => ({ ...n, read: true })) }));
        },
        readNotif(id) {
            const l = localRef.current;
            l.readIds = [...l.readIds, id];
            saveLocal();
            setState((s) => ({ ...s, notifs: s.notifs.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
        },
        async deleteAccount() {
            try {
                await api("DELETE", "/api/me");
                clearToken();
                try {
                    localStorage.removeItem(localKey(localRef.current.username));
                }
                catch (e) { }
                logout();
            }
            catch (e) {
                toast(e.message, "err");
            }
        },
        logout,
        initials
    }), [toast, run, refresh, saveLocal]);

    const value = useMemo(() => ({ state, status, error, retry: boot, actions, toasts, dismissToast, typing: {} }), [state, status, error, boot, actions, toasts, dismissToast]);
    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}