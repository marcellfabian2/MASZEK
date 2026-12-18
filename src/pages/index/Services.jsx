//Szolgáltatás-kártyák (szakmák) lapozható rácsa
// - Asztali nézet 3, tablet 2, mobil 1 kártya oldalanként (képernyőméret szerint újraszámolja magát)
// - Automatikusan lapoz (20 mp, mobilon 8 mp), a pont-jelző tölti ki az időt; egér fölött / fókusznál megáll
// - Mobilon/tableten oldalra húzással (swipe) is lapozható; asztalon a kártyák kicserélődő animációval váltanak
// - Egérrel a kártyák fényfoltot követnek (--x, --y)
import React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Reveal, reduceMotion } from "../../shared/reveal.jsx";
import { TRADES } from "./data/trades.js";

//Képernyőméret-feltételek és hover-képesség
const mqMobile = window.matchMedia("(max-width: 640px)");
const mqTablet = window.matchMedia("(min-width: 641px) and (max-width: 1024px)");
const canHover = window.matchMedia("(hover: hover)").matches;
//Hány kártya fér egy oldalra az aktuális méretnél
function perPage() {
    return mqMobile.matches ? 1 : (mqTablet.matches ? 2 : 3);
}
//Mennyi idő után lapoz automatikusan
function rotateMs() {
    return mqMobile.matches ? 8000 : 20000;
}
//Oldalra csúsztatós (mobil/tablet) vagy kicserélődő (asztali) animáció kell?
function isSlide() {
    return mqMobile.matches || mqTablet.matches;
}

//Egy kártya tartalma: ikon, név, leírás, "Szakember (N)" gomb
function TradeBody({ t }) {
    return (
        <>
            <div>
                <div className="service-img-placeholder">{t.i}</div>
                <h3>{t.n}</h3>
                <p>{t.d}</p>
            </div>
            <button className="btn btn-teal" style={{ width: "100%" }}>Szakember ({t.c})</button>
        </>
    );
}

