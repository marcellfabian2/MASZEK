import React from "react";
import { useEffect, useState } from "react";
import { useApp } from "./store.jsx";
import { Avatar, Icon, Modal, Stars } from "./ui.jsx";
import { fmtFt, fmtNum, masterById, responseLabel, slotLabel, tradeById, isoPlus, DOW_LONG, MONTHS, fromIso } from "./data.js";
import { href } from "./router.jsx";

export const openTopUp = (need = 0, amount = 0) => window.dispatchEvent(new CustomEvent("maszek:topup", { detail: { need, amount } }));
export const openBook = (masterId, slot) => window.dispatchEvent(new CustomEvent("maszek:book", { detail: { masterId, slot } }));
export const openMaster = (masterId) => window.dispatchEvent(new CustomEvent("maszek:master", { detail: { masterId } }));
export const openWithdraw = () => window.dispatchEvent(new CustomEvent("maszek:withdraw"));

function useEvent(name, fn) {
    useEffect(() => {
        const h = (e) => fn(e.detail || {});
        window.addEventListener(name, h);
        return () => window.removeEventListener(name, h);
    }, [name, fn]);
}

export function Hero({ crumb, title, accent, text, children, aside, tall }) {
    return (
        <section className={`hero ${tall ? "hero-tall" : ""}`}>
            <div className="hero-bg" />
                <div className="wrap hero-in">
                    <div className="hero-main">
                        {crumb && <p className="crumb"><a href={href("/")}>Főoldal</a> / <b>{crumb}</b></p>}
                        <h1 className="hero-title">{title} {accent && <span>{accent}</span>}</h1>
                        {text && <p className="hero-text">{text}</p>}
                        {children}
                    </div>
                {aside && <div className="hero-aside">{aside}</div>}
             </div>
            <svg className="hero-wave" viewBox="0 0 1440 64" preserveAspectRatio="none" aria-hidden="true"><path fill="#F1EFE8" d="M0 30 C180 5 360 55 540 30 S900 5 1080 30 S1260 55 1440 30 V64 H0 Z" /></svg>
        </section>
    );
}

export function FavButton({ id, size = 40 }) {
    const { state, actions } = useApp();
    const on = state.favs.includes(id);
    return (
        <button type="button" className={`fav ${on ? "is-on" : ""}`} style={{ width: size, height: size }} aria-pressed={on} aria-label={on ? "Eltávolítás a kedvencek közül" : "Kedvenc"} onClick={(e) => {
            e.stopPropagation();
            actions.toggleFav(id);
        }}>
            <Icon name="heart" size={size * 0.5} fill={on ? "currentColor" : "none"} />
        </button>
    );
}

export function TopUpModal() {
    const { state, actions } = useApp();
    const [open, setOpen] = useState(false);
    const [amount, setAmount] = useState(10000);
    const [method, setMethod] = useState("Bankkártya •••• 4821");
    useEffect(() => {
        const c = (state.cards || []).find((x) => x.def);
        if (c) {
            setMethod(`Bankkártya •••• ${c.last4}`);
        }
    }, [state.cards]);
    const [step, setStep] = useState("form");
    const [need, setNeed] = useState(0);
    useEvent("maszek:topup", ({ need: n, amount: a }) => {
        const nn = n || 0;
        setNeed(nn);
        setAmount(a || (nn ? Math.max(5000, Math.ceil(nn / 5000) * 5000) : 10000));
        setStep("form");
        setOpen(true);
    });
    const valid = amount >= 1000 && amount <= 500000;
    const pay = () => {
        setStep("busy");
        setTimeout(async () => {
            const r = await actions.topUp(amount, method);
            if (r.ok) {
                setStep("done");
                setTimeout(() => setOpen(false), 1400);
            }
            else {
                setStep("form");
            }
        }, 900);
    };
    return (
        <Modal open={open} onClose={() => step !== "busy" && setOpen(false)} title="Tárca feltöltése"
        footer={step === "form" ? (<><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Mégsem</button><button type="button" className="btn btn-green btn-primary-ish" disabled={!valid} onClick={pay}>{fmtFt(amount || 0)} befizetése</button></>) : null}>
            {step === "form" && (
        <div className="stack">
            {need > 0 && <div className="note note-a"><Icon name="info" size={18} />A foglaláshoz még <b>{fmtFt(need)}</b> hiányzik a tárcádból.</div>}
            <div className="balance-line"><span>Jelenlegi egyenleg</span><b>{fmtFt(state.wallet.balance)}</b></div>
                    <label className="field">Összeg (Ft)
                <input className={`input ${valid ? "" : "is-bad"}`} inputMode="numeric" value={amount ? fmtNum(amount) : ""} onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "")) || 0)} />
                {!valid && <span className="err">Adj meg 1 000 és 500 000 Ft közötti összeget.</span>}
                    </label>
                    <div className="chips-row">{[5000, 10000, 20000, 50000].map((a) => (<button type="button" key={a} className={`chip ${amount === a ? "is-on" : ""}`} onClick={() => setAmount(a)}>{fmtNum(a)} Ft</button>))}</div>
                    <label className="field">Fizetési mód
                <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
                    {(state.cards || []).map((c) => <option key={c.id}>{`Bankkártya •••• ${c.last4}`}</option>)}
                            <option>Banki átutalás</option>
                        </select>
                    </label>
            <p className="hint"><Icon name="shield" size={14} style={{ display: "inline", verticalAlign: "-2px" }} /> Biztonságos fizetés. A tárcában lévő összeg bármikor kifizethető.</p>
        </div>
        )}
            {step === "busy" && <div className="state-box"><span className="spinner" /><b>Fizetés feldolgozása…</b><span className="hint">Kérjük, ne zárd be az ablakot.</span></div>}
            {step === "done" && <div className="state-box"><span className="okmark"><Icon name="check" size={34} stroke={3} /></span><b>Sikeres befizetés</b><span className="hint">{fmtFt(amount)} került a tárcádra.</span></div>}
        </Modal>
    );
}

