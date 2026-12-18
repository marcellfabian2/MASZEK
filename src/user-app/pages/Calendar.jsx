import React from "react";
import { useMemo, useState } from "react";
import { useApp } from "../store.jsx";
import { Avatar, Icon, Modal, Segmented, Toggle } from "../ui.jsx";
import { DOW_3, DOW_LONG, MONTHS, addDays, dateLabel, fromIso, initials, iso, masterById, pad, todayIso, tradeById } from "../data.js";
import { href } from "../router.jsx";

const KINDS = {
    book: { label: "Foglalások", color: "#168562", bg: "#168562", fg: "#fff" },
    survey: { label: "Felmérések", color: "#D85A30", bg: "#FAECE7", fg: "#712B13" },
    due: { label: "Határidők", color: "#E08A2B", bg: "#FFF1D6", fg: "#7A4E00" },
    own: { label: "Saját emlékeztetők", color: "#712B13", bg: "#E8E4D6", fg: "#4A1B0C" },
    done: { label: "Lezárt munkák", color: "#B4B2A9", bg: "#F1EFE8", fg: "#5F5E5A" }
};
const MIN = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"];

function useEvents() {
    const { state } = useApp();
    return useMemo(() => {
        const ev = [];
        state.jobs.forEach((j) => {
            if (!j.date || !j.masterId) {
                return;
            }
            const m = masterById(j.masterId);
            ev.push({ id: `j${j.id}`, jobId: j.id, date: j.date, time: j.time, title: j.title, meta: `${m.name} · ${tradeById(j.trade).label}`, kind: j.status === "progress" ? "book" : j.status === "cancelled" ? null : "done", addr: j.address, master: m });
        });
        state.events.forEach((e) => ev.push({ ...e, own: e.kind === "own" || e.kind === "survey" || e.kind === "due", evId: e.id }));
        return ev.filter((e) => e.kind).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    }, [state.jobs, state.events]);
}

