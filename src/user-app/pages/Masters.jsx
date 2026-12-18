import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../store.jsx";
import { Avatar, Check, Empty, Icon, Modal, Segmented, Stars, useReveal } from "../ui.jsx";
import { FavButton, Hero, openBook, openMaster } from "../components.jsx";
import { MASTERS, TRADES, fmtFt, initials, responseLabel, slotLabel, tradeById } from "../data.js";
import { href } from "../router.jsx";

const PAGE = 5;
const DEFAULTS = { q: "", trades: [], dist: 25, rating: 0, pmax: 40000, avail: "", invoice: false, warranty: false, instant: false, favs: false };

function applyFilters(list, f, favs, sort) {
    const q = f.q.trim().toLowerCase();
    let r = list.filter((m) => {
        if (q && !(`${m.name} ${tradeById(m.trade).label} ${m.city} ${m.tags.join(" ")}`.toLowerCase().includes(q))) {
            return false;
        }
        if (f.trades.length && !f.trades.includes(m.trade)) {
            return false;
        }
        if (m.distance > f.dist) {
            return false;
        }
        if (m.rating < f.rating) {
            return false;
        }
        if (m.price > f.pmax) {
            return false;
        }
        if (f.invoice && !m.invoice) {
            return false;
        }
        if (f.warranty && !m.warranty) {
            return false;
        }
        if (f.instant && !m.instant) {
            return false;
        }
        if (f.favs && !favs.includes(m.id)) {
            return false;
        }
        if (f.avail === "today" && !m.slots.some((s) => s[0] === 0)) {
            return false;
        }
        if (f.avail === "tomorrow" && !m.slots.some((s) => s[0] <= 1)) {
            return false;
        }
        if (f.avail === "week" && !m.slots.some((s) => s[0] <= 6)) {
            return false;
        }
        return true;
    });
    const by = {
        best: (a, b) => (b.rating * 10 + Math.min(b.reviews, 150) / 15 - b.distance / 4) - (a.rating * 10 + Math.min(a.reviews, 150) / 15 - a.distance / 4),
        near: (a, b) => a.distance - b.distance,
        rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
        cheap: (a, b) => a.price - b.price,
        soon: (a, b) => (a.slots[0] ? a.slots[0][0] : 99) - (b.slots[0] ? b.slots[0][0] : 99)
    };
    r = [...r].sort(by[sort]);
    return r;
}

