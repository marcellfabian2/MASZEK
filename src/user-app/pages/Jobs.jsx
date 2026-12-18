import React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../store.jsx";
import { Avatar, Empty, Icon, Modal, Stars } from "../ui.jsx";
import { openBook, openMaster, openTopUp } from "../components.jsx";
import { DOW_3, dateLabel, fmtFt, fromIso, initials, masterById, slotLabel, timeAgo, tradeById, MONTHS, pad } from "../data.js";
import { href } from "../router.jsx";

const STATUS = {
    open: { label: "Ajánlatra vár", cls: "pill-t" },
    progress: { label: "Folyamatban", cls: "pill-g" },
    review: { label: "Értékelésre vár", cls: "pill-a" },
    done: { label: "Lezárt", cls: "pill-n" },
    cancelled: { label: "Lemondva", cls: "pill-n" }
};
const TABS = [
    ["all", "Összes"], ["open", "Ajánlatra vár"], ["progress", "Folyamatban"], ["review", "Értékelésre vár"], ["done", "Lezárt"]
];
const hhmm = (ts) => {
    const d = new Date(ts);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function Jobs({ route }) {
    const { state, actions } = useApp();
    const [filter, setFilter] = useState(route.query.f || "all");
    const [sel, setSel] = useState(route.query.j || state.jobs.find((j) => j.status === "progress")?.id || state.jobs[0]?.id);
    const [pane, setPane] = useState(route.query.chat ? "chat" : route.query.j ? "detail" : "list");
    const [q, setQ] = useState("");
    useEffect(() => {
        if (route.query.f) {
            setFilter(route.query.f);
        }
        if (route.query.j) {
            setSel(route.query.j);
            setPane(route.query.chat ? "chat" : "detail");
        }
        else if (route.query.f) {
            setPane("list");
        }
    }, [route.query.j, route.query.f, route.query.chat]);

    const counts = useMemo(() => {
        const c = { all: state.jobs.length, open: 0, progress: 0, review: 0, done: 0 };
        state.jobs.forEach((j) => {
            if (j.status === "cancelled") {
                c.done += 1;
            } else {
                c[j.status] += 1;
            }
        });
        return c;
    }, [state.jobs]);
    const list = state.jobs.filter((j) => {
        if (filter !== "all" && !(filter === "done" ? (j.status === "done" || j.status === "cancelled") : j.status === filter)) {
            return false;
        }
        if (q && !`${j.title} ${j.masterId ? masterById(j.masterId).name : ""}`.toLowerCase().includes(q.toLowerCase())) {
            return false;
        }
        return true;
    });
    const job = state.jobs.find((j) => j.id === sel) || list[0] || null;

    useEffect(() => {
        if (job && pane === "chat") {
            actions.markRead(job.id);
        }
    }, [job?.id, pane, job?.messages.length]);
    useEffect(() => {
        if (job && window.matchMedia("(min-width:1280px)").matches) {
            actions.markRead(job.id);
    }
    }, [job?.id]);

    const open = (id) => {
        setSel(id);
        setPane("detail");
    };

  return (
        <div className="jobs" data-pane={pane}>
            <div className="jobs-bar">
                <div className="jobs-title"><h1>Megbízásaim</h1>
                    <div className="jtabs" role="tablist">{TABS.map(([k, l]) => (<button type="button" role="tab" aria-selected={filter === k} key={k} className={filter === k ? "is-on" : ""} onClick={() => {
                        setFilter(k);
                  setPane("list");
              }}>{l}<span>{counts[k]}</span></button>))}</div>
                </div>
            <a className="btn btn-primary btn-sm" href={href("/munka")}><Icon name="plus" size={16} stroke={2.6} />Új munka</a>
            </div>
            <div className="jobs-body">
                <aside className="jlist">
                  <label className="jsearch"><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Keresés a megbízásokban" aria-label="Keresés a megbízásokban" /></label>
                    <div className="jlist-in">
                        {list.length === 0 && (state.jobs.length === 0
                            ? <Empty icon="list" title="Még nincs megbízásod" text="Kérj ajánlatot egy munkára, vagy foglalj időpontot egy mesterhez. Itt követheted majd az állapotukat." action={<a className="btn btn-primary" href={href("/munka")}>Munkát kérek</a>} />
                            : <Empty icon="list" title="Nincs megbízás" text="Ebben a kategóriában nincs találat." />)}
                        {list.map((j, i) => {
                            const m = j.masterId ? masterById(j.masterId) : null;
                            const st = STATUS[j.status];
                          return (
                                <button type="button" key={j.id} className={`jitem ${job && job.id === j.id ? "is-on" : ""}`} style={{ "--i": i }} onClick={() => open(j.id)}>
                                    <span className="jitem-top"><span className={`pill ${st.cls}`}>{j.status === "open" && j.offers.length ? `${j.offers.length} új ajánlat` : st.label}</span><small>{j.date ? `${dateLabel(j.date)}${j.time ? ` ${j.time}` : ""}` : timeAgo(j.createdAt)}</small></span>
                                <b>{j.title}</b>
                                    <span className="jitem-bot"><span>{m ? m.name : "Várakozás a mesterekre"}</span>{j.unread > 0 && <i className="unread">{j.unread}</i>}</span>
                                </button>
                            );
                        })}
                    </div>
                </aside>
                {job ? <Detail key={job.id} job={job} onChat={() => setPane("chat")} onBack={() => setPane("list")} /> : <div className="jdetail"><Empty icon="list" title={state.jobs.length ? "Válassz egy megbízást" : "Itt jelennek meg a részletek"} text={state.jobs.length ? undefined : "A megbízásaid állapota, ajánlatai és a chat egy helyen lesz látható."} /></div>}
                {job ? <Chat key={`c${job.id}`} job={job} onBack={() => setPane("detail")} /> : <div className="jchat" />}
            </div>
        </div>
    );
}

function Timeline({ job }) {
    const s = job.status;
    const idx = s === "open" ? 1 : s === "progress" ? 3 : s === "review" ? 4 : s === "done" ? 5 : 1;
    const steps = [["Meghirdetve", dateLabel(new Date(job.createdAt).toISOString().slice(0, 10))], ["Ajánlat elfogadva", job.masterId ? "" : ""], ["Időpont egyeztetve", job.date ? dateLabel(job.date) : ""], ["Folyamatban", job.date && s === "progress" ? `${dateLabel(job.date)} ${job.time}` : ""], ["Lezárás és értékelés", ""]];
    return (
      <ol className="tline">
            {steps.map(([t, d], i) => (
                <li key={t} className={i < idx ? "is-done" : i === idx ? "is-cur" : ""}>
            <i className="tl-l tl-l1" /><i className="tl-l tl-l2" />
                    <span className="tl-dot">{i < idx && <Icon name="check" size={14} stroke={4} />}</span>
                    <b>{t}</b><small>{d}</small>
                </li>
            ))}
        </ol>
    );
}

function Detail({ job, onChat, onBack }) {
    const { state, actions } = useApp();
    const m = job.masterId ? masterById(job.masterId) : null;
    const [finish, setFinish] = useState(false);
    const [cancel, setCancel] = useState(false);
    const [resched, setResched] = useState(false);
    const [stars, setStars] = useState(5);
    const [text, setText] = useState("");
    const [pick, setPick] = useState(0);
    const rest = Math.max(0, job.price - job.deposit);
    const st = STATUS[job.status];

    const accept = async (o) => {
        const r = await actions.acceptOffer(job.id, o.id);
        if (!r.ok && r.need) {
        openTopUp(r.need);
        }
    };
    const complete = async () => {
        const r = await actions.completeJob(job.id, stars, text);
        setFinish(false);
        if (!r.ok && r.need) {
        openTopUp(r.need);
        }
    };

    return (
        <section className="jdetail">
            <div className="jd-nav">
                <button type="button" className="icon-btn jback" onClick={onBack} aria-label="Vissza a listához"><Icon name="chevL" size={20} stroke={2.4} /></button>
          <div className="pane-tabs"><button type="button" className="is-on">Részletek</button>{m && <button type="button" onClick={onChat}>Chat{job.unread > 0 && <i className="unread">{job.unread}</i>}</button>}</div>
            </div>
        <div className="jd-head">
                <div>
            <div className="jd-meta"><span className={`pill ${st.cls}`}>{st.label}</span><span className="sub-s">Azonosító: #MSZ-{job.id.replace(/\D/g, "").slice(-4).padStart(4, "0") || "2481"}</span></div>
                    <h2>{job.title}</h2>
            <p className="sub">{tradeById(job.trade).label} · {job.address}</p>
                </div>
                <div className="btn-row">
            {job.status === "progress" && (<><button type="button" className="btn btn-ghost btn-sm" onClick={() => {
                setPick(0);
                setResched(true);
            }}>Időpont módosítása</button><button type="button" className="btn btn-green btn-sm" onClick={() => setFinish(true)}>Munka lezárása és fizetés</button></>)}
                    {job.status === "review" && <span className="sub-s">Értékeld a munkát lent</span>}
          </div>
            </div>

        <Timeline job={job} />

        {job.status === "open" && (
                <div className="card pad offers">
                    <h3 className="h3-s">Beérkezett ajánlatok</h3>
                    {job.offers.length === 0 && (<div className="waiting"><span className="spinner" /><div><b>Mesterek értesítése folyamatban…</b><p className="sub-s">Az első ajánlatok általában pár percen belül megérkeznek. Értesítünk.</p></div></div>)}
                    <div className="offer-list">
                        {job.offers.map((o, i) => {
                            const om = masterById(o.masterId);
                            return (
                                <article className="offer" key={o.id} style={{ "--i": i }}>
                  <Avatar text={initials(om.name)} size={52} />
                  <div className="offer-main"><div className="offer-top"><b>{om.name}</b><span className="rate-row"><Icon name="star" size={13} fill="#E08A2B" style={{ color: "#E08A2B" }} />{String(om.rating).replace(".", ",")} <span className="sub-s">({om.reviews})</span></span></div>
                  <p className="sub-s">{om.city} · {String(om.distance).replace(".", ",")} km</p><p className="offer-note">„{o.note}"</p><span className="slot">{slotLabel(o.offset, o.time)}</span></div>
                  <div className="offer-side"><b className="offer-price">{fmtFt(o.price)}</b><button type="button" className="btn btn-primary btn-sm" onClick={() => accept(o)}>Elfogadom</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => openMaster(om.id)}>Profil</button></div>
                </article>
                            );
                        })}
                    </div>
                </div>
            )}

            {(job.status === "progress" || job.status === "review" || job.status === "done") && m && (
          <div className="info-grid">
                    <div className="card pad">
                        <h3 className="h3-s">Időpont és mester</h3>
                        <div className="mini-job">
                            {job.date && (() => {
                    const d = fromIso(job.date);
                                return (<div className="datebox"><small>{DOW_3[d.getDay()]}</small><b>{d.getDate()}</b><span>{job.time}</span></div>);
                            })()}
                            <div><b className="mj-name">{m.name}</b><p className="sub-s">{String(m.rating).replace(".", ",")} · {m.jobs} munka · Ellenőrzött</p><a className="sub-s tel" href={`tel:${m.phone.replace(/\s/g, "")}`}>{m.phone}</a></div>
              </div>
                        <div className="btn-row mt"><button type="button" className="btn btn-ghost btn-sm grow" onClick={() => openMaster(m.id)}>Profil</button><a className="btn btn-ghost btn-sm grow" href={href("/naptar")}>Naptár</a><a className="btn btn-ghost btn-sm grow" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/${encodeURIComponent(job.address)}`}>Útvonal</a></div>
                    </div>
            <div className="card pad">
                        <h3 className="h3-s">Fizetés (tárca)</h3>
              <dl className="pay">
                <div><dt>Ár</dt><dd>{fmtFt(job.price)}</dd></div>
                {job.status === "progress" && <div><dt>Foglalóként zárolva</dt><dd className="pos">{fmtFt(job.deposit)}</dd></div>}
                            {job.status === "progress" && <div><dt>Fizetendő lezáráskor</dt><dd>{fmtFt(rest)}</dd></div>}
                {job.status !== "progress" && <div><dt>Állapot</dt><dd className="pos">Kifizetve</dd></div>}
                        </dl>
                        <div className="note"><Icon name="shield" size={18} />Az összeg csak jóváhagyásod után kerül a mesterhez.</div>
                    </div>
                </div>
            )}

            {job.status === "review" && (
          <div className="card pad rate">
            <h3 className="h3-s">Hogy sikerült a munka?</h3>
                    <StarPick value={stars} onChange={setStars} />
                    <textarea className="input" rows="3" value={text} onChange={(e) => setText(e.target.value)} placeholder="Írd le röviden a tapasztalatod (nem kötelező)" />
                    <button type="button" className="btn btn-primary" onClick={() => actions.rateJob(job.id, stars, text)}>Értékelés beküldése</button>
          </div>
        )}
        {job.status === "done" && state.reviews.some((r) => r.job === job.title) && (
                <div className="card pad"><h3 className="h3-s">Az értékelésed</h3>{state.reviews.filter((r) => r.job === job.title).map((r) => (<div className="rev" key={r.id}><Stars value={r.stars} /><p>{r.text || "Értékelés szöveg nélkül."}</p></div>))}</div>
            )}

            <div className="help-bar"><span><b>Probléma van a munkával?</b> Jelezd, a MASZEK segít a megoldásban.</span>{job.status === "progress" ? <button type="button" className="link-btn t-text" onClick={() => setCancel(true)}>Megbízás lemondása →</button> : <a className="link t-text" href="mailto:segitseg@maszek.hu">Probléma bejelentése →</a>}</div>

        <Modal open={finish} onClose={() => setFinish(false)} title="Munka lezárása"
                footer={<><button type="button" className="btn btn-ghost" onClick={() => setFinish(false)}>Mégsem</button><button type="button" className="btn btn-green" onClick={complete}>Jóváhagyom és fizetek</button></>}>
          <div className="stack">
                    <p className="sub">Ha elégedett vagy a munkával, hagyd jóvá. A zárolt foglalót és a hátralévő összeget a tárcádból utaljuk a mesternek.</p>
                    <div className="sumbox"><div><span>Végösszeg</span><b>{fmtFt(job.price)}</b></div><div><span>Már zárolt foglaló</span><b>− {fmtFt(job.deposit)}</b></div><div className="sum-hl"><span>Most levonjuk a tárcából</span><b>{fmtFt(rest)}</b></div></div>
                    {state.wallet.balance < rest && <div className="note note-a"><Icon name="info" size={18} />A tárcádban {fmtFt(state.wallet.balance)} van, a végső összeghez még {fmtFt(rest - state.wallet.balance)} kell.</div>}
                    <div><div className="lbl">Értékelés</div><StarPick value={stars} onChange={setStars} /></div>
                    <textarea className="input" rows="3" value={text} onChange={(e) => setText(e.target.value)} placeholder="Írd le röviden a tapasztalatod (nem kötelező)" />
          </div>
            </Modal>
        <Modal open={cancel} onClose={() => setCancel(false)} title="Megbízás lemondása"
                footer={<><button type="button" className="btn btn-ghost" onClick={() => setCancel(false)}>Megtartom</button><button type="button" className="btn btn-primary" onClick={() => {
                    actions.cancelJob(job.id);
                    setCancel(false);
                }}>Lemondom</button></>}>
          <p className="sub">Biztosan lemondod a megbízást? A zárolt <b>{fmtFt(job.deposit)}</b> foglaló visszakerül a tárcádba.</p>
        </Modal>
            <Modal open={resched} onClose={() => setResched(false)} title="Időpont módosítása"
                footer={<><button type="button" className="btn btn-ghost" onClick={() => setResched(false)}>Mégsem</button><button type="button" className="btn btn-primary" onClick={() => {
                    actions.reschedule(job.id, pick);
                    setResched(false);
                }}>Módosítás kérése</button></>}>
                <div className="stack"><p className="sub">Válassz másik szabad időpontot {m && m.name} naptárából.</p><div className="chips-row">{m && m.slots.map(([o, t], i) => (<button type="button" key={i} className={`slot ${pick === i ? "is-on" : ""}`} onClick={() => setPick(i)}>{slotLabel(o, t)}</button>))}</div></div>
            </Modal>
        </section>
    );
}

function StarPick({ value, onChange }) {
    const [hover, setHover] = useState(0);
    return (
        <div className="starpick" role="radiogroup" aria-label="Értékelés" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((i) => (<button type="button" key={i} role="radio" aria-checked={value === i} aria-label={`${i} csillag`} onMouseEnter={() => setHover(i)} onClick={() => onChange(i)} className={(hover || value) >= i ? "is-on" : ""}><Icon name="star" size={30} fill={(hover || value) >= i ? "#E08A2B" : "none"} stroke={1.6} /></button>))}
            <span className="sp-lb">{["", "Rossz", "Közepes", "Jó", "Nagyon jó", "Kiváló"][hover || value]}</span>
        </div>
    );
}

function Chat({ job, onBack }) {
    const { state, actions, typing } = useApp();
    const m = job.masterId ? masterById(job.masterId) : null;
    const [text, setText] = useState("");
    const endRef = useRef(null);
    const boxRef = useRef(null);
    const fileRef = useRef(null);
    const isTyping = typing[job.id];
    useEffect(() => {
        const b = boxRef.current;
        if (b) {
            b.scrollTo({ top: b.scrollHeight, behavior: "smooth" });
        }
    }, [job.messages.length, isTyping]);
    if (!m) {
        return (
        <aside className="jchat"><div className="chat-lock"><span className="empty-ic"><Icon name="msg" size={26} /></span><h3>A chat az ajánlat elfogadása után indul</h3><p className="sub-s">Válassz egy ajánlatot, és beszélgethetsz a mesterrel az időpontról és a részletekről.</p></div></aside>
        );
    }
    const send = (t) => {
        const v = (t ?? text).trim();
        if (!v) {
        return;
        }
        actions.sendMessage(job.id, v);
        setText("");
    };
    const closed = job.status === "done" || job.status === "cancelled";
    return (
        <aside className="jchat">
          <div className="chat-head">
                <button type="button" className="icon-btn jback" onClick={onBack} aria-label="Vissza a részletekhez"><Icon name="chevL" size={20} stroke={2.4} /></button>
            <Avatar text={initials(m.name)} size={44} online />
                <div className="chat-who"><b>{m.name}</b><small>{m.trade ? tradeById(m.trade).label : "Mester"}</small></div>
                <a className="top-ic" href={`tel:${m.phone.replace(/\s/g, "")}`} aria-label="Hívás"><Icon name="phone" size={18} /></a>
          </div>
          <div className="chat-msgs" ref={boxRef}>
            <div className="day-chip">{job.messages.length ? "Beszélgetés" : "Új beszélgetés"}</div>
                {job.messages.length === 0 && <p className="chat-empty">Írj üzenetet {m.name.split(" ").slice(-1)[0]} mesternek.</p>}
                {job.messages.map((msg) => (
              <div key={msg.id} className={`bub ${msg.from === "me" ? "me" : "him"}`}>{msg.text}<small>{hhmm(msg.ts)}</small></div>
                ))}
                {isTyping && <div className="bub him typing"><i /><i /><i /></div>}
                <div ref={endRef} />
            </div>
            <div className="chat-foot">
                {!closed && <div className="quick">{["Köszönöm!", "Jó lesz.", "Késni fogok", "Küldök fotót"].map((q) => (<button type="button" key={q} onClick={() => send(q)}>{q}</button>))}</div>}
                <form className="chat-form" onSubmit={(e) => {
                e.preventDefault();
                    send();
                }}>
                    <button type="button" className="ic-sq" aria-label="Csatolás" onClick={() => fileRef.current.click()}><Icon name="clip" size={20} /></button>
                    <input ref={fileRef} type="file" hidden onChange={(e) => {
                        if (e.target.files[0]) {
                            actions.sendMessage(job.id, `Melléklet: ${e.target.files[0].name}`);
                            e.target.value = "";
                        }
                    }} />
                    <input className="chat-in" value={text} onChange={(e) => setText(e.target.value)} placeholder={closed ? "A megbízás lezárult" : "Írj üzenetet…"} aria-label="Üzenet" disabled={closed} />
                    <button type="submit" className="ic-sq ic-send" aria-label="Küldés" disabled={!text.trim() || closed}><Icon name="send" size={20} stroke={2.2} /></button>
                </form>
            </div>
        </aside>
    );
}