export default function Services() {
    const gridRef = useRef(null);
    const pagerRef = useRef(null);
    const dotFills = useRef([]);
    const gen = useRef(0);
    const timers = useRef([]);

    //Az animációs ciklus és az érintéskezelők által módosított értékek: ezek változásakor nem kell újrarajzolni
    const st = useRef(null);
    if (st.current === null) {
        const pp = perPage();
        st.current = {
            pp: pp, pages: Math.ceil(TRADES.length / pp), current: 0,
            swapping: false, elapsed: 0, hovered: false, inView: false, maxHeight: 0,
            drag: null, justDragged: false
        };
    }

    //view: melyik oldal látszik, milyen állapot-osztállyal (swap-in), a kártyák még a görgetős megjelenést használják-e (reveal), éppen távoznak-e (leaving)
    const [view, setView] = useState({ page: 0, cls: "", reveal: st.current.pp === 3, leaving: false, gen: 0 });
    //layout: oldalankénti kártyaszám, oldalak száma, a lapozó kompakt-e (mobil)
    const [layout, setLayout] = useState({ pp: st.current.pp, pages: st.current.pages, compact: mqMobile.matches });

    function later(fn, ms) {
        const t = setTimeout(fn, ms);
        timers.current.push(t);
        return t;
    }

    //A rács magasságát a legmagasabb eddig látott értéken tartja, hogy lapozáskor ne ugráljon az oldal
    function holdHeight() {
        const g = gridRef.current;
        const h = g.offsetHeight;
        if (h > st.current.maxHeight) {
            st.current.maxHeight = h;
            g.style.minHeight = st.current.maxHeight + "px";
        }
    }

    //Oldalváltáskor a lapozópontok kitöltése nulláról indul újra
    useLayoutEffect(() => {
        dotFills.current.forEach(function (fill) {
            if (fill) {
                fill.style.transform = "scaleX(0)";
            }
        });
    }, [view.page, layout]);

    //Azonnal (szinkron) kirajzolja a megadott oldalt
    function showPage(page, cls) {
        flushSync(function () {
            setView({ page: page, cls: cls, reveal: false, leaving: false, gen: ++gen.current });
        });
    }

    //Mobil/tablet lapozás: a rács kicsúszik, kicserélődik a tartalom, majd bejön az irányból. Húzás közben a húzás pillanatnyi állásától indul
    function slideTo(page, dir, fromX, fromOpacity) {
        const s = st.current;
        const g = gridRef.current;
        if (s.swapping || page === s.current) {
            return;
        }
        s.swapping = true;
        s.elapsed = 0;
        holdHeight();
        const w = g.offsetWidth;
        const dur = reduceMotion ? 0 : 240;
        const op0 = (fromOpacity === undefined || fromOpacity === "") ? 1 : parseFloat(fromOpacity);
        const out = g.animate([
            { transform: "translateX(" + (fromX || 0) + "px)", opacity: op0 },
            { transform: "translateX(" + (-dir * w * 0.5) + "px)", opacity: 0 }
        ], { duration: dur, easing: "ease-in", fill: "forwards" });
        g.style.transform = "";
        g.style.opacity = "";
        out.onfinish = function () {
            s.current = page;
            showPage(page, "");
            holdHeight();
            const inn = g.animate([
                { transform: "translateX(" + (dir * w * 0.5) + "px)", opacity: 0 },
                { transform: "translateX(0)", opacity: 1 }
            ], { duration: dur * 1.2, easing: "ease-out" });
            out.cancel();
            inn.onfinish = function () {
                s.swapping = false;
            };
        };
    }

    //Lapozás egy adott oldalra: mobilon csúsztatással, asztalon a kártyák kiúsznak (swap-out), majd az újak beúsznak (swap-in)
    function goTo(page, dir) {
        const s = st.current;
        if (s.swapping || page === s.current) {
            return;
        }
        if (isSlide()) {
            slideTo(page, dir || (page > s.current ? 1 : -1), 0);
            return;
        }
        s.swapping = true;
        s.elapsed = 0;
        holdHeight();
        setView(function (v) {
            return { ...v, reveal: false, leaving: true };
        });
        later(function () {
            s.current = page;
            showPage(page, "swap-in");
            holdHeight();
            later(function () {
                s.swapping = false;
            }, reduceMotion ? 0 : 1000);
        }, reduceMotion ? 0 : 750);
    }

    //Képernyőméret-váltáskor újraszámolja az oldalakat, és visszaáll az első oldalra
    function relayout() {
        const s = st.current;
        s.pp = perPage();
        s.pages = Math.ceil(TRADES.length / s.pp);
        s.current = 0;
        s.elapsed = 0;
        s.maxHeight = 0;
        s.swapping = false;
        gridRef.current.style.minHeight = "";
        flushSync(function () {
            setLayout({ pp: s.pp, pages: s.pages, compact: mqMobile.matches });
            setView({ page: 0, cls: "", reveal: false, leaving: false, gen: ++gen.current });
        });
        holdHeight();
    }

    //Az eseménykezelők mindig a legfrissebb függvényeket hívják
    const api = useRef({});
    api.current.goTo = goTo;
    api.current.slideTo = slideTo;
    api.current.relayout = relayout;
    api.current.holdHeight = holdHeight;

    //Egyszeri beállítások: képernyőméret-figyelés, húzás (swipe), láthatóság-figyelés, hover-állapot és az automatikus lapozó ciklus
    useEffect(() => {
        const g = gridRef.current;
        const pager = pagerRef.current;
        const s = st.current;
        const cleanups = [];

        function listen(target, type, handler, opts) {
            target.addEventListener(type, handler, opts);
            cleanups.push(function () {
                target.removeEventListener(type, handler, opts);
            });
        }

        const onMq = function () {
            api.current.relayout();
        };
        mqMobile.addEventListener("change", onMq);
        mqTablet.addEventListener("change", onMq);
        cleanups.push(function () {
            mqMobile.removeEventListener("change", onMq);
            mqTablet.removeEventListener("change", onMq);
        });

        //Húzás kezdete (csak mobilon/tableten)
        listen(g, "pointerdown", function (e) {
            if (!isSlide() || s.swapping || (e.pointerType === "mouse" && e.button !== 0)) {
                return;
            }
            s.drag = { x: e.clientX, y: e.clientY, dx: 0, active: false };
        });
        //Húzás közben a rács követi az ujjat, és halványodik
        listen(g, "pointermove", function (e) {
            const drag = s.drag;
            if (!drag) {
                return;
            }
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (!drag.active) {
                if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) {
                    return;
                }
                drag.active = true;
                try {
                    g.setPointerCapture(e.pointerId);
                } catch (_) { }
            }
            drag.dx = dx;
            g.style.transform = "translateX(" + dx + "px)";
            g.style.opacity = String(1 - Math.min(Math.abs(dx) / g.offsetWidth, 0.6));
        });
        //Húzás vége: ha elég nagy a mozdulat, lapoz a megfelelő irányba, különben visszarugózik
        function endDrag() {
            if (!s.drag) {
                return;
            }
            const d = s.drag;
            s.drag = null;
            if (!d.active) {
                return;
            }
            s.justDragged = true;
            later(function () {
                s.justDragged = false;
            }, 60);
            if (Math.abs(d.dx) > Math.min(80, g.offsetWidth * 0.2) && s.pages > 1) {
                const dir = d.dx < 0 ? 1 : -1;
                api.current.slideTo((s.current + dir + s.pages) % s.pages, dir, d.dx, g.style.opacity);
            } else {
                g.style.transition = "transform .25s ease, opacity .25s ease";
                g.style.transform = "";
                g.style.opacity = "";
                later(function () {
                    g.style.transition = "";
                }, 260);
            }
        }
        listen(g, "pointerup", endDrag);
        listen(g, "pointercancel", endDrag);
        //Húzás utáni "kattintást" elnyeljük, hogy ne nyisson meg véletlenül semmit
        listen(g, "click", function (e) {
            if (s.justDragged) {
                e.preventDefault();
                e.stopPropagation();
            }
        }, true);

        //Csak akkor lapoz automatikusan, ha a rács legalább 35%-ban látszik
        const io = new IntersectionObserver(function (entries) {
            s.inView = entries[0].isIntersecting;
            if (s.inView) {
                api.current.holdHeight();
            }
        }, { threshold: 0.35 });
        io.observe(g);
        cleanups.push(function () {
            io.disconnect();
        });

        //Egér fölött / fókusz alatt az automatikus lapozás megáll
        if (canHover) {
            ["mouseenter", "focusin"].forEach(function (ev) {
                listen(g, ev, function () {
                    s.hovered = true;
                });
                listen(pager, ev, function () {
                    s.hovered = true;
                });
            });
            ["mouseleave", "focusout"].forEach(function (ev) {
                listen(g, ev, function () {
                    s.hovered = false;
                });
                listen(pager, ev, function () {
                    s.hovered = false;
                });
            });
        }

        //Automatikus lapozó ciklus: képkockánként növeli az eltelt időt, tölti az aktív pontot, idő lejártakor lapoz
        let last = performance.now();
        let raf = 0;
        (function tick(now) {
            const dt = Math.min(now - last, 100);
            last = now;
            if (s.inView && !s.hovered && !s.drag && !s.swapping && !document.hidden && !document.querySelector(".modal:not([hidden])")) {
                s.elapsed += dt;
                const fill = dotFills.current[s.current];
                const ms = rotateMs();
                if (fill) {
                    fill.style.transform = "scaleX(" + Math.min(s.elapsed / ms, 1) + ")";
                }
                if (s.elapsed >= ms) {
                    api.current.goTo((s.current + 1) % s.pages, 1);
                }
            }
            raf = requestAnimationFrame(tick);
        })(last);
        cleanups.push(function () {
            cancelAnimationFrame(raf);
        });

        return () => {
            cleanups.forEach(function (fn) {
                fn();
            });
            timers.current.forEach(clearTimeout);
            timers.current = [];
        };
    }, []);

    //A kártyán belüli egérpozíció (--x, --y) a fényfolt effekthez
    function onMouseMove(event) {
        const card = event.target.closest(".service-card");
        if (card) {
            const rect = card.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            card.style.setProperty("--x", x + "px");
            card.style.setProperty("--y", y + "px");
        }
    }

    //Az aktuális oldal kártyái
    const cards = TRADES.slice(view.page * layout.pp, view.page * layout.pp + layout.pp);

    return (
        <section className="services-section" id="szolgaltatasok">
            <div className="wrap">
                <Reveal className="section-title-wrap">
                    <h2>SZOLGÁLTATÁSAINK</h2>
                    <p>Válassz a legnépszerűbb szakterületek közül és találj megfelelő mestert a feladatra.</p>
                </Reveal>
                <div className="services-grid" id="servicesGrid" data-stagger="" ref={gridRef} onMouseMove={onMouseMove}>
                    {cards.map((t, k) => (view.reveal
                        ? (
                            <Reveal variant="up" className="service-card" key={view.gen + "-" + k}>
                                <TradeBody t={t} />
                            </Reveal>
                        ) : (
                            <div
                                className={"service-card" + (view.leaving ? " swap-out" : "") + (view.cls ? " " + view.cls : "")}
                                style={{ "--sd": (k * (view.leaving ? 0.1 : 0.12)) + "s" }}
                                key={view.gen + "-" + k}
                            >
                                <TradeBody t={t} />
                            </div>
                        )
                    ))}
                </div>
                <div className={"services-pager" + (layout.compact ? " is-compact" : "")} role="group" aria-label="Szakmák oldalai" ref={pagerRef}>
                    {Array.from({ length: layout.pages }, (_, p) => (
                        <button
                            type="button"
                            className={"pager-dot" + (p === view.page ? " is-active" : "")}
                            aria-label={(p + 1) + ". oldal"}
                            aria-current={p === view.page ? "true" : "false"}
                            onClick={() => goTo(p)}
                            key={p}
                        >
                            <i ref={(el) => {
                                dotFills.current[p] = el;
                            }} />
                        </button>
                    ))}
                    <span className="pager-count">{view.page + 1} / {layout.pages}</span>
                </div>
            </div>
        </section>
    );
}