function downloadIcs(events) {
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MASZEK//HU"];
    events.filter((e) => e.kind !== "done").forEach((e) => {
        const d = e.date.replace(/-/g, "");
        const t = (e.time || "09:00").replace(":", "") + "00";
        lines.push("BEGIN:VEVENT", `UID:${e.id}@maszek`, `DTSTART:${d}T${t}`, `SUMMARY:${e.title}`, `DESCRIPTION:${e.meta || ""}`, "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "maszek-naptar.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Calendar() {
    const { state, actions } = useApp();
    const events = useEvents();
    const now = new Date();
    const [cur, setCur] = useState({ y: now.getFullYear(), m: now.getMonth() });
    const [dir, setDir] = useState(1);
    const [sel, setSel] = useState(todayIso());
    const [view, setView] = useState("month");
    const [vis, setVis] = useState({ book: true, survey: true, due: true, own: true, done: true });
    const [add, setAdd] = useState(false);
    const [form, setForm] = useState({ title: "", date: todayIso(), time: "10:00", kind: "own" });
    const [remind, setRemind] = useState(true);

    const shown = events.filter((e) => vis[e.kind]);
    const byDate = useMemo(() => {
        const m = {};
        shown.forEach((e) => {
            (m[e.date] = m[e.date] || []).push(e);
        });
        return m;
    }, [shown.length, vis, events]);

    const first = new Date(cur.y, cur.m, 1);
    const offset = (first.getDay() + 6) % 7;
    const start = addDays(first, -offset);
    const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
    const move = (n) => {
        setDir(n);
        const d = new Date(cur.y, cur.m + n, 1);
        setCur({ y: d.getFullYear(), m: d.getMonth() });
    };
    const today = () => {
        const d = new Date();
        setDir(d > first ? 1 : -1);
        setCur({ y: d.getFullYear(), m: d.getMonth() });
        setSel(todayIso());
    };
    const dayEv = (byDate[sel] || []).slice().sort((a, b) => a.time.localeCompare(b.time));
    const upcoming = shown.filter((e) => e.date >= todayIso() && e.kind !== "done").slice(0, 5);
    const counts = (k) => events.filter((e) => e.kind === k).length;
    const sd = fromIso(sel);

    const save = () => {
        if (form.title.trim().length < 2) {
            return;
        }
        actions.addEvent({ date: form.date, time: form.time, title: form.title.trim(), meta: form.kind === "own" ? "Saját emlékeztető" : KINDS[form.kind].label, kind: form.kind });
        setAdd(false);
        setSel(form.date);
      const d = fromIso(form.date);
        setCur({ y: d.getFullYear(), m: d.getMonth() });
    };

    return (
        <div className="cal">
            <div className="cal-bar">
                <div className="cal-title"><h1>Naptár</h1>
                    <div className="cal-nav"><button type="button" aria-label="Előző hónap" onClick={() => move(-1)}><Icon name="chevL" size={16} stroke={2.6} /></button><button type="button" aria-label="Következő hónap" onClick={() => move(1)}><Icon name="chevR" size={16} stroke={2.6} /></button><button type="button" className="today" onClick={today}>Ma</button></div>
                    <div className="cal-month" key={`${cur.y}-${cur.m}`}>{cur.y}. {MONTHS[cur.m]}</div>
          </div>
          <div className="cal-right"><Segmented label="Nézet" value={view} onChange={setView} options={[{ id: "month", label: "Hónap" }, { id: "list", label: "Lista" }]} />
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => {
                        setForm({ title: "", date: sel, time: "10:00", kind: "own" });
                        setAdd(true);
                    }}><Icon name="plus" size={16} stroke={2.6} />Új időpont</button></div>
            </div>
            <div className="cal-body">
          <aside className="cal-side">
                    <div className="card pad-s"><div className="cs-head"><b>Következő időpontok</b></div>
                        {upcoming.length === 0 && <p className="sub-s">Nincs közelgő időpont.</p>}
                        {upcoming.map((e) => (<button type="button" key={e.id} className="cs-row" onClick={() => {
                  setSel(e.date);
                            const d = fromIso(e.date);
                  setCur({ y: d.getFullYear(), m: d.getMonth() });
                        }}><i style={{ background: KINDS[e.kind].color }} /><b>{dateLabel(e.date)}</b><span className="ell">{e.title}</span></button>))}
                    </div>
                    <div><h2 className="side-h">Mit mutasson?</h2>
                        {Object.entries(KINDS).map(([k, v]) => (<label className="check kcheck" key={k}><input type="checkbox" checked={vis[k]} onChange={(e) => setVis({ ...vis, [k]: e.target.checked })} /><span className="check-box" style={vis[k] ? { background: v.color, borderColor: v.color } : {}}><Icon name="check" size={12} stroke={4} /></span><span className="check-label">{v.label}</span><span className="check-count">{counts(k)}</span></label>))}
                    </div>
                    <div className="sync"><b><Icon name="cal" size={18} />Szinkronizálás</b><p>Add hozzá a foglalásaidat a telefonod naptárához (Google, Apple, Outlook).</p><button type="button" className="btn btn-green btn-sm btn-block" onClick={() => {
                downloadIcs(events);
                        actions.toast("Az .ics fájl letöltve, nyisd meg a naptáralkalmazásodban");
            }}>Exportálás (.ics)</button></div>
                    <div className="trow"><span>Emlékeztető <b>1 nappal</b> előtte</span><Toggle on={remind} onChange={setRemind} label="Emlékeztető" /></div>
                </aside>
                <main className="cal-main">
                    {view === "month" ? (
              <div className="grid-wrap">
                            <div className="dows">{MIN.map((d, i) => <div key={d} className={i > 4 ? "we" : ""}><span>{d}</span><span className="d-s">{d.slice(0, 2)}</span></div>)}</div>
                            <div key={`${cur.y}-${cur.m}`} className={`mgrid ${dir > 0 ? "in-r" : "in-l"}`}>
                                {cells.map((d) => {
                                    const k = iso(d);
                                    const ev = byDate[k] || [];
                                    const muted = d.getMonth() !== cur.m;
                                    const isT = k === todayIso();
                                    const isS = k === sel;
                    return (
                                        <button type="button" key={k} className={`cell ${muted ? "muted" : ""} ${isT ? "today" : ""} ${isS ? "sel" : ""} ${d.getDay() === 0 || d.getDay() === 6 ? "we" : ""}`} onClick={() => {
                                            setSel(k);
                          if (muted) {
                          setDir(d > first ? 1 : -1);
                                                setCur({ y: d.getFullYear(), m: d.getMonth() });
                      }
                                        }} aria-label={`${d.getDate()}. ${MONTHS[d.getMonth()]}, ${ev.length} esemény`}>
                                            <span className="cn">{d.getDate()}</span>
                                            <span className="cev">{ev.slice(0, 2).map((e) => (<i key={e.id} style={{ background: KINDS[e.kind].bg, color: KINDS[e.kind].fg }}>{e.time} {e.title}</i>))}{ev.length > 2 && <em>+{ev.length - 2} további</em>}</span>
                                            <span className="cdots">{ev.map((e) => <b key={e.id} style={{ background: KINDS[e.kind].color }} />)}</span>
                      </button>
                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <Agenda events={shown} onSel={(d) => {
                  setSel(d);
                  setView("month");
                  const x = fromIso(d);
                            setCur({ y: x.getFullYear(), m: x.getMonth() });
                        }} />
            )}
                </main>
                <aside className="cal-day">
                    <div className="day-head"><small>{sel === todayIso() ? `Ma · ${DOW_LONG[sd.getDay()]}` : DOW_LONG[sd.getDay()]}</small><h2>{MONTHS[sd.getMonth()]} {sd.getDate()}.</h2></div>
                    <div className="day-list" key={sel}>
                        {dayEv.length === 0 && (<div className="day-empty"><span className="empty-ic"><Icon name="cal" size={24} /></span><b>Nincs program</b><p className="sub-s">Erre a napra nincs időpontod. Foglalj mestert, vagy adj hozzá emlékeztetőt.</p><div className="btn-row center"><a className="btn btn-ghost btn-sm" href={href("/mesterek")}>Mesterek</a><button type="button" className="btn btn-primary btn-sm" onClick={() => {
                            setForm({ title: "", date: sel, time: "10:00", kind: "own" });
                            setAdd(true);
              }}>Hozzáadás</button></div></div>)}
              {dayEv.map((e, i) => {
                            const k = KINDS[e.kind];
                            return (
                <article className="dev" key={e.id} style={{ "--i": i, borderColor: k.color, background: e.kind === "book" ? "#E1F5EE" : "#fff" }}>
                  <div className="dev-top"><b className="dev-time">{e.time}</b><span className="pill" style={{ background: "#fff", color: k.color === "#B4B2A9" ? "#5F5E5A" : k.color, border: `1.5px solid ${k.color}` }}>{k.label.replace(/ok$|ek$/, (m) => m)}</span></div>
                  <h3>{e.title}</h3><p className="sub-s">{e.meta}</p>
                                    {e.addr && <p className="dev-loc"><Icon name="pin" size={14} />{e.addr}</p>}
                                    <div className="btn-row mt">
                    {e.jobId && <a className="btn btn-green btn-sm grow" href={href(`/megbizasaim?j=${e.jobId}&chat=1`)}>Chat</a>}
                    {e.jobId && <a className="btn btn-ghost btn-sm grow" href={href(`/megbizasaim?j=${e.jobId}`)}>Részletek</a>}
                                        {e.evId && <button type="button" className="btn btn-ghost btn-sm grow" onClick={() => actions.removeEvent(e.evId)}><Icon name="trash" size={15} />Törlés</button>}
                  </div>
                                </article>
              );
                        })}
                    </div>
                </aside>
            </div>
            <Modal open={add} onClose={() => setAdd(false)} title="Új időpont"
          footer={<><button type="button" className="btn btn-ghost" onClick={() => setAdd(false)}>Mégsem</button><button type="button" className="btn btn-primary" disabled={form.title.trim().length < 2} onClick={save}>Mentés</button></>}>
                <div className="stack">
                    <label className="field">Megnevezés<input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Pl. Festő felmérés, fizetés" onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            save();
                        }
                    }} /></label>
                    <div className="two"><label className="field">Dátum<input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label><label className="field">Időpont<input className="input" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></label></div>
                    <div><div className="lbl">Típus</div><div className="chips-row">{["own", "survey", "due"].map((k) => (<button type="button" key={k} className={`chip ${form.kind === k ? "is-on" : ""}`} onClick={() => setForm({ ...form, kind: k })}>{KINDS[k].label}</button>))}</div></div>
                </div>
            </Modal>
        </div>
    );
}

function Agenda({ events, onSel }) {
    const t = todayIso();
    const list = events.filter((e) => e.date >= t);
    const groups = {};
    list.forEach((e) => {
        (groups[e.date] = groups[e.date] || []).push(e);
    });
    const keys = Object.keys(groups).sort();
    if (!keys.length) {
        return <div className="agenda"><div className="day-empty"><span className="empty-ic"><Icon name="cal" size={24} /></span><b>Nincs közelgő időpont</b></div></div>;
    }
    return (
        <div className="agenda">
            {keys.map((k, gi) => {
                const d = fromIso(k);
                return (
                    <section key={k} style={{ "--i": gi }}>
                        <button type="button" className="ag-date" onClick={() => onSel(k)}><span className="datebox datebox-s"><small>{DOW_3[d.getDay()]}</small><b>{d.getDate()}</b></span><span><b>{dateLabel(k)}</b><small>{MONTHS[d.getMonth()]} {d.getDate()}., {DOW_LONG[d.getDay()]}</small></span></button>
                        {groups[k].map((e) => (<div className="ag-ev" key={e.id} style={{ borderLeftColor: KINDS[e.kind].color }}><b>{e.time}</b><span><b>{e.title}</b><small>{e.meta}</small></span></div>))}
                    </section>
                );
            })}
        </div>
    );
}