export function WithdrawModal() {
    const { state, actions } = useApp();
    const [open, setOpen] = useState(false);
    const [amount, setAmount] = useState(0);
    useEvent("maszek:withdraw", () => {
        setAmount(state.wallet.balance);
        setOpen(true);
    });
    const valid = amount >= 1000 && amount <= state.wallet.balance;
    return (
        <Modal open={open} onClose={() => setOpen(false)} title="Kifizetés a bankszámlára"
            footer={<><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Mégsem</button><button type="button" className="btn btn-green" disabled={!valid} onClick={async () => {
            const r = await actions.withdraw(amount);
            if (r.ok) {
                    setOpen(false);
                }
        }}>Kifizetés kérése</button></>}>
        <div className="stack">
                <div className="balance-line"><span>Kifizethető egyenleg</span><b>{fmtFt(state.wallet.balance)}</b></div>
                <label className="field">Összeg (Ft)
                <input className={`input ${valid ? "" : "is-bad"}`} inputMode="numeric" value={amount ? fmtNum(amount) : ""} onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "")) || 0)} />
                {!valid && <span className="err">Legalább 1 000 Ft, legfeljebb az egyenleged.</span>}
                </label>
                <p className="hint">Az utalás 1–2 munkanapon belül érkezik meg a megadott bankszámlára. A zárolt foglaló nem fizethető ki.</p>
            </div>
        </Modal>
    );
}

export function BookModal() {
    const { state, actions } = useApp();
    const [open, setOpen] = useState(false);
    const [mid, setMid] = useState(null);
    const [pick, setPick] = useState(0);
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const m = mid ? masterById(mid) : null;
    useEvent("maszek:book", ({ masterId, slot }) => {
        setMid(masterId);
        setPick(slot || 0);
        setNote("");
        setBusy(false);
        setOpen(true);
    });
    if (!m) {
        return <Modal open={false} onClose={() => { }} title="Foglalás" />;
    }
    const deposit = Math.max(3000, Math.round(m.price * 0.3 / 500) * 500);
    const lack = Math.max(0, deposit - state.wallet.balance);
    const confirm = () => {
        setBusy(true);
        if (!m.slots[pick]) {
            return;
        }
        const [off, t] = m.slots[pick];
        actions.book(m.id, off, t, note).then((r) => {
            setBusy(false);
            if (r.ok) {
                setOpen(false);
                actions.toast(`Foglalás rögzítve: ${m.name}, ${slotLabel(off, t)}`);
                window.location.hash = `/megbizasaim?j=${r.id}`;
            }
            else if (r.need) {
                setOpen(false);
                openTopUp(r.need);
            }
        });
    };
    return (
        <Modal open={open} onClose={() => setOpen(false)} title="Időpont foglalása"
            footer={lack > 0
                ? (<><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Mégsem</button><button type="button" className="btn btn-primary" onClick={() => {
                    setOpen(false);
                    openTopUp(lack);
        }}>Tárca feltöltése</button></>)
        : (<><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Mégsem</button><button type="button" className="btn btn-primary" disabled={busy || !m.slots.length} onClick={confirm}>{busy ? "Foglalás…" : `Foglalok · ${fmtFt(deposit)} foglaló`}</button></>)}>
            <div className="stack">
            <div className="mini-master"><Avatar text={m.name.split(" ").map((p) => p[0]).join("")} size={52} /><span><b>{m.name}</b><small>{tradeById(m.trade).label} · {m.city} · <Icon name="star" size={12} fill="#E08A2B" style={{ display: "inline", color: "#E08A2B" }} /> {String(m.rating).replace(".", ",")}</small></span></div>
                <div>
                <div className="lbl">Válassz időpontot</div>
                    <div className="chips-row">{m.slots.map(([o, t], i) => (<button type="button" key={i} className={`slot ${pick === i ? "is-on" : ""}`} onClick={() => setPick(i)}>{slotLabel(o, t)}</button>))}</div>
            </div>
            <label className="field">Megjegyzés a mesternek (nem kötelező)
                <textarea className="input" rows="3" value={note} placeholder="Pl. a kapucsengő nem működik, hívj, ha megérkeztél." onChange={(e) => setNote(e.target.value)} />
                </label>
                <div className="sumbox">
                    <div><span>Kiállási díj</span><b>{fmtFt(m.price)}</b></div>
                    <div className="sum-hl"><span>Foglaló most (a tárcádból)</span><b>{fmtFt(deposit)}</b></div>
            </div>
            {lack > 0
                ? <div className="note note-a"><Icon name="info" size={18} />A tárcádban {fmtFt(state.wallet.balance)} van, a foglalóhoz még <b>{fmtFt(lack)}</b> kell.</div>
                    : <p className="hint"><Icon name="shield" size={14} style={{ display: "inline", verticalAlign: "-2px" }} /> A foglaló zárolva marad, és csak a munka jóváhagyásakor kerül a mesterhez. Lemondáskor visszakapod.</p>}
            </div>
        </Modal>
    );
}