export default function Masters({ route }) {
    const { state } = useApp();
    const ref = useReveal();
    const [f, setF] = useState(() => ({ ...DEFAULTS, q: route.query.q || "", trades: route.query.t ? [route.query.t] : [] }));
    const [sort, setSort] = useState("best");
    const [view, setView] = useState("list");
    const [page, setPage] = useState(1);
    const [cmp, setCmp] = useState([]);
    const [cmpOpen, setCmpOpen] = useState(false);
    const [drawer, setDrawer] = useState(false);
    const [sel, setSel] = useState(null);
    const topRef = useRef(null);

    useEffect(() => {
        setF((x) => ({ ...x, q: route.query.q || "", trades: route.query.t ? [route.query.t] : x.trades.length && !route.query.t ? x.trades : [] }));
    }, [route.query.q, route.query.t]);
    useEffect(() => {
        setPage(1);
    }, [f, sort]);

    const set = (patch) => setF((x) => ({ ...x, ...patch }));
    const result = useMemo(() => applyFilters(MASTERS, f, state.favs, sort), [f, sort, state.favs]);
    const pages = Math.max(1, Math.ceil(result.length / PAGE));
    const shown = result.slice((page - 1) * PAGE, page * PAGE);
    const toggleTrade = (id) => set({ trades: f.trades.includes(id) ? f.trades.filter((x) => x !== id) : [...f.trades, id] });
    const toggleCmp = (id) => setCmp((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id]));

    const chips = [];
    f.trades.forEach((t) => chips.push({ k: `t${t}`, label: tradeById(t).label, off: () => toggleTrade(t) }));
    if (f.dist < 60 && f.dist !== 25) {
        chips.push({ k: "d", label: `${f.dist} km-en belül`, off: () => set({ dist: 25 }) });
    }
    if (f.rating) {
        chips.push({ k: "r", label: `${String(f.rating).replace(".", ",")}+ értékelés`, off: () => set({ rating: 0 }) });
    }
    if (f.pmax < 40000) {
        chips.push({ k: "p", label: `Kiállás max. ${fmtFt(f.pmax)}`, off: () => set({ pmax: 40000 }) });
    }
    if (f.avail) {
        chips.push({ k: "a", label: { today: "Ma elérhető", tomorrow: "Holnapig", week: "Ezen a héten" }[f.avail], off: () => set({ avail: "" }) });
    }
    if (f.invoice) {
        chips.push({ k: "i", label: "Számlaadás", off: () => set({ invoice: false }) });
    }
    if (f.warranty) {
        chips.push({ k: "w", label: "Garancia", off: () => set({ warranty: false }) });
    }
    if (f.instant) {
        chips.push({ k: "n", label: "Azonnali válasz", off: () => set({ instant: false }) });
    }
    if (f.favs) {
        chips.push({ k: "f", label: "Csak kedvencek", off: () => set({ favs: false }) });
    }
    if (f.q) {
        chips.push({ k: "q", label: `„${f.q}"`, off: () => set({ q: "" }) });
    }
    const reset = () => setF({ ...DEFAULTS });
    const title = f.trades.length === 1 ? `${result.length} ${tradeById(f.trades[0]).label.toLowerCase()}` : `${result.length} mester`;

    const Filters = (
        <div className="filters card">
            <div className="filters-head"><h2 className="h3-s">Szűrők</h2><button type="button" className="link-btn t-text" onClick={reset}>Törlés</button></div>
            <div className="fgroup"><h3>Szakma</h3><div className="stack-s">{TRADES.map((t) => (<Check key={t.id} on={f.trades.includes(t.id)} onChange={() => toggleTrade(t.id)} count={MASTERS.filter((m) => m.trade === t.id).length}>{t.label}</Check>))}</div></div>
            <div className="fgroup"><h3>Távolság</h3><input className="range" type="range" min="2" max="60" value={f.dist} onChange={(e) => set({ dist: Number(e.target.value) })} aria-label="Távolság" /><div className="range-lb"><span>2 km</span><b>{f.dist} km-en belül</b><span>60 km</span></div></div>
            <div className="fgroup"><h3>Értékelés</h3><div className="seg-row">{[[4.5, "4,5+"], [4, "4,0+"], [0, "Bármi"]].map(([v, l]) => (<button type="button" key={l} className={`pick ${f.rating === v ? "is-on" : ""}`} onClick={() => set({ rating: v })}>{l}</button>))}</div></div>
            <div className="fgroup"><h3>Kiállási díj legfeljebb</h3><input className="range" type="range" min="10000" max="40000" step="1000" value={f.pmax} onChange={(e) => set({ pmax: Number(e.target.value) })} aria-label="Kiállási díj" /><div className="range-lb"><span>10 000 Ft</span><b>{fmtFt(f.pmax)}</b><span>40 000 Ft</span></div></div>
            <div className="fgroup"><h3>Elérhetőség</h3><div className="chips-row">{[["today", "Ma"], ["tomorrow", "Holnapig"], ["week", "Ezen a héten"]].map(([v, l]) => (<button type="button" key={v} className={`chip ${f.avail === v ? "is-on" : ""}`} onClick={() => set({ avail: f.avail === v ? "" : v })}>{l}</button>))}</div></div>
            <div className="fgroup"><h3>Garanciák</h3>
                {[["favs", "Csak kedvencek"]].map(([k, l]) => (
                    <div className="trow" key={k}><span>{l}</span><button type="button" role="switch" aria-checked={f[k]} className={`toggle ${f[k] ? "is-on" : ""}`} onClick={() => set({ [k]: !f[k] })}><i /></button></div>
          ))}
            </div>
        </div>
    );

    return (
        <div ref={ref} className="page-grow masters">
            <Hero crumb="Mesterek" title="Találd meg a" accent="megfelelő mestert" text="Ellenőrzött szakemberek valódi értékelésekkel, átlátható árakkal és szabad időpontokkal.">
                <form className="searchbar" onSubmit={(e) => e.preventDefault()}>
                    <label className="sb-f sb-grow"><Icon name="search" size={20} /><input value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Szakma, név vagy kulcsszó" aria-label="Keresés" /></label>
                    <label className="sb-f"><Icon name="pin" size={20} /><input defaultValue={state.user.city} aria-label="Település" placeholder="Település" /></label>
                    <button className="btn btn-primary btn-lg" type="submit" onClick={() => topRef.current && topRef.current.scrollIntoView({ behavior: "smooth", block: "start" })}>Keresés</button>
          </form>
                <div className="chips-row hero-chips">{TRADES.map((t) => (<button type="button" key={t.id} className={`chip chip-w ${f.trades.includes(t.id) ? "chip-solid" : ""}`} onClick={() => toggleTrade(t.id)}>{t.label}</button>))}</div>
            </Hero>
            {state.favs.length > 0 && (
                <section className="wrap favstrip-wrap"><div className="favstrip card">
                    <span className="favstrip-t"><Icon name="heart" size={18} fill="currentColor" />Kedvenceid</span>
                    <div className="favstrip-list">{state.favs.map((id) => {
                        const m = MASTERS.find((x) => x.id === id);
                        return (<button type="button" key={id} className="favpill" onClick={() => openMaster(id)}><Avatar text={initials(m.name)} size={34} /><span>{m.name}</span></button>);
                    })}</div>
                </div></section>
        )}
            <section className="wrap results" ref={topRef}>
                <div className="toolbar">
                    <div><h2 className="h2 h2-m">{title}</h2><p className="sub">{state.user.city ? `${state.user.city} és ${f.dist} km-es környéke` : `${f.dist} km-es környék · add meg a lakcímed a pontosabb találatokhoz`}</p></div>
                    <div className="toolbar-r">
                        <button type="button" className="btn btn-ghost btn-sm only-mobile" onClick={() => setDrawer(true)}><Icon name="filter" size={16} />Szűrők{chips.length ? ` (${chips.length})` : ""}</button>
                        <label className="sortbox">Rendezés<select aria-label="Rendezés" value={sort} onChange={(e) => setSort(e.target.value)}><option value="best">Legjobb találat</option><option value="near">Legközelebbi</option><option value="rating">Legjobb értékelés</option><option value="cheap">Legolcsóbb</option><option value="soon">Leghamarabb elérhető</option></select></label>
                        <Segmented label="Nézet" value={view} onChange={setView} options={[{ id: "list", label: "Lista", icon: "bullets" }, { id: "map", label: "Térkép", icon: "map" }]} />
                    </div>
                </div>
                {chips.length > 0 && (<div className="active-chips">{chips.map((c) => (<button type="button" key={c.k} className="achip" onClick={c.off}>{c.label}<span><Icon name="x" size={10} stroke={4} /></span></button>))}<button type="button" className="link-btn t-text" onClick={reset}>Mind törlése</button></div>)}
          {view === "list" ? (
                    <div className="mlayout">
              <aside className={`mside ${drawer ? "is-open" : ""}`}>
                            <div className="drawer-bar"><b>Szűrők</b><button type="button" className="icon-btn" onClick={() => setDrawer(false)} aria-label="Bezárás"><Icon name="x" size={18} /></button></div>
                            {Filters}
                            <button type="button" className="btn btn-primary btn-block drawer-apply" onClick={() => setDrawer(false)}>{result.length} találat megtekintése</button>
                        </aside>
                        {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
                        <div className="mlist">
                            {shown.length === 0 && (MASTERS.length === 0
                                ? <Empty title="Még nincs elérhető mester" text="Amint mesterek csatlakoznak a környékeden, itt találod meg őket. Addig kérhetsz ajánlatot egy munkára." action={<a className="btn btn-primary" href={href("/munka")}>Munkát kérek</a>} />
                                : <Empty title="Nincs találat" text="Próbáld meg bővíteni a keresést, vagy töröld a szűrőket." action={<button type="button" className="btn btn-primary" onClick={reset}>Szűrők törlése</button>} />)}
                            {shown.map((m, i) => <MasterRow key={m.id + page} m={m} i={i} cmp={cmp.includes(m.id)} onCmp={() => toggleCmp(m.id)} cmpFull={cmp.length >= 3} />)}
                            {pages > 1 && (
                    <nav className="pager" aria-label="Lapozás">
                                    <button type="button" className="pg" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Előző"><Icon name="chevL" size={18} stroke={2.4} /></button>
                                    {Array.from({ length: pages }, (_, i) => (<button type="button" key={i} className={`pg ${page === i + 1 ? "is-on" : ""}`} onClick={() => setPage(i + 1)}>{i + 1}</button>))}
                                    <button type="button" className="pg" disabled={page === pages} onClick={() => setPage(page + 1)} aria-label="Következő"><Icon name="chevR" size={18} stroke={2.4} /></button>
                    </nav>
                            )}
                        </div>
                    </div>
                ) : (
                    <MapView list={result} sel={sel} setSel={setSel} dist={f.dist} onFilters={() => setDrawer(true)} addr={state.addresses.find((a) => a.def)} city={state.user.city} />
                )}
            </section>
            {drawer && view === "map" && (<><aside className="mside is-open map-drawer">{<div className="drawer-bar"><b>Szűrők</b><button type="button" className="icon-btn" onClick={() => setDrawer(false)} aria-label="Bezárás"><Icon name="x" size={18} /></button></div>}{Filters}<button type="button" className="btn btn-primary btn-block drawer-apply" onClick={() => setDrawer(false)}>{result.length} találat megtekintése</button></aside><div className="scrim" onClick={() => setDrawer(false)} /></>)}
        <div className={`cmp-bar ${cmp.length ? "is-on" : ""}`}>
                <div className="cmp-av">{cmp.map((id) => {
                    const m = MASTERS.find((x) => x.id === id);
              return <Avatar key={id} text={initials(m.name)} size={36} tone="brand" />;
          })}</div>
          <span><b>{cmp.length} mester</b> kiválasztva az összehasonlításhoz <small>(max. 3)</small></span>
                <div className="btn-row"><button type="button" className="btn btn-line-w btn-sm" onClick={() => setCmp([])}>Törlés</button><button type="button" className="btn btn-white btn-sm" disabled={cmp.length < 2} onClick={() => setCmpOpen(true)}>Összehasonlítás</button></div>
        </div>
            <CompareModal open={cmpOpen} onClose={() => setCmpOpen(false)} ids={cmp} />
            <section className="sec sec-last"><div className="wrap"><div className="cta">
          <div><h2 className="h2 cta-h">Nem találod a megfelelőt?</h2><p>Írd le a munkát, és a szakmában dolgozó mesterek maguk jelentkeznek ajánlattal. Neked csak választanod kell.</p></div>
          <a className="btn btn-white btn-lg" href={href("/munka")}>Munkát kérek →</a></div></div></section>
        </div>
    );
}

