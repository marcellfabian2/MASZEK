import React from "react";
import { useMemo, useState } from "react";
import { useApp } from "../store.jsx";
import { Avatar, Empty, Icon, Stars, useCountUp, useReveal } from "../ui.jsx";
import { FavButton, Hero, openBook, openMaster, openTopUp } from "../components.jsx";
import { MASTERS, POPULAR, TRADES, dateLabel, estimate, fmtFt, fmtNum, initials, masterById, slotLabel, timeAgo, tradeById, DOW_3, fromIso, todayIso } from "../data.js";
import { href, } from "../router.jsx";

function greet() {
    const h = new Date().getHours();
    if (h < 5) {
        return "Jó éjszakát";
    }
    if (h < 10) {
        return "Jó reggelt";
    }
    if (h < 18) {
        return "Szia";
    }
    return "Jó estét";
}

export default function Home({ route }) {
    const { state } = useApp();
    const ref = useReveal();
    const first = state.user.name.trim().split(" ").slice(-1)[0];
    const [q, setQ] = useState("");
    const [city, setCity] = useState(state.user.city);

    const active = state.jobs.filter((j) => j.status === "progress");
    const next = useMemo(() => [...active].filter((j) => j.date && j.date >= todayIso()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0], [state.jobs]);
    const offersN = state.jobs.filter((j) => j.status === "open").reduce((n, j) => n + j.offers.length, 0);
    const toRate = state.jobs.filter((j) => j.status === "review");

    const submit = (e) => {
        e.preventDefault();
        const t = TRADES.find((x) => x.label.toLowerCase().startsWith(q.trim().toLowerCase()) && q.trim());
        window.location.hash = t ? `/mesterek?t=${t.id}` : `/mesterek?q=${encodeURIComponent(q.trim())}`;
    };

    const recommended = useMemo(() => [...MASTERS].sort((a, b) => (state.favs.includes(b.id) ? 1 : 0) - (state.favs.includes(a.id) ? 1 : 0) || b.rating - a.rating || a.distance - b.distance).slice(0, 4), [state.favs]);

    return (
        <div ref={ref} className="page-grow">
            <Hero tall
                title={first ? `${greet()}, ${first}!` : `${greet()}!`} accent="Milyen munkához keresel mestert?"
                text="Keress szakembert, kérj ajánlatot vagy foglalj időpontot, minden egy helyen, átlátható árakkal."
                aside={<NextCard job={next} active={active.length} offers={offersN} />}>
                <form className="searchbar" onSubmit={submit}>
                    <label className="sb-f sb-grow"><Icon name="search" size={20} /><input list="trade-list" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Milyen szakembert keresel?" placeholder="Pl. villanyszerelő, festő" /></label>
                    <datalist id="trade-list">{TRADES.map((t) => <option key={t.id} value={t.label} />)}</datalist>
                    <label className="sb-f"><Icon name="pin" size={20} /><input value={city} onChange={(e) => setCity(e.target.value)} aria-label="Település" placeholder="Település" /></label>
                    <button className="btn btn-primary btn-lg" type="submit">Keresés</button>
                </form>
            <div className="chips-row hero-chips">
                    {TRADES.slice(0, 5).map((t) => <a key={t.id} className="chip chip-w" href={href(`/mesterek?t=${t.id}`)}>{t.label}</a>)}
                    <a className="chip chip-w chip-solid" href={href("/mesterek")}>Mind a 30 szakma</a>
            </div>
            </Hero>
            <section className="sec sec-first">
                <div className="wrap">
                    <div data-reveal><h2 className="h2">Teendőid</h2><p className="sub sec-sub">Ami most rád vár, egy helyen.</p></div>
                    <div className="grid-3">
                        <a data-reveal className="todo" href={href("/megbizasaim?f=open")}><div className="todo-top"><b className="todo-n">{offersN}</b><span>Új ajánlat</span></div><p>Mesterek válaszoltak a munkáidra. Hasonlítsd össze az árakat és az időpontokat.</p><span className="link">Ajánlatok megnyitása →</span></a>
                        <a data-reveal className="todo" href={href("/megbizasaim?f=progress")}><div className="todo-top"><b className="todo-n">{active.length}</b><span>Folyamatban</span></div><p>Zajló munkák állapota, és a chat a mesterekkel egy helyen.</p><span className="link">Megbízásaim →</span></a>
                        <a data-reveal className="todo" href={href(toRate[0] ? `/megbizasaim?j=${toRate[0].id}` : "/megbizasaim?f=done")}><div className="todo-top"><b className="todo-n">{toRate.length}</b><span>Értékelésre vár</span></div><p>A munka elkészült. Hagyj értékelést, hogy mások is jó mestert találjanak.</p><span className="link">Értékelés írása →</span></a>
                    </div>
                </div>
            </section>
            <section className="sec sec-tight">
                <div className="wrap grid-3 trio">
                    <MessagesCard data-reveal />
                    <WalletCard data-reveal />
                    <EventsCard data-reveal />
                </div>
            </section>
            <section className="sec">
                <div className="wrap">
                    <div className="sec-head" data-reveal>
                        <div><h2 className="h2">Ajánlott mesterek</h2><p className="sub sec-sub">A környékedről, a kedvenceid és az értékelések alapján.</p></div>
                        <a className="link" href={href("/mesterek")}>Összes mester →</a>
                    </div>
                    {recommended.length === 0 && (
                        <div data-reveal><Empty icon="search" title="Még nincs megjeleníthető mester" text="Amint mesterek csatlakoznak a környékeden, itt látod majd az ajánlottakat." action={<a className="btn btn-primary" href={href("/munka")}>Munkát kérek</a>} /></div>
                    )}
                    <div className="grid-4">
                        {recommended.map((m) => (
                            <article key={m.id} data-reveal className="mcard">
                                <div className="mcard-fav"><FavButton id={m.id} /></div>
                                <Avatar text={initials(m.name)} size={64} />
                                <div><h3>{m.name}</h3><p className="sub-s">{tradeById(m.trade).label} · {m.city}</p></div>
                                <div className="rate-row"><Icon name="star" size={16} fill="#E08A2B" style={{ color: "#E08A2B" }} /><b>{String(m.rating).replace(".", ",")}</b><span className="sub-s">· {m.jobs} elvégzett munka</span></div>
                                <div className="price-s">{fmtFt(m.price)} / kiállás</div>
                                {m.slots[0] && <div className="mcard-slot"><Icon name="clock" size={14} />Legközelebb: {slotLabel(...m.slots[0])}</div>}
                                <div className="btn-row"><button type="button" className="btn btn-ghost btn-sm" onClick={() => openMaster(m.id)}>Profil</button><button type="button" className="btn btn-primary btn-sm" onClick={() => openBook(m.id)}>Foglalok</button></div>
                            </article>
                        ))}
                    </div>
                </div>
            </section>
            <section className="sec sec-tight">
                <div className="wrap">
                    <div data-reveal><h2 className="h2">Népszerű szakmák</h2><p className="sub sec-sub">Amit most a legtöbben keresnek a környéken.</p></div>
                    <div className="grid-6">
                        {POPULAR.map((p) => {
                            const t = tradeById(p.id);
                            return (
                            <a key={p.id} data-reveal className="trade-tile" href={href(`/mesterek?t=${t.id}`)}>
                                    <span className="trade-ic"><Icon path={t.icon} size={26} /></span><b>{t.label}</b><span className="sub-s">{MASTERS.filter((m) => m.trade === t.id).length} mester</span>
                            </a>
                        );
                        })}
                    </div>
                </div>
            </section>
            <section className="sec">
                <div className="wrap split">
                    <Estimator />
                    <div data-reveal className="how">
                        <h2 className="h3 how-h">Hogyan működik?</h2>
                        {[["Írd le a munkát", "Pár mondat és egy fotó elég, a többit a mesterek kérdezik meg."], ["Válassz ajánlatot", "Hasonlítsd össze az árakat, értékeléseket és szabad időpontokat."], ["Foglalj és fizess biztonságosan", "A foglaló a tárcádból megy, a munka végén értékelsz."]].map(([t, x], i) => (
                            <div className="how-step" key={t}><span className="how-n">{i + 1}</span><div><b>{t}</b><p>{x}</p></div></div>
                        ))}
                    </div>
                </div>
            </section>
            <section className="sec sec-last">
                <div className="wrap">
                    <div data-reveal className="cta">
                        <div><h2 className="h2 cta-h">Nem tudod, kit válassz?</h2><p>Írd le a munkát, és a megfelelő mesterek ajánlatot adnak. Te csak összehasonlítod és kiválasztod a számodra legjobbat.</p></div>
                        <a className="btn btn-white btn-lg" href={href("/munka")}>Munkát kérek →</a>
                    </div>
                </div>
            </section>
        </div>
    );
}

