import React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../store.jsx";
import { Icon } from "../ui.jsx";
import { Hero, openTopUp } from "../components.jsx";
import { MASTERS, TRADES, estimate, fmtFt, fmtNum, tradeById, initials } from "../data.js";
import { href } from "../router.jsx";

const STEPS = [
    { t: "Szakma", s: "Kit keresel?" },
    { t: "Leírás", s: "Mi a munka?" },
    { t: "Időpont és ár", s: "Mikor, mennyiért?" },
    { t: "Hely", s: "Hol és kinek?" }
];
const DAYS = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"];

export default function Request({ route }) {
    const { state, actions } = useApp();
    const [step, setStep] = useState(route.query.t ? 1 : 0);
    const [dir, setDir] = useState(1);
    const [trade, setTrade] = useState(route.query.t || "");
    const [title, setTitle] = useState("");
    const [desc, setDesc] = useState("");
    const [photos, setPhotos] = useState([]);
    const [urg, setUrg] = useState("week");
    const [days, setDays] = useState(["Kedd", "Csütörtök", "Péntek"]);
    const [qty, setQty] = useState(Number(route.query.a) || 30);
    const [lo, setLo] = useState("");
    const [hi, setHi] = useState("");
    const [addr, setAddr] = useState(state.addresses.find((a) => a.def)?.id || "new");
    const [newAddr, setNewAddr] = useState("");
    const [aud, setAud] = useState("all");
    const [touched, setTouched] = useState({});
    const [done, setDone] = useState(null);
    const fileRef = useRef(null);

    const [elo, ehi] = trade ? estimate(trade, qty) : [0, 0];
    useEffect(() => {
        if (trade && !lo && !hi) { }
    }, [trade]);

    const errs = {
        trade: !trade ? "Válassz szakmát, hogy a megfelelő mesterek lássák a kérésed." : "",
        title: title.trim().length < 5 ? "Adj a munkának rövid címet (legalább 5 karakter)." : "",
        desc: desc.trim().length < 15 ? "Írj legalább egy-két mondatot a munkáról (min. 15 karakter)." : "",
        days: !days.length ? "Jelölj meg legalább egy kedvező napot." : "",
        budget: lo && hi && Number(lo) > Number(hi) ? "A minimum nem lehet nagyobb a maximumnál." : "",
        addr: addr === "new" && newAddr.trim().length < 6 ? "Add meg a munka helyszínét." : ""
    };
    const stepOk = [!errs.trade, !errs.title && !errs.desc, !errs.days && !errs.budget, !errs.addr];
    const go = (n) => {
        setDir(n > step ? 1 : -1);
        setStep(n);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const next = () => {
        setTouched((t) => ({ ...t, [step]: true }));
        if (stepOk[step]) {
            go(step + 1);
        }
    };
    const submit = async () => {
        setTouched((t) => ({ ...t, 3: true }));
        if (!stepOk[3]) {
            return;
        }
        const a = addr === "new" ? newAddr.trim() : state.addresses.find((x) => x.id === addr).addr;
        if (addr === "new") {
            await actions.addAddress("Munka helyszíne", a);
        }
        const id = await actions.createJob({ title: title.trim(), desc: desc.trim(), trade, address: a, budgetLow: Number(lo) || elo, budgetHigh: Number(hi) || ehi, urgency: urg, photos: photos.length });
        if (id) {
            setDone(id);
        }
    };
    const addFiles = (files) => {
        const arr = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, 6 - photos.length).map((f) => ({ id: Math.random().toString(36).slice(2), url: URL.createObjectURL(f), name: f.name }));
        setPhotos((p) => [...p, ...arr]);
    };
    const show = (n) => touched[n];
    const unit = ["festes", "kom", "takaritas"].includes(trade) ? "m²" : "munkaóra";

    if (done) {
        return (
            <div className="page-grow">
                <section className="wrap done-wrap">
                    <div className="done-card card">
                        <span className="okmark okmark-l"><Icon name="check" size={44} stroke={3} /></span>
              <h1 className="h2">Meghirdetve!</h1>
              <p className="sub">A „{title}" munkádat megkapták a környékbeli {tradeById(trade).label.toLowerCase()} mesterek. Az első ajánlatok pár másodpercen belül megérkeznek, értesítést kapsz róluk.</p>
              <div className="done-steps"><div><Icon name="bell" size={20} />Értesítünk, ha jön ajánlat</div><div><Icon name="compare" size={20} />Hasonlítsd össze az árakat</div><div><Icon name="shield" size={20} />Fizess biztonságosan a tárcából</div></div>
                        <div className="btn-row center"><a className="btn btn-ghost" href={href("/")}>Főoldal</a><a className="btn btn-primary" href={href(`/megbizasaim?j=${done}`)}>Megnézem az ajánlatokat</a></div>
                    </div>
                </section>
        </div>
        );
    }

    return (
        <div className="page-grow">
            <Hero crumb="Munkát kérek" title="Írd le a munkát, a mesterek" accent="ajánlatot adnak" text="Ingyenes és kötelezettség nélküli. Átlagosan 3 ajánlatot kapsz 2 órán belül."
        aside={<div className="hero-stats"><div className="glass glass-s"><b>2 óra</b><span>átlagos első válasz</span></div><div className="glass glass-s"><b>4,8</b><span>mesterek átlagos értékelése</span></div></div>} />
            <section className="wrap req-wrap">
                <ol className="stepper card" aria-label="Lépések">
                    {STEPS.map((s, i) => (
                        <li key={s.t} className={`${i === step ? "is-cur" : ""} ${i < step ? "is-done" : ""}`}>
                            <button type="button" disabled={i > step && !stepOk.slice(0, i).every(Boolean)} onClick={() => go(i)}>
                                <span className="st-n">{i < step ? <Icon name="check" size={16} stroke={3.4} /> : i + 1}</span>
                <span className="st-t"><b>{s.t}</b><small>{s.s}</small></span>
                            </button>
                            {i < STEPS.length - 1 && <i className="st-line"><i style={{ transform: `scaleX(${i < step ? 1 : 0})` }} /></i>}
            </li>
          ))}
                </ol>
                <div className="req-grid">
          <form className="req-form" onSubmit={(e) => e.preventDefault()}>
                        <div key={step} className={`req-step ${dir > 0 ? "from-r" : "from-l"}`}>
              {step === 0 && (
                <div className="card pad">
                  <h2 className="h3">1. Milyen mesterre van szükséged?</h2>
                  <p className="sub req-sub">Válassz szakmát, így a megfelelő mesterek kapják meg a kérésed.</p>
                                    <div className="trade-pick">
                                        {TRADES.map((t) => (
                                            <button type="button" key={t.id} className={`tp ${trade === t.id ? "is-on" : ""}`} onClick={() => setTrade(t.id)}>
                                                <span><Icon path={t.icon} size={24} /></span><b>{t.label}</b><small>{MASTERS.filter((m) => m.trade === t.id).length} mester a környéken</small>
                      </button>
                                        ))}
                                    </div>
                  {show(0) && errs.trade && <p className="err">{errs.trade}</p>}
                                </div>
                            )}
              {step === 1 && (
                <div className="card pad">
                  <h2 className="h3">2. Mi a munka?</h2>
                  <p className="sub req-sub">Minél részletesebb a leírás, annál pontosabb ajánlatot kapsz.</p>
                  <div className="stack">
                                        <label className="field">Rövid cím<input className={`input ${show(1) && errs.title ? "is-bad" : ""}`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Pl. 3 új konnektor beépítése a nappaliba" maxLength={80} />{show(1) && errs.title && <span className="err">{errs.title}</span>}</label>
                                        <label className="field">Részletes leírás<textarea className={`input ${show(1) && errs.desc ? "is-bad" : ""}`} rows="5" maxLength={1000} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Írd le a méreteket, az anyagokat, és hogy mi van a fal mögött. Ami fontos a mesternek." />
                      <span className="field-meta"><span className="hint">Tipp: egy fotó többet ér ezer szónál.</span><span className="hint">{desc.length} / 1000</span></span>
                                            {show(1) && errs.desc && <span className="err">{errs.desc}</span>}</label>
                    <div>
                      <div className="lbl">Fotók <span className="hint">(ajánlott, így 2× több ajánlat érkezik)</span></div>
                                            <div className="photos">
                                                {photos.map((p) => (<div className="ph" key={p.id}><img src={p.url} alt={p.name} /><button type="button" aria-label="Fotó törlése" onClick={() => setPhotos((x) => x.filter((y) => y.id !== p.id))}><Icon name="x" size={14} stroke={3} /></button></div>))}
                                                {photos.length < 6 && (
                                                    <button type="button" className="ph-add" onClick={() => fileRef.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => {
                              e.preventDefault();
                              addFiles(e.dataTransfer.files);
                          }}>
                            <Icon name="upload" size={26} /><span>Feltöltés</span><small>vagy húzd ide</small>
                                                    </button>
                                                )}
                                            </div>
                      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => {
                          addFiles(e.target.files);
                          e.target.value = "";
                      }} />
                    </div>
                                    </div>
                </div>
              )}
              {step === 2 && (
                <div className="card pad">
                  <h2 className="h3">3. Mikorra és mennyiért?</h2>
                                    <p className="sub req-sub">Segít a mestereknek reális ajánlatot adni.</p>
                                    <div className="stack">
                                        <div className="urg">
                                            {[["hot", "Sürgős", "Ma vagy holnap"], ["week", "Ezen a héten", "A következő 7 napban"], ["flex", "Rugalmas", "Nincs határidő"]].map(([k, t, s]) => (
                        <button type="button" key={k} className={urg === k ? "is-on" : ""} onClick={() => setUrg(k)}><b>{t}</b><small>{s}</small></button>
                                            ))}
                                        </div>
                                        <div><div className="lbl">Kedvező napok</div><div className="chips-row">{DAYS.map((d) => (<button type="button" key={d} className={`chip ${days.includes(d) ? "is-on" : ""}`} onClick={() => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]))}>{d}</button>))}</div>{show(2) && errs.days && <p className="err">{errs.days}</p>}</div>
                    <label className="field est-range">Mennyiség: <b>{qty} {unit}</b><input type="range" className="range" min="5" max="200" step="5" value={qty} onChange={(e) => setQty(Number(e.target.value))} /></label>
                                        <div className="two">
                                            <label className="field">Költségkeret – tól (Ft)<input className="input" inputMode="numeric" placeholder={trade ? fmtNum(elo) : "30 000"} value={lo ? fmtNum(lo) : ""} onChange={(e) => setLo(e.target.value.replace(/\D/g, ""))} /></label>
                                            <label className="field">Költségkeret – ig (Ft)<input className="input" inputMode="numeric" placeholder={trade ? fmtNum(ehi) : "60 000"} value={hi ? fmtNum(hi) : ""} onChange={(e) => setHi(e.target.value.replace(/\D/g, ""))} /></label>
                    </div>
                    {errs.budget && <p className="err">{errs.budget}</p>}
                                        <p className="hint">A keret nem kötelező. A hasonló munkák várható ára: <b>{fmtNum(elo)} – {fmtNum(ehi)} Ft</b>.</p>
                  </div>
                </div>
              )}
              {step === 3 && (
                <div className="card pad">
                  <h2 className="h3">4. Hol és kinek?</h2>
                                    <p className="sub req-sub">A pontos címet a mester csak a foglalás után látja.</p>
                                    <div className="stack">
                                        <div className="radios">
                      {state.addresses.map((a) => (<button type="button" key={a.id} className={`radio ${addr === a.id ? "is-on" : ""}`} onClick={() => setAddr(a.id)}><i /><span><b>{a.title}</b><small>{a.addr}</small></span></button>))}
                      <button type="button" className={`radio ${addr === "new" ? "is-on" : ""}`} onClick={() => setAddr("new")}><i /><span><b>Új cím</b><small>Település, utca, házszám</small></span></button>
                                        </div>
                                        {addr === "new" && <label className="field">Új cím<input className={`input ${show(3) && errs.addr ? "is-bad" : ""}`} value={newAddr} onChange={(e) => setNewAddr(e.target.value)} placeholder="9700 Szombathely, Fő tér 1." />{show(3) && errs.addr && <span className="err">{errs.addr}</span>}</label>}
                    <div><div className="lbl">Ki jelentkezhet?</div>
                      <div className="two">
                        <button type="button" className={`opt ${aud === "all" ? "is-on" : ""}`} onClick={() => setAud("all")}><b>Minden megfelelő mester</b><small>Gyorsabb és több ajánlat, ajánlott.</small></button>
                        <button type="button" className={`opt ${aud === "fav" ? "is-on" : ""}`} onClick={() => setAud("fav")}><b>Csak kedvenceim</b><small>{state.favs.length} kedvenc mester kapja meg.</small></button>
                                            </div>
                                        </div>
                  </div>
                </div>
                            )}
                        </div>
                        <div className="req-nav">
                            <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => go(step - 1)}>Vissza</button>
              {step < 3 ? <button type="button" className="btn btn-primary" onClick={next}>Tovább: {STEPS[step + 1].t.toLowerCase()} →</button> : <button type="button" className="btn btn-primary btn-lg" onClick={submit}>Munka meghirdetése</button>}
                        </div>
                    </form>
          <aside className="req-side">
                        <div className="card pad sum">
              <h2 className="h3-s">Összegzés</h2>
                            <dl>
                                <div><dt>Szakma</dt><dd>{trade ? tradeById(trade).label : "–"}</dd></div>
                                <div><dt>Munka</dt><dd>{title || "–"}</dd></div>
                                <div><dt>Határidő</dt><dd>{{ hot: "Sürgős", week: "Ezen a héten", flex: "Rugalmas" }[urg]}</dd></div>
                <div><dt>Hely</dt><dd>{addr === "new" ? (newAddr || "–") : state.addresses.find((a) => a.id === addr)?.addr}</dd></div>
                <div><dt>Fotó</dt><dd>{photos.length} db</dd></div>
              </dl>
              <div className="sum-est"><small>Várható ár a környéken</small><b>{trade ? `${fmtNum(elo)} – ${fmtNum(ehi)} Ft` : "Válassz szakmát"}</b></div>
              <div className="note"><Icon name="shield" size={18} />Fizetni csak a foglaláskor kell, a tárcádból. Egyenleg: <b>{fmtFt(state.wallet.balance)}</b></div>
                        </div>
                        <div className="card pad how-s">
                            <h2 className="h3-s">Mi történik ezután?</h2>
                            {[["Értesítjük a mestereket.", "A szakmához és körzethez illők azonnal látják."], ["Ajánlatok érkeznek.", "Átlag 2 órán belül az első."], ["Te döntesz.", "Összehasonlítod, chatelsz, választasz."]].map(([t, x], i) => (<div className="how-step" key={t}><span className="how-n">{i + 1}</span><div><b>{t}</b><p>{x}</p></div></div>))}
                        </div>
                    </aside>
                </div>
            </section>
        </div>
    );
}