//A főoldali kereső: gépelés közbeni javaslatok, billentyűzetes kezelés, találati lista
import React from "react";
import { useEffect, useRef, useState } from "react";
import { reduceMotion } from "../../shared/reveal.jsx";
import { norm, stem, initials, stars, searchPros, PROS } from "./data/pros.js";

//Be van-e jelentkezve?
function isAuth() {
    return false;
}

//A javaslatokban kiemeli (<mark>) a beírt szavakat a névben/szakmában/városban.
function Mark({ text, q }) {
    const tokens = norm(q).split(/\s+/).filter(Boolean).map(stem);
    const plain = norm(text);
    const ranges = [];
    tokens.forEach(function (t) {
        const i = plain.indexOf(t);
        if (i !== -1) {
            ranges.push([i, i + t.length]);
        }
    });
    if (!ranges.length) {
        return text;
    }
    ranges.sort(function (a, b) {
        return a[0] - b[0];
    });
    const out = [];
    let pos = 0;
    ranges.forEach(function (r, k) {
        if (r[0] < pos) {
            return;
        }
        out.push(text.slice(pos, r[0]), <mark key={k}>{text.slice(r[0], r[1])}</mark>);
        pos = r[1];
    });
    out.push(text.slice(pos));
    return out;
}

//openGate: a belépést kérő ablak megnyitása a szülőtől
export default function HeroSearch({ openGate }) {
    const inputRef = useRef(null);
    const wrapRef = useRef(null);
    const suggestRef = useRef(null);
    const resultsRef = useRef(null);
    const blurTimer = useRef(0);
    const scrollTimer = useRef(0);

    const [value, setValue] = useState("");
    //A javaslatok utolsó állapota: { q: keresőszó, found: összes találat, items: az első 5 }
    const [suggest, setSuggest] = useState(null);
    //Nyitva van-e a javaslatlista; active: a billentyűzettel kijelölt javaslat sorszáma (-1 = nincs)
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    //A találati lista állapota (csak bejelentkezett módban használt); selected: kiválasztott szakemberek
    const [results, setResults] = useState({ open: false, q: null, found: [] });
    const [selected, setSelected] = useState({});

    useEffect(() => () => {
        clearTimeout(blurTimer.current);
        clearTimeout(scrollTimer.current);
    }, []);

    //Bezárja a javaslatlistát és törli a kijelölést
    function closeSuggest() {
        setOpen(false);
        setActive(-1);
    }

    //Frissíti a javaslatokat a beírt szöveg alapján; üres szövegnél bezárja a listát
    function renderSuggest(raw) {
        const q = raw.trim();
        if (!q) {
            closeSuggest();
            return null;
        }
        const found = searchPros(q);
        const next = { q: q, found: found, items: found.slice(0, 5) };
        setSuggest(next);
        setActive(-1);
        setOpen(true);
        return next;
    }

    //Léptetés a javaslatok között körbe (fel/le nyíl)
    function moveActive(i, count) {
        if (!count) {
            return;
        }
        setActive((i + count) % count);
    }

    useEffect(() => {
        if (active < 0 || !suggestRef.current) {
            return;
        }
        const nodes = suggestRef.current.querySelectorAll(".suggest-item");
        if (nodes[active]) {
            nodes[active].scrollIntoView({ block: "nearest" });
        }
    }, [active]);

    //Egy javaslat kiválasztása: belépés nélkül a belépést kérő ablak nyílik
    function pick(p) {
        closeSuggest();
        if (!isAuth()) {
            openGate("pick", { pro: p });
            return;
        }
        setValue(p.n);
        runSearch(p.n);
    }

    //Üres kereséskor megrázza a keresőmezőt és visszateszi a fókuszt (az animáció újraindításához kell az újraolvasás)
    function shakeInput() {
        const wrap = wrapRef.current;
        wrap.classList.remove("is-shaking");
        void wrap.offsetWidth;
        wrap.classList.add("is-shaking");
        inputRef.current.focus();
    }

    //A keresés indítása: üres szövegnél rázás, belépés nélkül ablak, bejelentkezve találati lista
    function runSearch(raw) {
        const q = (raw === undefined ? inputRef.current.value : raw).trim();
        closeSuggest();
        if (!q) {
            shakeInput();
            return;
        }
        const found = searchPros(q);
        if (!isAuth()) {
            openGate("search", { q: q, count: found.length });
            return;
        }
        renderResults(q, found);
    }

    //Megnyitja a találati listát, és ha kilóg a képernyőből, odagörget
    function renderResults(q, found) {
        setResults({ open: true, q: q, found: found });
        if (!reduceMotion) {
            clearTimeout(scrollTimer.current);
            scrollTimer.current = setTimeout(function () {
                const r = resultsRef.current.getBoundingClientRect();
                if (r.bottom > window.innerHeight) {
                    window.scrollBy({ top: r.bottom - window.innerHeight + 24, behavior: "smooth" });
                }
            }, 350);
        }
    }

    //Fókuszkor, ha már van beírt szöveg, újra megjelennek a javaslatok
    function onFocus(e) {
        if (e.target.value.trim()) {
            renderSuggest(e.target.value);
        }
    }

    //Billentyűk: le/fel nyíl = léptetés, Esc = bezár, Enter = kijelölt javaslat vagy keresés
    function onKeyDown(e) {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            let items = suggest ? suggest.items : [];
            let base = active;
            if (!open) {
                const fresh = renderSuggest(e.currentTarget.value);
                items = fresh ? fresh.items : items;
                base = -1;
            }
            moveActive(base + 1, items.length);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            moveActive(active - 1, suggest ? suggest.items.length : 0);
        } else if (e.key === "Escape") {
            closeSuggest();
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (active > -1 && suggest && suggest.items[active]) {
                pick(suggest.items[active]);
            } else {
                runSearch();
            }
        }
    }

    //A találati lista "Kiválasztom" gombjai
    function onResultsClick(e) {
        const b = e.target.closest(".pro-pick");
        if (!b) {
            return;
        }
        const p = PROS.find(function (x) {
            return x.n === b.dataset.name;
        });
        if (!p) {
            return;
        }
        if (!isAuth()) {
            openGate("pick", { pro: p });
            return;
        }
        setSelected(function (s) {
            return { ...s, [p.n]: !s[p.n] };
        });
    }

    //Lakat ikon a javaslatok mellett, amíg nincs bejelentkezve
    const lock = isAuth() ? null : <span className="suggest-lock" title="Bejelentkezés szükséges">🔒</span>;

    return (
        <>
            <div className="hero-search-wrap" id="heroSearch" ref={wrapRef}>
                <div className="search-input">
                    <span>🔍</span>
                    <input
                        type="text"
                        id="searchInput"
                        autoComplete="off"
                        role="combobox"
                        aria-expanded={open ? "true" : "false"}
                        aria-controls="searchSuggest"
                        placeholder="Milyen szakembert keresel? (pl. villanyszerelő, festő, stb.)"
                        ref={inputRef}
                        value={value}
                        onChange={(e) => {
                            setValue(e.target.value);
                            renderSuggest(e.target.value);
                        }}
                        onFocus={onFocus}
                        onBlur={() => {
                            clearTimeout(blurTimer.current);
                            blurTimer.current = setTimeout(closeSuggest, 120);
                        }}
                        onKeyDown={onKeyDown}
                    />
                </div>
                <button className="btn btn-primary" type="button" id="searchBtn" onClick={() => runSearch()}>Keresés</button>
                <div
                    className={"search-suggest" + (open ? " is-open" : "")}
                    id="searchSuggest"
                    role="listbox"
                    aria-label="Javasolt szakemberek"
                    ref={suggestRef}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                        const it = e.target.closest(".suggest-item");
                        if (it) {
                            pick(suggest.items[+it.dataset.i]);
                        }
                    }}
                >
                    {suggest && !suggest.items.length && (
                        <div className="suggest-empty">Erre még nincs találat. Próbáld így: <b>villanyszerelő</b>, <b>festő</b> vagy <b>magántanár</b>.</div>
                    )}
                    {suggest && suggest.items.length > 0 && (
                        <>
                            <div className="suggest-head">Szakemberek · bemutató profilok</div>
                            {suggest.items.map((p, i) => (
                                <button type="button" className={"suggest-item" + (i === active ? " is-active" : "")} role="option" data-i={i} key={p.n}>
                                    <span className="pro-avatar">{initials(p.n)}</span>
                                    <span className="suggest-main">
                                        <span className="suggest-name"><Mark text={p.n} q={suggest.q} /></span>
                                        <span className="suggest-sub"><Mark text={p.t} q={suggest.q} /> · <Mark text={p.c} q={suggest.q} /></span>
                                    </span>
                                    <span className="suggest-rating">{stars(p.r)}</span>
                                    {lock}
                                </button>
                            ))}
                            {suggest.found.length > suggest.items.length && (
                                <div className="suggest-more">+ {suggest.found.length - suggest.items.length} további találat</div>
                            )}
                        </>
                    )}
                </div>
            </div>
            <div className={"search-results" + (results.open ? " is-open" : "")} id="searchResults" aria-live="polite" ref={resultsRef} onClick={onResultsClick}>
                <div className="sr-inner" id="srInner">
                    {results.q !== null && (
                        <>
                            <div className="sr-head">
                                <h3>{results.found.length ? results.found.length + " találat" : "Nincs találat"}{" "}<span>erre: „{results.q}”</span></h3>
                                <button type="button" className="sr-close" id="srClose" aria-label="Találatok bezárása" onClick={() => setResults((r) => ({ ...r, open: false }))}>✕</button>
                            </div>
                            {!results.found.length ? (
                                <p className="sr-empty">Erre még nincs szakember a rendszerben. Próbálj másik szakmát vagy várost.</p>
                            ) : (
                                <div className="pro-grid">
                                    {results.found.map((p, i) => {
                                        const on = !!selected[p.n];
                                        return (
                                            <article className="pro-card" style={{ "--sd": Math.min(i * 0.07, 0.5) + "s" }} key={p.n}>
                                                <div className="pro-top">
                                                    <span className="pro-avatar">{initials(p.n)}</span>
                                                    <div className="pro-who"><h4>{p.n}</h4><span>{p.t} · {p.c}</span></div>
                                                    <span className="pro-rating">{stars(p.r)}</span>
                                                </div>
                                                <div className="pro-meta"><span>{p.j} elvégzett munka</span><span>{p.p}</span></div>
                                                <button type="button" className={"btn btn-teal pro-pick" + (on ? " is-selected" : "")} data-name={p.n}>
                                                    {on ? "✓ Kiválasztva" : "Kiválasztom"}
                                                </button>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </>
    );
}