function NextCard({ job, active, offers }) {
    if(!job){
        return(
            <div className="glass next-empty">
                <span className="eyebrow">Következő foglalásod</span>
                <h3>Még nincs közelgő időpontod</h3>
                <p>Foglalj időpontot egy mesterhez, vagy kérj ajánlatot a munkádra.</p>
                <a className="btn btn-white" href={href("/mesterek")}>Mesterek böngészése</a>
            </div>
        );
    }
    const m = masterById(job.masterId);
    const d = fromIso(job.date);
    return(
        <>
            <div className="glass">
                <div className="glass-top"><span className="eyebrow">Következő foglalásod</span><span className="pill pill-g">Megerősítve</span></div>
                <div className="next-row">
                    <div className="datebox"><small>{DOW_3[d.getDay()]}</small><b>{d.getDate()}</b><span>{job.time}</span></div>
                    <div><h3>{m.name}</h3><p>{tradeById(job.trade).label} · {job.title}</p><p className="next-loc"><Icon name="pin" size={15} />{job.address}</p></div>
                </div>
                <div className="btn-row"><a className="btn btn-line-w" href={href(`/megbizasaim?j=${job.id}&chat=1`)}>Üzenet</a><a className="btn btn-white" href={href(`/megbizasaim?j=${job.id}`)}>Részletek</a></div>
            </div>
            <div className="mini-tiles">
                <a className="glass glass-s" href={href("/megbizasaim?f=progress")}><b><Num n={active} /></b><span>munka folyamatban</span></a>
                <a className="glass glass-s" href={href("/megbizasaim?f=open")}><b><Num n={offers} /></b><span>új ajánlat érkezett</span></a>
            </div>
        </>
    );
}
function Num({ n }) {
    const v = useCountUp(n, 900);
    return <>{Math.round(v)}</>;
}