export function MasterModal() {
    const { state } = useApp();
    const [open, setOpen] = useState(false);
    const [mid, setMid] = useState(null);
    useEvent("maszek:master", ({ masterId }) => {
        setMid(masterId);
        setOpen(true);
    });
    const m = mid ? masterById(mid) : null;
    if (!m) {
        return <Modal open={false} onClose={() => { }} title="Mester" />;
    }
    const rv = state.reviews.filter((r) => r.masterId === m.id);
    return (
        <Modal open={open} onClose={() => setOpen(false)} title="Mester profilja" wide
        footer={<><button type="button" className="btn btn-ghost" onClick={() => {
            setOpen(false);
            window.location.hash = "/megbizasaim";
            }}>Üzenet</button><button type="button" className="btn btn-primary" onClick={() => {
            setOpen(false);
            openBook(m.id);
            }}>Időpontot foglalok</button></>}>
            <div className="mp">
            <div className="mp-head">
                <Avatar text={m.name.split(" ").map((p) => p[0]).join("")} size={84} />
                <div>
                    <h3>{m.name}</h3>
                        <p className="sub">{tradeById(m.trade).label} · {m.city} · {String(m.distance).replace(".", ",")} km</p>
                    <div className="mp-meta"><span className="pill pill-g"><Icon name="shield" size={13} stroke={2.4} />Ellenőrzött</span><Stars value={m.rating} /> <b>{String(m.rating).replace(".", ",")}</b> <span className="sub">({m.reviews} értékelés)</span></div>
                </div>
                    <FavButton id={m.id} size={44} />
            </div>
            <p className="mp-bio">{m.bio}</p>
                <div className="mp-stats">
                    <div><b>{m.jobs}</b><span>elvégzett munka</span></div>
                    <div><b>{m.exp} év</b><span>tapasztalat</span></div>
                <div><b>{m.rating ? String(m.rating).replace(".", ",") : "–"}</b><span>értékelés</span></div>
                    <div><b>{fmtFt(m.price)}</b><span>kiállási díj</span></div>
                </div>
                <div className="chips-row">{m.tags.map((t) => <span className="tag" key={t}>{t}</span>)}{m.invoice && <span className="tag">Számlaadás</span>}{m.warranty && <span className="tag">Garancia</span>}</div>
            <div>
                    <div className="lbl">Legközelebbi szabad időpontok</div>
                    <div className="chips-row">{m.slots.map(([o, t], i) => (<button type="button" key={i} className="slot" onClick={() => {
                        setOpen(false);
                    openBook(m.id, i);
                    }}>{slotLabel(o, t)}</button>))}</div>
                </div>
                {rv.length > 0 && (
                    <div>
                        <div className="lbl">Az értékelésed</div>
                        {rv.map((r) => (<div className="rev" key={r.id}><Stars value={r.stars} /><p>{r.text}</p></div>))}
                    </div>
                )}
                <a className="mp-phone" href={`tel:${m.phone.replace(/\s/g, "")}`}><Icon name="phone" size={16} />{m.phone}</a>
            </div>
        </Modal>
    );
}

export function GlobalModals() {
    return (<><TopUpModal /><WithdrawModal /><BookModal /><MasterModal /></>);
}

export function longDate(isoStr) {
    const d = fromIso(isoStr);
    return `${MONTHS[d.getMonth()]} ${d.getDate()}., ${DOW_LONG[d.getDay()]}`;
}
export { isoPlus };