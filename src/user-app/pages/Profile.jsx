import React from "react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../store.jsx";
import { Avatar, Icon, Modal, Stars, Toggle, useCountUp, useReveal } from "../ui.jsx";
import { FavButton, openBook, openMaster, openTopUp, openWithdraw } from "../components.jsx";
import { MASTERS, dateLabel, fmtFt, fromIso, initials, masterById, MONTHS, timeAgo, tradeById } from "../data.js";
import { href } from "../router.jsx";

const SECTIONS = [
    ["tarca", "Virtuális tárca", "wallet"],
    ["adatok", "Személyes adatok", "user"],
    ["cimek", "Címeim", "pin"],
    ["kedvencek", "Kedvenc mestereim", "heart"],
    ["ertekelesek", "Értékeléseim", "star"],
    ["beallitasok", "Beállítások", "cog"]
];
const TXI = { topup: ["arrowUp", "in"], refund: ["arrowUp", "in"], deposit: ["arrowDown", "out"], payment: ["arrowDown", "out"], withdraw: ["bank", "out"] };

export default function Profile({ route }) {
    const { state, actions } = useApp();
    const ref = useReveal();
    const [active, setActive] = useState(route.query.s || "tarca");
    const bal = useCountUp(state.wallet.balance);
    const [txf, setTxf] = useState("all");
    const [edit, setEdit] = useState(false);
    const [draft, setDraft] = useState(state.user);
    const [addrM, setAddrM] = useState(false);
    const [addrF, setAddrF] = useState({ title: "", addr: "" });
    const [cardM, setCardM] = useState(false);
    const [cardF, setCardF] = useState({ num: "", exp: "", name: "" });
    const [pwM, setPwM] = useState(false);
    const [delM, setDelM] = useState(false);
    const [showAll, setShowAll] = useState(false);
    const refs = useRef({});

    const scrollTo = (id) => {
        const el = refs.current[id];
        if (el) {
            window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: "smooth" });
        }
    };
    useEffect(() => {
        if (route.query.s) {
            setTimeout(() => scrollTo(route.query.s), 300);
        }
    }, [route.query.s]);
    useEffect(() => {
        const on = () => {
            let cur = SECTIONS[0][0];
            SECTIONS.forEach(([id]) => {
                const el = refs.current[id];
                if (el && el.getBoundingClientRect().top < 160) {
                    cur = id;
                }
            });
            setActive(cur);
        };
        window.addEventListener("scroll", on, { passive: true });
        return () => window.removeEventListener("scroll", on);
    }, []);

    const jobsDone = state.jobs.filter((j) => j.status === "done").length;
    const tx = state.wallet.tx.filter((t) => txf === "all" || (txf === "in" ? t.amount > 0 : t.type === "deposit" || t.type === "payment")).slice(0, showAll ? 50 : 5);
    const toRate = state.jobs.filter((j) => j.status === "review");
    const cardOk = cardF.num.replace(/\D/g, "").length >= 15 && /^\d{2}\/\d{2}$/.test(cardF.exp) && cardF.name.trim().length > 2;
    const dr = (k) => (e) => setDraft({ ...draft, [k]: e.target.value });
    const saveUser = () => {
        if (draft.name.trim().length < 3) {
            return;
        }
        actions.updateUser({ name: draft.name.trim(), email: draft.email.trim(), phone: draft.phone.trim(), city: draft.city.trim() });
        setEdit(false);
    };
    const exportData = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify({ user: state.user, jobs: state.jobs, wallet: state.wallet, reviews: state.reviews }, null, 2)], { type: "application/json" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "maszek-adataim.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        actions.toast("Az adataid letöltése megkezdődött");
    };
    const since = fromIso(state.user.since);

    return (
        <div ref={ref} className="page-grow profile">
            <section className="hero hero-p">
          <div className="hero-bg" />
          <div className="wrap hero-in">
                    <div className="p-head">
                        <p className="crumb"><a href={href("/")}>Főoldal</a> / <b>Profil</b></p>
                        <div className="p-id">
                            <div className="p-av"><Avatar text={initials(state.user.name)} size={112} tone="brand" /><button type="button" className="cam" aria-label="Profilkép módosítása" onClick={() => actions.toast("A profilkép feltöltése hamarosan érkezik", "info")}><Icon name="camera" size={16} /></button></div>
                <div className="p-name">
                  <h1>{state.user.name || "Üdv a MASZEK-en!"}</h1>
                  <p>{state.user.city ? `${state.user.city} · ` : ""}tag {since.getFullYear()}. {MONTHS[since.getMonth()]} óta</p>
                            </div>
                            <div className="p-stats">
                                {[[state.jobs.length, "megbízás"], [jobsDone, "lezárt munka"], [state.reviews.length, "értékelés"], [state.favs.length, "kedvenc mester"]].map(([n, l]) => (<div className="glass glass-s" key={l}><b>{n}</b><span>{l}</span></div>))}
                            </div>
                        </div>
                    </div>
                </div>
                <svg className="hero-wave" viewBox="0 0 1440 64" preserveAspectRatio="none" aria-hidden="true"><path fill="#F1EFE8" d="M0 30 C180 5 360 55 540 30 S900 5 1080 30 S1260 55 1440 30 V64 H0 Z" /></svg>
            </section>
            <section className="wrap p-wrap">
                <aside className="p-menu card">
                    {SECTIONS.map(([id, l, ic]) => (
                        <button type="button" key={id} className={active === id ? "is-on" : ""} onClick={() => {
                            setActive(id);
                            scrollTo(id);
                        }}><Icon name={ic} size={20} /><span>{l}</span>{id === "tarca" && <em>{fmtFt(state.wallet.balance)}</em>}{id === "cimek" && <em>{state.addresses.length}</em>}{id === "kedvencek" && <em>{state.favs.length}</em>}{id === "ertekelesek" && <em>{state.reviews.length}</em>}</button>
                    ))}
                    <div className="p-menu-sep"><a href="../index.html"><Icon name="logout" size={20} />Kijelentkezés</a></div>
          </aside>
                <div className="p-main">
                    <section ref={(el) => {
                refs.current.tarca = el;
                    }} className="wallet-hero" data-reveal id="tarca">
                        <div className="wh-orb" />
              <div className="wh-top">
                <div><span className="eyebrow gl"><Icon name="wallet" size={18} />Virtuális tárca</span><div className="wh-bal">{fmtFt(bal)}</div><p>Szabadon felhasználható. Ezen felül <b>{fmtFt(state.wallet.held)}</b> foglalóként zárolva van megbízásokon.</p></div>
                <div className="wh-btns"><button type="button" className="btn btn-white btn-lg" onClick={() => openTopUp()}>Tárca feltöltése</button><button type="button" className="btn btn-line-w" onClick={openWithdraw} disabled={state.wallet.balance < 1000}>Kifizetés a bankszámlámra</button></div>
              </div>
              <div className="wh-bot"><span>Gyors feltöltés:</span>{[5000, 10000, 20000, 50000].map((a) => (<button type="button" key={a} onClick={() => openTopUp(0, a)}>{fmtFt(a)}</button>))}<em><Icon name="shield" size={16} />A foglaló csak a te jóváhagyásod után kerül a mesterhez.</em></div>
                    </section>
                    <div className="two-col" data-reveal>
                        <div className="card pad">
                            <div className="panel-head"><h2 className="h3">Tranzakciók</h2><div className="chips-row">{[["all", "Összes"], ["in", "Befizetés"], ["out", "Foglaló"]].map(([k, l]) => (<button type="button" key={k} className={`chip chip-s ${txf === k ? "is-on" : ""}`} onClick={() => setTxf(k)}>{l}</button>))}</div></div>
                            <div className="tx-list">
                                {tx.length === 0 && <p className="sub-s pad-y">Nincs ilyen tranzakció.</p>}
                                {tx.map((t, i) => {
                      const [ic, dir] = TXI[t.type] || ["arrowUp", "in"];
                                    return (
                                        <div className="tx" key={t.id} style={{ "--i": i }}><span className={`tx-ic ${dir}`}><Icon name={ic} size={18} stroke={2.4} /></span><span className="tx-t"><b>{t.title}</b><small>{timeAgo(t.ts)} · {t.meta}</small></span><b className={`tx-a ${t.amount > 0 ? "pos" : ""}`}>{t.amount > 0 ? "+ " : "− "}{fmtFt(Math.abs(t.amount))}</b></div>
                  );
                  })}
                </div>
                {state.wallet.tx.length > 5 && <button type="button" className="link-btn mt" onClick={() => setShowAll(!showAll)}>{showAll ? "Kevesebb" : "Összes tranzakció →"}</button>}
              </div>
                        <div className="card pad">
                <h2 className="h3">Fizetési módok</h2>
                            <div className="stack mt">
                                {(state.cards || []).map((c) => (
                                    <div className={`pm ${c.def ? "is-def" : ""}`} key={c.id}><span className="pm-ic">{c.brand}</span><span><b>Bankkártya •••• {c.last4}</b><small>{c.def ? "Alapértelmezett · " : ""}lejár {c.exp}</small></span><button type="button" className="icon-btn" aria-label="Kártya törlése" onClick={() => actions.removeCard(c.id)}><Icon name="trash" size={16} /></button></div>
                                ))}
                  <div className="pm"><span className="pm-ic pm-bank"><Icon name="bank" size={18} /></span><span><b>Banki átutalás</b><small>1–2 munkanap</small></span></div>
                                <button type="button" className="btn btn-ghost btn-block dashed" onClick={() => {
                      setCardF({ num: "", exp: "", name: "" });
                                    setCardM(true);
                                }}>+ Új kártya hozzáadása</button>
                </div>
                        </div>
                    </div>
                    <section ref={(el) => {
                        refs.current.adatok = el;
                    }} className="card pad" data-reveal id="adatok">
                        <div className="panel-head"><h2 className="h3">Személyes adatok</h2>{edit ? <div className="btn-row"><button type="button" className="btn btn-ghost btn-sm" onClick={() => {
                            setDraft(state.user);
                            setEdit(false);
                        }}>Mégsem</button><button type="button" className="btn btn-green btn-sm" onClick={saveUser}>Mentés</button></div> : <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
                  setDraft(state.user);
                            setEdit(true);
              }}><Icon name="edit" size={15} />Szerkesztés</button>}</div>
                        <div className="two mt">
                            {[["name", "Teljes név"], ["email", "E-mail cím", true], ["phone", "Telefonszám", true], ["city", "Település"]].map(([k, l, v]) => (
                                <label className="field" key={k}>{l}
                    <span className="ro"><input className="input" value={edit ? draft[k] : state.user[k]} readOnly={!edit} onChange={dr(k)} /></span>
                                </label>
                            ))}
                        </div>
                        <div className="pw"><span><b>Jelszó</b></span><button type="button" className="link-btn t-text" onClick={() => setPwM(true)}>Jelszó módosítása</button></div>
            </section>
            <section ref={(el) => {
                refs.current.cimek = el;
            }} className="card pad" data-reveal id="cimek">
                        <div className="panel-head"><h2 className="h3">Címeim</h2><button type="button" className="btn btn-primary btn-sm" onClick={() => {
                  setAddrF({ title: "", addr: "" });
                            setAddrM(true);
                        }}><Icon name="plus" size={15} stroke={2.6} />Új cím</button></div>
              <div className="two mt">
                            {state.addresses.length === 0 && <p className="sub-s">Még nincs megadott címed. Add meg a lakcímed, hogy a térkép és az ajánlatkérés a közeledben keressen.</p>}
                            {state.addresses.map((a) => (
                                <div className={`addr ${a.def ? "is-def" : ""}`} key={a.id}><div className="addr-top"><b>{a.title}</b>{a.def && <span className="pill pill-g">Alapértelmezett</span>}</div><p>{a.addr}</p><div className="btn-row">{!a.def && <button type="button" className="link-btn" onClick={() => actions.defaultAddress(a.id)}>Legyen alapértelmezett</button>}<button type="button" className="link-btn t-text" onClick={() => actions.removeAddress(a.id)}>Törlés</button></div></div>
                            ))}
                        </div>
                    </section>
                    <section ref={(el) => {
                        refs.current.kedvencek = el;
                    }} className="card pad" data-reveal id="kedvencek">
                        <div className="panel-head"><h2 className="h3">Kedvenc mestereim</h2><a className="link" href={href("/mesterek")}>Mesterek böngészése →</a></div>
                        {state.favs.length === 0 ? <p className="sub-s mt">Még nincs kedvenc mestered. A szív ikonnal mentheted el őket.</p> : (
                <div className="fav-grid mt">
                                {state.favs.map((id) => {
                                    const m = masterById(id);
                      return (
                    <div className="favcard" key={id}><div className="favcard-x"><FavButton id={id} size={34} /></div><button type="button" className="favcard-av" onClick={() => openMaster(id)}><Avatar text={initials(m.name)} size={64} /></button><b>{m.name}</b><small>{tradeById(m.trade).label}</small><button type="button" className="btn btn-primary btn-sm btn-block" onClick={() => openBook(id)}>Foglalok</button></div>
                  );
                                })}
                            </div>
                        )}
                    </section>
                    <section ref={(el) => {
                refs.current.ertekelesek = el;
                    }} className="card pad" data-reveal id="ertekelesek">
              <h2 className="h3">Értékeléseim</h2>
              {toRate.map((j) => (<div className="torate" key={j.id}><span><b>Értékelésre vár:</b> {j.title} · {masterById(j.masterId).name}</span><a className="btn btn-sm btn-primary" href={href(`/megbizasaim?j=${j.id}`)}>Értékelek</a></div>))}
                        <div className="stack mt">
                            {state.reviews.map((r) => (<div className="rev rev-b" key={r.id}><div className="rev-top"><b>{masterById(r.masterId).name} · {r.job}</b><small>{dateLabel(r.date)}</small></div><Stars value={r.stars} size={16} /><p>{r.text || "Értékelés szöveg nélkül."}</p></div>))}
                            {state.reviews.length === 0 && <p className="sub-s">Még nem írtál értékelést.</p>}
                        </div>
            </section>
            <section ref={(el) => {
                refs.current.beallitasok = el;
                    }} className="card pad" data-reveal id="beallitasok">
              <h2 className="h3">Beállítások</h2>
                        <div className="set-list mt">
                            {[["email", "E-mail értesítések", "Új ajánlatok, üzenetek és emlékeztetők"], ["push", "Push értesítések", "Azonnali jelzés a telefonodon"], ["sms", "SMS emlékeztető", "Egy nappal az időpont előtt"], ["news", "Hírlevél", "Tippek és akciók havonta egyszer"]].map(([k, t, s]) => (
                                <div className="set" key={k}><span><b>{t}</b><small>{s}</small></span><Toggle on={!!state.settings[k]} onChange={() => actions.toggleSetting(k)} label={t} /></div>
                            ))}
                            <div className="set"><span><b>Nyelv</b><small>Magyar</small></span><span className="pill pill-n">HU</span></div>
              </div>
              <div className="btn-row mt wrapr"><button type="button" className="btn btn-ghost btn-sm" onClick={exportData}>Adataim letöltése</button><button type="button" className="btn btn-ghost btn-sm danger" onClick={() => setDelM(true)}>Fiók törlése</button></div>
                    </section>
                </div>
            </section>

            <Modal open={addrM} onClose={() => setAddrM(false)} title="Új cím" footer={<><button type="button" className="btn btn-ghost" onClick={() => setAddrM(false)}>Mégsem</button><button type="button" className="btn btn-primary" disabled={addrF.title.trim().length < 2 || addrF.addr.trim().length < 6} onClick={() => {
                actions.addAddress(addrF.title.trim(), addrF.addr.trim());
                setAddrM(false);
            }}>Mentés</button></>}>
                <div className="stack"><label className="field">Megnevezés<input className="input" value={addrF.title} onChange={(e) => setAddrF({ ...addrF, title: e.target.value })} placeholder="Pl. Nyaraló" /></label><label className="field">Cím<input className="input" value={addrF.addr} onChange={(e) => setAddrF({ ...addrF, addr: e.target.value })} placeholder="9700 Szombathely, Fő tér 1." /></label></div>
        </Modal>
            <Modal open={cardM} onClose={() => setCardM(false)} title="Új bankkártya" footer={<><button type="button" className="btn btn-ghost" onClick={() => setCardM(false)}>Mégsem</button><button type="button" className="btn btn-green" disabled={!cardOk} onClick={() => {
                const n = cardF.num.replace(/\D/g, "");
                actions.addCard({ brand: n[0] === "5" ? "MC" : "VISA", last4: n.slice(-4), exp: cardF.exp });
                setCardM(false);
            }}>Kártya mentése</button></>}>
                <div className="stack">
                    <label className="field">Kártyaszám<input className="input" inputMode="numeric" placeholder="1234 5678 9012 3456" value={cardF.num} onChange={(e) => setCardF({ ...cardF, num: e.target.value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim() })} /></label>
                    <div className="two"><label className="field">Lejárat (HH/ÉÉ)<input className="input" inputMode="numeric" placeholder="08/28" value={cardF.exp} onChange={(e) => {
                        let v = e.target.value.replace(/\D/g, "").slice(0, 4);
                        if (v.length > 2) {
                v = `${v.slice(0, 2)}/${v.slice(2)}`;
                        }
                setCardF({ ...cardF, exp: v });
                    }} /></label><label className="field">Név a kártyán<input className="input" value={cardF.name} onChange={(e) => setCardF({ ...cardF, name: e.target.value })} placeholder="KOVACS PETER" /></label></div>
                    <p className="hint"><Icon name="shield" size={14} style={{ display: "inline", verticalAlign: "-2px" }} /> Ez egy bemutató felület, valódi kártyaadatot ne adj meg.</p>
                </div>
            </Modal>
        <Modal open={pwM} onClose={() => setPwM(false)} title="Jelszó módosítása" footer={<><button type="button" className="btn btn-ghost" onClick={() => setPwM(false)}>Mégsem</button><button type="button" className="btn btn-primary" onClick={() => {
                setPwM(false);
                actions.toast("A jelszó módosítása a bejelentkezés bekötése után lesz elérhető", "info");
            }}>Mentés</button></>}>
                <div className="stack"><label className="field">Jelenlegi jelszó<input className="input" type="password" /></label><label className="field">Új jelszó<input className="input" type="password" /></label></div>
            </Modal>
            <Modal open={delM} onClose={() => setDelM(false)} title="Fiók törlése" footer={<><button type="button" className="btn btn-ghost" onClick={() => setDelM(false)}>Megtartom</button><button type="button" className="btn btn-primary" onClick={() => {
                setDelM(false);
                actions.deleteAccount();
            }}>Törlés</button></>}>
                <p className="sub">Biztosan törölni szeretnéd a fiókodat? A fiókod és minden hozzá tartozó adat (megbízások, tárca, címek) véglegesen törlődik az adatbázisból.</p>
            </Modal>
        </div>
    );
}