function MessagesCard(props) {
    const { state } = useApp();
    const list = state.jobs.filter((j) => j.messages.length).map((j) => ({ j, last: j.messages[j.messages.length - 1] })).sort((a, b) => b.last.ts - a.last.ts).slice(0, 3);
    return (
        <div className="card pad panel" {...props}>
            <div className="panel-head"><h3 className="h3-s">Üzenetek</h3><a className="link-s" href={href("/megbizasaim")}>Összes →</a></div>
            <div className="stack-s">
                {list.length === 0 && <p className="sub-s">Még nincs üzeneted. A chat akkor indul, ha egy mesterrel megbízást kötsz.</p>}
                {list.map(({ j, last }) => {
                    const m = masterById(j.masterId);
                    return(
                    <a key={j.id} className="msg-row" href={href(`/megbizasaim?j=${j.id}&chat=1`)}>
                            <Avatar text={initials(m.name)} size={44} />
                            <span className="msg-body"><b>{m.name}</b><span className="ell">{last.from === "me" ? "Te: " : ""}{last.text}</span></span>
                        <span className="msg-meta"><small>{timeAgo(last.ts)}</small>{j.unread > 0 && <i className="unread">{j.unread}</i>}</span>
                        </a>
                    );
                })}
            </div>
        </div>
    );
}

