//A belépés űrlap
//Két mező (felhasználónév, jelszó), szemecske a jelszóhoz, hibaüzenet-sáv, és a mentett felhasználók (localStorage) ellenőrzése. Sikeres belépés után átmenetes navigáció a főoldalra
import React from "react";
import { useRef, useState } from "react";
import { goClick } from "../../shared/transition.js";
import { useField, useShake, fields, wait } from "./fields.jsx";
import { api, APP_URL, TOKEN_KEY } from "./storage.js";
import { Eye, usePasswordToggle } from "./Eye.jsx";

export default function LoginForm({ active, switched, setMode }) {
    const alertRef = useRef(null);
    const [alert, setAlert] = useState({ open: false, text: "", action: null });
    const [alertShaking, shakeAlert] = useShake(alertRef);
    const [btn, setBtn] = useState({ loading: false, done: false });
    const btnRef = useRef(btn);
    btnRef.current = btn;

    //Elrejti a hibasávot
    function hideAlert() {
        setAlert((a) => ({ ...a, open: false }));
    }
    //Hibasáv megjelenítése szöveggel és opcionális gombbal (pl. "Regisztráció")
    function showAlert(text, action) {
        setAlert({ open: true, text: text, action: action || null });
        shakeAlert();
    }

    //Felhasználónév mező: csak annyit ellenőriz, hogy ki van-e töltve
    const lUser = useField("fnev_be", {
        quiet: true,
        check: function (v) {
            return v ? "" : "Add meg a felhasználónevedet.";
        },
        onInput: hideAlert
    });
    //Jelszó mező: csak annyit ellenőriz, hogy ki van-e töltve
    const lPass = useField("jelszo_be", {
        quiet: true,
        read: function () {
            return lPass.input.value;
        },
        check: function (v) {
            return v ? "" : "Add meg a jelszavadat.";
        },
        onInput: hideAlert
    });
    //A jelszó láthatóságát váltó szemecske
    const eye = usePasswordToggle(lPass);

    //Sikeres belépés: a token mentése, majd átlépés a felhasználói felületre (mesternél egyelőre csak üzenet)
    async function finishLogin(user) {
        try {
            localStorage.setItem(TOKEN_KEY, user.token);
            localStorage.setItem("maszek_tipus", user.tipus);
        } catch (e) { }
        if (user.tipus === "mester") {
            setBtn((b) => ({ ...b, loading: false }));
            showAlert("Üdv, " + user.nev + "! A mesterfiókod aktív, a mester felület hamarosan elérhető lesz.");
            return;
        }
        setBtn((b) => ({ ...b, loading: false, done: true }));
        await wait(1100);
        if (window.maszekGo) {
            window.maszekGo(APP_URL);
        } else {
            window.location.href = APP_URL;
        }
    }

    async function onSubmit(e) {
        e.preventDefault();
        if (btnRef.current.loading || btnRef.current.done) {
            return;
        }
        hideAlert();

        //Mindkét mezőt ellenőrizzük; az első hibásra visszük a fókuszt és megrázzuk a mezőt
        let firstBad = null;
        [lUser, lPass].forEach(function (f) {
            f.touched = true;
            if (!f.update(true)) {
                f.shake();
                if (!firstBad) {
                    firstBad = f;
                }
            }
        });
        if (firstBad) {
            firstBad.input.focus();
            return;
        }

        setBtn((b) => ({ ...b, loading: true }));
        //Belépés az API-n át: a szerver ellenőrzi a felhasználónevet és a jelszót
        const name = lUser.read();
        const t0 = Date.now();
        const res = await api("/api/auth/login", { azonosito: name, jelszo: lPass.read() });
        await wait(Math.max(0, 700 - (Date.now() - t0)));

        if (res.ok) {
            finishLogin(res.data);
            return;
        }
        setBtn((b) => ({ ...b, loading: false }));

        const h = res.data && res.data.hiba;
        if (h === "nincs_fiok") {
            lUser.paint("invalid", "Ilyen felhasználónév nem található.");
            lUser.shake();
            showAlert("Ehhez a névhez még nincs fiók. Új vagy nálunk?", {
                label: "Regisztráció",
                run: function () {
                    setMode("register");
                    setTimeout(function () {
                        const t = fields.felhasznalonev && fields.felhasznalonev.input;
                        if (t && name && /^[A-Za-z0-9._-]{3,20}$/.test(name)) {
                            t.value = name;
                            fields.felhasznalonev.dirty = true;
                        }
                    }, 50);
                }
            });
            lUser.input.focus();
        } else if (h === "rossz_jelszo") {
            lPass.paint("invalid", "Hibás jelszó. Próbáld újra!");
            lPass.shake();
            showAlert("A megadott jelszó nem egyezik a fiókodéval.");
            lPass.input.select();
        } else {
            showAlert((res.data && res.data.uzenet) || "A belépés nem sikerült. Próbáld újra később.");
        }
    }

    return (
        <div className={"form-view" + (active ? " is-active" : "")} id="view-login" data-view="login" inert={!active} aria-hidden={switched ? String(!active) : undefined}>
            <div className="view-top rise" style={{ "--i": "0" }}>
                <a className="back-link" href="index.html" onClick={goClick("index.html", "back")}>
                    <svg className="ico">
                        <use href="#i-arrow-left" />
                    </svg>
                    {" "}
                    Főoldal
                </a>
                <button type="button" className="switch-link" onClick={() => setMode("register")}>Nincs még fiókod? <b>Regisztráció</b></button>
            </div>

            <div className="view-body">
                <header className="view-head rise" style={{ "--i": "1" }}>
                    <p className="eyebrow">Üdv újra!</p>
                    <h1>Bejelentkezés</h1>
                    <p className="lead">Lépj be, és folytasd ott, ahol legutóbb abbahagytad.</p>
                </header>

                <form id="login-form" noValidate autoComplete="on" onSubmit={onSubmit}>
                    <div className={"form-alert" + (alert.open ? " is-open" : "") + (alertShaking ? " shake" : "")} id="login-alert" role="alert" aria-live="assertive" ref={alertRef}>
                        <div className="form-alert-inner">
                            <svg className="ico">
                                <use href="#i-alert" />
                            </svg>
                            <p id="login-alert-text">{alert.text}</p>
                            <button type="button" className="alert-action" id="login-alert-action" hidden={!alert.action} onClick={() => alert.action && alert.action.run()}>{alert.action ? alert.action.label : "Regisztráció"}</button>
                        </div>
                    </div>

                    <div {...lUser.wrapProps("rise", { "--i": "2" })}>
                        <label htmlFor="fnev_be">Felhasználónév</label>
                        <div className="control">
                            <svg className="ico lead-ico">
                                <use href="#i-user" />
                            </svg>
                            <input {...lUser.inputProps} name="username" type="text" autoComplete="username" placeholder="Pl. kovacs.peter" autoCapitalize="none" spellCheck="false" />
                            <span className="state-ico ok">
                                <svg>
                                    <use href="#i-check" />
                                </svg>
                            </span>
                            <span className="state-ico bad">
                                <svg>
                                    <use href="#i-alert" />
                                </svg>
                            </span>
                        </div>
                        {lUser.msg}
                    </div>

                    <div {...lPass.wrapProps("rise", { "--i": "3" })}>
                        <label htmlFor="jelszo_be">Jelszó</label>
                        <div className="control">
                            <svg className="ico lead-ico">
                                <use href="#i-lock" />
                            </svg>
                            <input {...lPass.inputProps} name="password" type={eye.shown ? "text" : "password"} autoComplete="current-password" placeholder="Írd be a jelszavad" />
                            <Eye id="jelszo_be" eye={eye} />
                        </div>
                        {lPass.msg}
                    </div>

                    <button type="submit" className={"btn btn-primary btn-block rise" + (btn.loading ? " is-loading" : "") + (btn.done ? " is-done" : "")} style={{ "--i": "4" }} id="login-submit">
                        <span className="btn-label">
                            Bejelentkezés
                            {" "}
                            <svg className="ico">
                                <use href="#i-arrow-right" />
                            </svg>
                        </span>
                        <span className="btn-spinner" aria-hidden="true" />
                        <span className="btn-done" aria-hidden="true">
                            <svg className="ico">
                                <use href="#i-check" />
                            </svg>
                            {" "}
                            Sikeres belépés
                        </span>
                    </button>
                </form>
            </div>
        </div>
    );
}