function MasterRow({ m, i, cmp, onCmp, cmpFull }) {
    return (
        <article className={`mrow ${cmp ? "is-cmp" : ""}`} style={{ "--i": i }}>
            <div className="mrow-left"><Avatar text={initials(m.name)} size={88} /><span className="pill pill-g"><Icon name="shield" size={12} stroke={2.6} />Ellenőrzött</span></div>
            <div className="mrow-main">
            <div className="mrow-top"><div><h3>{m.name}</h3><p className="sub-s">{tradeById(m.trade).label} · {m.city} · {String(m.distance).replace(".", ",")} km</p></div><FavButton id={m.id} size={42} /></div>
                <div className="mrow-meta"><span className="rate-row"><Icon name="star" size={16} fill="#E08A2B" style={{ color: "#E08A2B" }} /><b>{String(m.rating).replace(".", ",")}</b><span className="sub-s">({m.reviews} értékelés)</span></span><span>{m.jobs} elvégzett munka</span><span>{m.exp} év tapasztalat</span></div>
                <p className="mrow-bio">{m.bio}</p>
            <div className="chips-row">{m.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
                <div className="mrow-slots"><span>Legközelebbi időpontok:</span>{m.slots.map(([o, t], k) => (<button type="button" key={k} className="slot" onClick={() => openBook(m.id, k)}>{slotLabel(o, t)}</button>))}</div>
            </div>
            <div className="mrow-side">
            <div><small>Díj</small><b className="mrow-price">{fmtFt(m.price)}</b><small>kiállási díj</small></div>
                <div className="mrow-actions">
                <button type="button" className="btn btn-primary" onClick={() => openBook(m.id)}>Foglalok</button>
                    <div className="btn-row"><button type="button" className="btn btn-ghost btn-sm grow" onClick={() => openMaster(m.id)}>Profil</button><a className="btn btn-ghost btn-sm sq" href={href("/megbizasaim")} aria-label={`Üzenet: ${m.name}`}><Icon name="msg" size={18} /></a></div>
                    <label className={`check cmp-check ${!cmp && cmpFull ? "is-off" : ""}`}><input type="checkbox" checked={cmp} disabled={!cmp && cmpFull} onChange={onCmp} /><span className="check-box"><Icon name="check" size={12} stroke={4} /></span><span className="check-label">Összehasonlítás</span></label>
                </div>
            </div>
        </article>
    );
}

function polar(m, dist) {
    if (m.dx != null && m.dy != null) {
        const k = 46 / Math.max(dist, 1);
        const x = m.dx * k, y = -m.dy * k;
        const len = Math.hypot(x, y) || 1, f = len > 46 ? 46 / len : 1;
        return { left: 50 + x * f, top: 50 + y * f };
    }
    let h = 0;
    for (const c of m.id) {
        h = (h * 31 + c.charCodeAt(0)) >>> 0;
    }
    const a = (h % 360) * Math.PI / 180;
    const r = Math.min(46, 9 + 37 * Math.sqrt(Math.min(1, m.distance / Math.max(dist, 1))));
    return { left: 50 + Math.cos(a) * r, top: 50 + Math.sin(a) * r };
}

function MapView({ list, sel, setSel, dist, onFilters, addr, city }) {
    const cur = list.find((m) => m.id === sel) || list[0];
    useEffect(() => {
        if (list.length && !list.some((m) => m.id === sel)) {
            setSel(list[0].id);
    }
    }, [list]);
    const place = (m) => polar(m, dist);
    const [zoom, setZoom] = useState(1);
    return (
        <div className="mapview">
            <div className="map-list">
                {list.length === 0 && (MASTERS.length === 0 ? <Empty title="Még nincs elérhető mester" text="Amint mesterek csatlakoznak a környékeden, itt látod őket a térképen." /> : <Empty title="Nincs találat" text="A szűrők alapján nem látható mester." />)}
                {list.map((m, i) => (
            <button type="button" key={m.id} className={`map-item ${cur && cur.id === m.id ? "is-on" : ""}`} onClick={() => setSel(m.id)}>
                        <span className="map-n">{i + 1}</span><Avatar text={initials(m.name)} size={48} />
                        <span className="map-t"><b>{m.name}<em>{fmtFt(m.price)}</em></b><small><Icon name="star" size={12} fill="#E08A2B" style={{ display: "inline", color: "#E08A2B" }} /> {String(m.rating).replace(".", ",")} ({m.reviews}) · {m.city} · {String(m.distance).replace(".", ",")} km</small><span className="slot slot-s">{(m.slots[0] ? slotLabel(...m.slots[0]) : "–")}</span></span>
                    </button>
                ))}
            </div>
            <div className="map-canvas">
                {!addr && (
                    <div className="map-gate"><Empty icon="pin" title="Add meg a lakcímed" text="A térkép a megadott címed köré rendezi a mestereket, és megmutatja, kik vannak a közeledben." action={<a className="btn btn-primary" href={href("/profil?s=cimek")}>Cím megadása</a>} /></div>
                )}
                <div className="map-zoom" style={{ transform: `scale(${zoom})` }}>
            <svg viewBox="0 0 1000 760" preserveAspectRatio="none" aria-hidden="true">
                        <rect width="1000" height="760" fill="#E8E4D6" />
                        <path d="M60 90 C160 40 300 60 360 120 C400 180 330 240 240 250 C140 260 40 190 60 90Z" fill="#CFE5C8" />
                        <path d="M640 520 C720 470 860 480 930 540 C980 600 900 700 780 710 C680 715 590 600 640 520Z" fill="#CFE5C8" />
                        <path d="M-20 430 C140 380 240 470 380 430 S620 330 760 360 S960 300 1020 330 V400 C940 380 830 420 740 420 S560 480 400 500 S120 520 -20 490Z" fill="#BFE3EF" />
                        <g stroke="#fff" strokeWidth="12" fill="none" strokeLinecap="round"><path d="M0 300 L1000 250" /><path d="M200 0 L330 760" /><path d="M560 0 L470 760" /><path d="M0 620 L1000 560" /><path d="M760 0 L860 760" /></g>
                        <g stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round"><path d="M0 180 L1000 150" /><path d="M0 520 L1000 460" /><path d="M100 0 L60 760" /><path d="M400 0 L640 760" /><path d="M660 0 L700 760" /><path d="M950 0 L930 760" /><path d="M0 700 L1000 690" /></g>
                    </svg>
            <div className="map-geo">
                        <span className="map-me" style={{ left: "50%", top: "50%" }} aria-label="A te helyed" />
                        {list.map((m) => {
                            const q = place(m);
                            return (
                                <button type="button" key={m.id} className={`pin ${cur && cur.id === m.id ? "is-on" : ""}`} style={{ left: `${q.left}%`, top: `${q.top}%`, zIndex: cur && cur.id === m.id ? 20 : 5 }} onClick={() => setSel(m.id)}>{fmtFt(m.price)}</button>
              );
              })}
                    </div>
                    <span className="map-label" style={{ left: "50%", top: "8%" }}>{city}</span>
                    <span className="map-ring-l">{dist} km</span>
                </div>
                {cur && (
            <div className="pop" key={cur.id}>
                        <div className="pop-top"><Avatar text={initials(cur.name)} size={56} /><div><h3>{cur.name}</h3><p className="sub-s">{tradeById(cur.trade).label} · {cur.city}</p><span className="rate-row"><Icon name="star" size={13} fill="#E08A2B" style={{ color: "#E08A2B" }} /><b>{String(cur.rating).replace(".", ",")}</b><span className="sub-s">({cur.reviews}) · Ellenőrzött</span></span></div></div>
                        <div className="pop-line"><span>{String(cur.distance).replace(".", ",")} km</span><b>{fmtFt(cur.price)}</b></div>
              <div className="chips-row">{cur.slots.map(([o, t], k) => (<button type="button" key={k} className="slot" onClick={() => openBook(cur.id, k)}>{slotLabel(o, t)}</button>))}</div>
                        <div className="btn-row"><button type="button" className="btn btn-primary btn-sm grow" onClick={() => openBook(cur.id)}>Foglalok</button><button type="button" className="btn btn-ghost btn-sm grow" onClick={() => openMaster(cur.id)}>Profil</button></div>
                    </div>
                )}
                <div className="map-ctrl">
                    <div><button type="button" aria-label="Nagyítás" onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.2).toFixed(1)))}><Icon name="plus" size={18} stroke={2.4} /></button><button type="button" aria-label="Kicsinyítés" onClick={() => setZoom((z) => Math.max(1, +(z - 0.2).toFixed(1)))}><Icon path="M5 12h14" size={18} stroke={2.4} /></button></div>
                    <button type="button" className="only-mobile" aria-label="Szűrők" onClick={onFilters}><Icon name="filter" size={18} /></button>
          </div>
                <div className="map-legend"><span><i className="lg-pin" />mester és kiállási díja</span><span><i className="lg-me" />{addr ? addr.addr : "a te helyed"}</span></div>
            </div>
        </div>
    );
}