function WalletCard(props) {
    const { state } = useApp();
    const v = useCountUp(state.wallet.balance);
    return (
        <div className="card pad panel" {...props}>
            <div className="panel-head"><h3 className="h3-s">Tárcád</h3><a className="link-s" href={href("/profil?s=tarca")}>Előzmények →</a></div>
            <div className="big-money">{fmtFt(v)}</div>
            <p className="sub-s">ebből {fmtFt(state.wallet.held)} foglalva megbízásokra</p>
            <div className="tx-mini">
                {state.wallet.tx.length === 0 && <p className="sub-s">Még nincs tranzakciód.</p>}
                {state.wallet.tx.slice(0, 2).map((t) => (<div key={t.id}><span className="ell">{t.title}</span><b className={t.amount > 0 ? "pos" : ""}>{t.amount > 0 ? "+ " : "− "}{fmtFt(Math.abs(t.amount))}</b></div>))}
            </div>
            <button type="button" className="btn btn-green btn-block" onClick={() => openTopUp()}>Tárca feltöltése</button>
        </div>
    );
}

function EventsCard(props) {
    const { state } = useApp();
    const t = todayIso();
    const ev = [
        ...state.jobs.filter((j) => j.status === "progress" && j.date && j.date >= t).map((j) => ({ id: j.id, date: j.date, time: j.time, title: j.title, meta: masterById(j.masterId).name })),
        ...state.events.filter((e) => e.date >= t).map((e) => ({ id: e.id, date: e.date, time: e.time, title: e.title, meta: e.meta }))
    ].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 3);
    return (
        <div className="card pad panel" {...props}>
            <div className="panel-head"><h3 className="h3-s">Közelgő időpontok</h3><a className="link-s" href={href("/naptar")}>Naptár →</a></div>
            <div className="stack-s">
                {ev.length === 0 && <p className="sub-s">Nincs közelgő időpontod.</p>}
                {ev.map((e) => {
                    const d = fromIso(e.date);
                    return (
                        <a key={e.id} className="ev-row" href={href("/naptar")}>
                        <span className="datebox datebox-s"><small>{DOW_3[d.getDay()]}</small><b>{d.getDate()}</b></span>
                            <span><b>{e.title}</b><small>{dateLabel(e.date)} {e.time} · {e.meta}</small></span>
                        </a>
                    );
                })}
            </div>
        </div>
    );
}

function Estimator() {
    const { state } = useApp();
    const [trade, setTrade] = useState("festes");
    const [area, setArea] = useState(45);
    const [city, setCity] = useState(state.user.city);
    const [lo, hi] = estimate(trade, area);
    const lov = useCountUp(lo, 500);
    const hiv = useCountUp(hi, 500);
    const unit = trade === "festes" || trade === "kom" || trade === "takaritas" ? "m²" : "munkaóra";
    return(
        <div data-reveal className="card pad est">
            <h2 className="h3 how-h">Árbecslő</h2>
            <p className="sub">Nézd meg, nagyjából mennyibe kerül a munka, mielőtt ajánlatot kérsz.</p>
            <div className="est-fields">
                <label className="field">Szakma<select className="input" value={trade} onChange={(e) => setTrade(e.target.value)}>{TRADES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
                <label className="field">Település<input className="input" value={city} onChange={(e) => setCity(e.target.value)} /></label>
            </div>
            <label className="field est-range">Terület / mennyiség: <b>{area} {unit}</b><input type="range" className="range" min="5" max="200" step="5" value={area} onChange={(e) => setArea(Number(e.target.value))} /></label>
            <div className="est-result">
                <div><small>Becsült ár · {city || "környék"}</small><b>{fmtNum(lov)} – {fmtNum(hiv)} Ft</b></div>
                <a className="btn btn-green" href={href(`/munka?t=${trade}&a=${area}`)}>Ajánlatot kérek</a>
            </div>
        </div>
    );
}