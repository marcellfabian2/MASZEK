// A belépés / regisztráció oldal (registration.html) gyökér komponense
// Feladatai:
// - eldönti, melyik nézet látszik (login / register) az URL hash alapján (#belepes, #regisztracio),
// - a nézetváltás (setMode): hash, oldalcím és fókusz frissítése, animációk letiltása indításkor,
// - a közös értesítő sáv (toast) kezelése,
// - összefűzi a Panel-t (bal oldali kép/szöveg), a LoginForm-ot és a RegisterForm-ot
import React from "react";
import { useEffect, useRef, useState } from "react";
import PageTransition from "../../shared/PageTransition.jsx";
import Standby from "../../shared/Standby.jsx";
import LoginForm from "./LoginForm.jsx";
import RegisterForm from "./RegisterForm.jsx";
import Panel from "./Panel.jsx";
import { fields, canHover, reduceMotion } from "./fields.jsx";

//A böngésző címsorának hash-éből kiolvassa a módot: #regisztracio = register, minden más = login
function modeFromHash() {
    return /regisztr/i.test(location.hash) ? "register" : "login";
}

export default function RegistrationApp() {
    //A kezdő mód csak egyszer számolódik ki az oldal betöltésekor
    const startMode = useRef(modeFromHash()).current;
    const [mode, setModeState] = useState(startMode);
    const modeRef = useRef(startMode);
    const [switched, setSwitched] = useState(startMode === "register");
    const [shellType, setShellType] = useState("");
    const [booting, setBooting] = useState(true);
    const [noTrans, setNoTrans] = useState(startMode === "register");
    const [toastState, setToastState] = useState({ open: false, text: "", ok: false, action: null });
    //A toast eltűnését és az egyéb időzített teendőket itt tartjuk, hogy kilépéskor mind törölhető legyen
    const toastTimer = useRef(0);
    const timers = useRef([]);

    //setTimeout, amit a komponens megszűnésekor automatikusan töröl
    function later(fn, ms) {
        const t = setTimeout(fn, ms);
        timers.current.push(t);
        return t;
    }

    //Elrejti az értesítő sávot
    function hideToast() {
        setToastState((t) => ({ ...t, open: false }));
    }
    //Értesítő megjelenítése (szöveg + opcionális művelet gomb); pár másodperc után magától eltűnik
    function toast(text, opts) {
        opts = opts || {};
        setToastState({ open: true, text: text, ok: !!opts.ok, action: opts.action || null });
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(hideToast, opts.action ? 7000 : 4200);
    }

    //Az értesítő gombjának kattintása: lefuttatja a toast-hoz megadott műveletet, majd elrejti
    function onToastAction() {
        hideToast();
        if (toastState.action) {
            toastState.action.run();
        }
    }

    //Nézetváltás belépés <-> regisztráció: állapot, hash (history), oldalcím és az első mező fókusza
    function setMode(next, opts) {
        opts = opts || {};
        if (modeRef.current === next) {
            return;
        }
        modeRef.current = next;
        setModeState(next);
        setSwitched(true);
        hideToast();
        document.title = (next === "register" ? "Regisztráció" : "Bejelentkezés");
        if (opts.history !== false) {
            try {
                history.replaceState(null, "", next === "register" ? "#regisztracio" : "#belepes");
            } catch (e) { }
        }
        if (opts.focus !== false && canHover && next === "login") {
            later(function () {
                const first = fields.fnev_be && fields.fnev_be.input;
                if (first && first.offsetParent !== null) {
                    first.focus({ preventScroll: true });
                }
            }, reduceMotion ? 0 : 1000);
        }
    }

    //A legfrissebb függvények refben, hogy a window figyelők (hashchange) ne használjanak elavultat
    const api = useRef({});
    api.current.setMode = setMode;

    //Indításkor: a hash alapján beállítja a címet, a hashchange-et figyeli (böngésző vissza/előre), és bekapcsolja az animációkat
    useEffect(() => {
        window.maszekSetMode = function (m, o) {
            api.current.setMode(m, o);
        };
        //A hash megváltozott (vissza gomb vagy kézi átírás): átváltunk a megfelelő nézetre
        function onHash() {
            api.current.setMode(modeFromHash(), { history: false });
        }
        window.addEventListener("hashchange", onHash);

        if (startMode === "register") {
            document.title = "Regisztráció";
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    setNoTrans(false);
                });
            });
        }
        later(function () {
            setBooting(false);
        }, 1800);
        if (canHover && startMode === "login") {
            later(function () {
                const first = fields.fnev_be && fields.fnev_be.input;
                if (first) {
                    first.focus({ preventScroll: true });
                }
            }, reduceMotion ? 0 : 900);
        }

        return () => {
            window.removeEventListener("hashchange", onHash);
            timers.current.forEach(clearTimeout);
            clearTimeout(toastTimer.current);
        };
    }, []);

    return (
        <>
            <PageTransition />

            <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
                <defs>
                    <symbol id="i-user" viewBox="0 0 24 24">
                        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                    </symbol>
                    <symbol id="i-lock" viewBox="0 0 24 24">
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </symbol>
                    <symbol id="i-calendar" viewBox="0 0 24 24">
                        <rect x="3" y="4" width="18" height="18" rx="2" />
                        <path d="M16 2v4M8 2v4M3 10h18" />
                    </symbol>
                    <symbol id="i-pin" viewBox="0 0 24 24">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                        <circle cx="12" cy="10" r="3" />
                    </symbol>
                    <symbol id="i-phone" viewBox="0 0 24 24">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </symbol>
                    <symbol id="i-mail" viewBox="0 0 24 24">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-10 6L2 7" />
                    </symbol>
                    <symbol id="i-note" viewBox="0 0 24 24">
                        <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                        <path d="M14 3v6h6M8 13h8M8 17h5" />
                    </symbol>
                    <symbol id="i-eye" viewBox="0 0 24 24">
                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                    </symbol>
                    <symbol id="i-eye-off" viewBox="0 0 24 24">
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line x1="2" x2="22" y1="2" y2="22" />
                    </symbol>
                    <symbol id="i-check" viewBox="0 0 24 24">
                        <polyline points="20 6 9 17 4 12" />
                    </symbol>
                    <symbol id="i-alert" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                    </symbol>
                    <symbol id="i-arrow-right" viewBox="0 0 24 24">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                    </symbol>
                    <symbol id="i-arrow-left" viewBox="0 0 24 24">
                        <path d="M19 12H5M12 19l-7-7 7-7" />
                    </symbol>
                    <symbol id="i-close" viewBox="0 0 24 24">
                        <path d="M18 6 6 18M6 6l12 12" />
                    </symbol>
                </defs>
            </svg>

            <main className={"shell" + (booting ? " is-booting" : "") + (noTrans ? " no-trans" : "")} id="shell" data-mode={mode} data-type={shellType || undefined}>
                <section className="forms">
                    <LoginForm active={mode === "login"} switched={switched} setMode={setMode} />
                    <RegisterForm active={mode === "register"} switched={switched} setMode={setMode} toast={toast} setShellType={setShellType} />
                </section>

                <Panel setMode={setMode} />

                <div className={"toast" + (toastState.open ? " is-open" : "") + (toastState.ok ? " is-ok" : "")} id="toast" role="status" aria-live="polite">
                    <svg className="ico">
                        <use href="#i-check" />
                    </svg>
                    <span id="toast-text">{toastState.text}</span>
                    <button type="button" className="toast-action" id="toast-action" hidden={!toastState.action} onClick={onToastAction}>{toastState.action ? toastState.action.label : ""}</button>
                </div>
            </main>
            <Standby />
        </>
    );
}