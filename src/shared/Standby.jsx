// Készenléti mód
//Ha 2 percig (vagy a window.maszekStandbyMs-ben megadott ideig) nincs semmilyen aktivitás, egy teljes képernyős bemutató takarja el az oldalt (logó, óra, szlogen)
//Bármilyen egér/billentyű/érintés/görgetés kilépteti
import React from "react";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";

//Ennyi tétlenség után lép be a készenléti mód
const IDLE_MS = window.maszekStandbyMs || 2 * 60 * 1000;
//Ezek az események számítanak aktivitásnak
const EVENTS = ["mousemove", "mousedown", "pointerdown", "keydown", "touchstart", "wheel", "scroll"];
//A háttérben lebegő ikonok: [ikon, vízszintes hely, függőleges hely, késleltetés]
const ICONS = [
    ["⚡", "9%", "16%", "0s"],
    ["💧", "86%", "12%", "1.2s"],
    ["🎨", "12%", "70%", "2.1s"],
    ["🔧", "82%", "66%", "0.7s"],
    ["🏠", "92%", "40%", "1.8s"],
    ["🛠️", "46%", "6%", "2.6s"]
];
//A szlogen szavai; az utolsó kiemelt (<em>)
const TITLE = ["Minden", "hibára", "van", "egy", "jó", <em key="m">mester.</em>];

//A felszálló szikrák: determinisztikus számolással, hogy mindig ugyanúgy nézzenek ki
const SPARKS = Array.from({ length: 28 }, (_, i) => {
    const x = (i * 37 + 11) % 100;
    const size = 2 + (i % 4);
    const dur = 9 + (i % 7) * 1.6;
    const delay = -((i * 1.7) % dur);
    return { "--x": x + "%", "--s": size + "px", "--t": dur + "s", "--d": delay + "s" };
});

//Az óra szövegei magyar formátumban (idő + dátum)
function clockStrings() {
    const now = new Date();
    return {
        time: now.toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" }),
        date: now.toLocaleDateString("hu-HU", { month: "long", day: "numeric", weekday: "long" })
    };
}

//A komponens: addig nem rajzol semmit, amíg először nem lép be készenléti módba
export default function Standby() {
    const [built, setBuilt] = useState(false);
    const [on, setOn] = useState(false);
    const [clock, setClock] = useState({ time: "", date: "" });
    const [logoFailed, setLogoFailed] = useState(false);
    const overlayRef = useRef(null);
    const activeRef = useRef(false);
    const timerRef = useRef(0);
    const clockTimerRef = useRef(0);

    //A belépés/kilépés/időzítő függvények refben vannak, hogy a window figyelők sose használjanak elavult változatot
    const api = useRef({});
    //Belépés a készenléti módba: felépíti a takarót, indítja az órát, leveszi a fókuszt
    api.current.enter = function enter() {
        if (activeRef.current) {
            return;
        }
        activeRef.current = true;
        setBuilt(true);
        setClock(clockStrings());
        clockTimerRef.current = setInterval(function () {
            setClock(clockStrings());
        }, 1000);
        setOn(true);
        if (document.activeElement && document.activeElement.blur) {
            document.activeElement.blur();
        }
    };
    //Kilépés: leállítja az órát és elrejti a takarót
    api.current.leave = function leave() {
        activeRef.current = false;
        clearInterval(clockTimerRef.current);
        setOn(false);
    };
    //Újraindítja a tétlenség-számlálót
    api.current.arm = function arm() {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(api.current.enter, IDLE_MS);
    };

    //A takarót először is-on osztály nélkül kell kirajzolni, különben a beúszó animáció nem játszódna le
    //Ezért kényszerítünk egy elrendezést (offsetWidth), és csak utána kapcsoljuk be
    const shown = built && on;
    const [reallyOn, setReallyOn] = useState(false);
    useLayoutEffect(() => {
        if (shown) {
            void (overlayRef.current && overlayRef.current.offsetWidth);
            setReallyOn(true);
        } else {
            setReallyOn(false);
        }
    }, [shown]);

    //Aktivitás-figyelők a window-n
    useEffect(() => {
        //Aktivitás: ha a készenléti mód aktív, kilépünk és az eseményt elnyeljük
        function onActivity(e) {
            if (activeRef.current) {
                e.preventDefault();
                e.stopPropagation();
                api.current.leave();
            }
            api.current.arm();
        }
        //A kattintást is elnyeljük, amíg a készenléti mód látszik
        function onClick(e) {
            if (activeRef.current) {
                e.preventDefault();
                e.stopPropagation();
            }
        }
        //Ha a fül újra láthatóvá válik, újraindítjuk a számlálót
        function onVisibility() {
            if (!document.hidden) {
                api.current.arm();
            }
        }

        EVENTS.forEach(function (type) {
            window.addEventListener(type, onActivity, { capture: true, passive: false });
        });
        document.addEventListener("click", onClick, true);
        document.addEventListener("visibilitychange", onVisibility);
        window.maszekStandby = { enter: api.current.enter, leave: api.current.leave };
        api.current.arm();

        return () => {
            EVENTS.forEach(function (type) {
                window.removeEventListener(type, onActivity, { capture: true });
            });
            document.removeEventListener("click", onClick, true);
            document.removeEventListener("visibilitychange", onVisibility);
            clearTimeout(timerRef.current);
            clearInterval(clockTimerRef.current);
            activeRef.current = false;
        };
    }, []);

    //Amíg nem építettük fel, nincs mit megjeleníteni
    if (!built) {
        return null;
    }

    return (
        <div
            className={"standby" + (reallyOn ? " is-on" : "")}
            role="dialog"
            aria-label="Készenléti mód"
            aria-hidden={on ? "false" : "true"}
            ref={overlayRef}
        >
            <div className="standby-sparks" aria-hidden="true">
                {SPARKS.map((s, i) => <i key={i} style={s} />)}
            </div>
            <div className="standby-icons" aria-hidden="true">
                {ICONS.map((i, k) => (
                    <span key={k} style={{ "--x": i[1], "--y": i[2], "--d": i[3], "--k": k % 3 }}>{i[0]}</span>
                ))}
            </div>
            <div className="standby-clock" aria-hidden="true">
                <b className="standby-time">{clock.time}</b>
                <span className="standby-date">{clock.date}</span>
            </div>
            <div className="standby-inner">
                <div className="standby-top">
                    {logoFailed
                        ? <span className="standby-word-mark">MASZEK</span>
                        : <img className="standby-logo" src="assets/image/maszek_fullLogo.png" alt="MASZEK" onError={() => setLogoFailed(true)} />}
                    <span className="standby-tag">Magyar Szakember Kereső</span>
                </div>
                <h2 className="standby-title" aria-label="Minden hibára van egy jó mester.">
                    {TITLE.map((w, i) => (
                        <Fragment key={i}>
                            {i > 0 && " "}
                            <span className="standby-word" aria-hidden="true" style={{ "--w": i }}><span>{w}</span></span>
                        </Fragment>
                    ))}
                </h2>
                <div className="standby-bottom">
                    <p className="standby-hint">Nyomj meg egy gombot vagy mozdítsd az egeret a folytatáshoz</p>
                </div>
            </div>
        </div>
    );
}