function CompareModal({ open, onClose, ids }) {
    const ms = ids.map((id) => MASTERS.find((m) => m.id === id));
    const rows = [
        ["Értékelés", (m) => `${String(m.rating).replace(".", ",")} (${m.reviews})`],
        ["Elvégzett munka", (m) => m.jobs],
        ["Tapasztalat", (m) => `${m.exp} év`],
        ["Távolság", (m) => `${String(m.distance).replace(".", ",")} km`],
        ["Kiállási díj", (m) => fmtFt(m.price)],
        ["Legközelebb", (m) => (m.slots[0] ? slotLabel(...m.slots[0]) : "–")]
    ];
    const best = { "Értékelés": (a, b) => b.rating - a.rating, "Kiállási díj": (a, b) => a.price - b.price, "Távolság": (a, b) => a.distance - b.distance, "Elvégzett munka": (a, b) => b.jobs - a.jobs };
    return (
        <Modal open={open} onClose={onClose} title="Mesterek összehasonlítása" wide>
            <div className="cmp-table" style={{ "--n": ms.length }}>
          <div className="cmp-row cmp-head"><span />{ms.map((m) => (<div key={m.id}><Avatar text={initials(m.name)} size={56} /><b>{m.name}</b><small>{tradeById(m.trade).label}</small></div>))}</div>
                {rows.map(([l, fn]) => {
                    const bf = best[l];
                    const winner = bf && ms.length ? [...ms].sort(bf)[0].id : null;
                    return (<div className="cmp-row" key={l}><span>{l}</span>{ms.map((m) => (<div key={m.id} className={winner === m.id ? "is-best" : ""}>{fn(m)}</div>))}</div>);
          })}
                <div className="cmp-row"><span />{ms.map((m) => (<div key={m.id}><button type="button" className="btn btn-primary btn-sm" onClick={() => {
                    onClose();
                    openBook(m.id);
                }}>Foglalok</button></div>))}</div>
            </div>
        </Modal>
    );
}