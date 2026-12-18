//A regisztrációs űrlap
//  1. Típus - Felhasználó vagy Mester kártya választása
//  2. Rólad - teljes név, születési dátum
//  3. Elérhetőség - telefon, e-mail, lakcím
//  4. Fiók - felhasználónév, jelszó (erősségmérővel és szabálylistával)
//Minden mező a fields.jsx useField hookjával él (ellenőrzés, hibaüzenet, rázás)
//Beküldéskor elmenti a felhasználót (storage.js), sikeres képernyőt és konfettit mutat, majd átvisz a belépéshez a most létrehozott adatokkal kitöltve
import React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { goClick } from "../../shared/transition.js";
import { useField, useShake, fields, wait, reduceMotion, canHover } from "./fields.jsx";
import { Eye, usePasswordToggle } from "./Eye.jsx";
import { api, markTaken } from "./storage.js";
import {
    checkFullName, checkBirth, checkPhone, checkEmail, checkAddress, checkUsername, checkPassword,
    nameFormat, phoneFormat, emailFormat, addressFormat, noSpaceFormat, noteFormat,
    PW_RULES, pwIssue, LEVEL_LABELS
} from "./validators.js";

const NOTE_MAX = 200;
const TYPE_LABEL = { felhasznalo: "Felhasználó", mester: "Mester" };
const TYPE_RGB = { felhasznalo: "29,158,117", mester: "216,90,48" };
const STEP_FIELDS = {
    1: [],
    2: ["teljnev", "szuldatum", "tel"],
    3: ["email", "lakcim", "megjegyzes"],
    4: ["felhasznalonev", "jelszo", "jelszomegegyszer"]
};
const LEADS = {
    1: "Válaszd ki, hogyan használod a MASZEK-et.",
    2: "Mesélj magadról röviden.",
    3: "Hogyan érhetünk el?",
    4: "Már csak a belépési adataid hiányoznak."
};
const STEPPER = [[1, "Típus"], [2, "Rólad"], [3, "Elérhetőség"], [4, "Fiók"]];
const RULES = [["hossz", "8+ karakter"], ["nagybetu", "Nagybetű"], ["szam", "Szám"], ["specialis", "Speciális jel"]];
const TOTAL = 4;
function todayISO() {
    const t = new Date();
    const p = function (n) {
        return String(n).padStart(2, "0");
    };
    return t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate());
}

//Egy típusválasztó kártya (Felhasználó / Mester): egérrel dőlő, fényt követő hatás, kijelölés, kitörő pöttyök
function TypeCard({ type, style, color, mid, selected, dim, bursts, onPick, title, sub, perks, art }) {
    const ref = useRef(null);
    //Egérmozgásra kiszámolja a kártya dőlését és a fényfolt helyét (csak ha van hover)
    function onMove(e) {
        if (e.pointerType !== "mouse" || reduceMotion) {
            return;
        }
        const card = ref.current;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        card.style.setProperty("--rx", ((0.5 - py) * 9).toFixed(2) + "deg");
        card.style.setProperty("--ry", ((px - 0.5) * 11).toFixed(2) + "deg");
    }
    //Egér elhagyásakor alaphelyzetbe áll a kártya
    function onLeave() {
        ref.current.style.removeProperty("--rx");
        ref.current.style.removeProperty("--ry");
    }
    return (
        <button
            type="button"
            className={"type-card" + (selected ? " is-selected" : "") + (dim ? " is-dim" : "")}
            data-type={type}
            aria-pressed={selected ? "true" : "false"}
            style={style}
            ref={ref}
            onClick={() => onPick(type, color, mid)}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
        >
            <span className="tc-inner">
                <span className="tc-glow" />
                <span className="tc-badge"><svg><use href="#i-check" /></svg></span>
                <span className="tc-art">
                    {art}
                    {bursts.map((b) => <i className="burst" key={b.id} style={b.style} />)}
                </span>
                <span className="tc-title">{title}</span>
                <span className="tc-sub">{sub}</span>
                <span className="tc-perks">
                    {perks.map((p) => <span key={p}>{p}</span>)}
                </span>
            </span>
        </button>
    );
}

//active: látszik-e ez a nézet; toast / setShellType: a szülőtől kapott segédek
export default function RegisterForm({ active, switched, setMode, toast, setShellType }) {
    //DOM elemek hivatkozásai (űrlap, lépések, gombok, típuskártyák)
    const formRef = useRef(null);
    const stepsRef = useRef(null);
    const paneRefs = useRef([]);
    const actionsRef = useRef(null);
    const typesRef = useRef(null);
    //Időzítők, hogy kilépéskor mind törölhető legyen
    const timers = useRef([]);
    //Fut-e épp a beküldés; stepRef: aktuális lépés (a figyelőknek mindig friss érték kell)
    const loadingRef = useRef(false);
    const stepRef = useRef(1);
    //Az utoljára regisztrált felhasználó adatai (a belépés előtöltéséhez)
    const lastRegistered = useRef(null);
    const pwCloseTimer = useRef(0);
    const advanceTimer = useRef(0);

    const [step, setStep] = useState(1);
    const [headKey, setHeadKey] = useState(0);
    const [regTipus, setRegTipus] = useState("");
    //A választott fióktípus refben is (azonnali olvasáshoz) és state-ben is (rajzoláshoz)
    const regTipusRef = useRef("");
    const [loading, setLoading] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [flowHidden, setFlowHidden] = useState(false);
    const [success, setSuccess] = useState(null);
    const [confetti, setConfetti] = useState([]);
    const [bursts, setBursts] = useState([]);
    const [note, setNote] = useState("");
    const [pwv, setPwv] = useState("");
    const [pwOpen, setPwOpen] = useState(false);
    const [pwUp, setPwUp] = useState(false);
    const [typesShaking, shakeTypes] = useShake(typesRef);

    //setTimeout, amit megszűnéskor törlünk
    function later(fn, ms) {
        const t = setTimeout(fn, ms);
        timers.current.push(t);
        return t;
    }
    useEffect(() => () => {
        timers.current.forEach(clearTimeout);
        clearTimeout(pwCloseTimer.current);
        clearTimeout(advanceTimer.current);
    }, []);

    //A mezők: mindegyik useField, a megfelelő ellenőrző (check) és formázó (format) függvénnyel a validators.js-ből
    const fTeljnev = useField("teljnev", { check: checkFullName, format: nameFormat });
    const fSzul = useField("szuldatum", { check: checkBirth, touchOnInput: true });
    const fTel = useField("tel", { check: checkPhone, format: phoneFormat });
    const fEmail = useField("email", { check: checkEmail, format: emailFormat });
    const fLakcim = useField("lakcim", { check: checkAddress, format: addressFormat });
    //Felhasználónév: foglaltság ellenőrzése is (storage.js)
    const fFnev = useField("felhasznalonev", {
        check: checkUsername,
        format: noSpaceFormat,
        onInput: function () {
            if (fields.jelszo && fields.jelszo.dirty) {
                fields.jelszo.update(false);
            }
        }
    });
    const fNote = useField("megjegyzes", {
        quiet: true,
        check: function () {
            return "";
        },
        format: noteFormat,
        onInput: function () {
            syncNote();
        }
    });
    //Jelszó: szabályok ellenőrzése, a felhasználónévhez hasonló jelszót nem fogad el
    const fJelszo = useField("jelszo", {
        read: function () {
            return fJelszo.input.value;
        },
        check: function (v) {
            return checkPassword(v, function () {
                return fields.felhasznalonev ? fields.felhasznalonev.read() : "";
            });
        },
        onInput: function (f) {
            setPwv(f.input.value);
            if (fields.jelszomegegyszer && fields.jelszomegegyszer.dirty) {
                fields.jelszomegegyszer.update(true);
            }
        }
    });
    //Jelszó megerősítése: egyeznie kell az előzővel
    const fConfirm = useField("jelszomegegyszer", {
        read: function () {
            return fConfirm.input.value;
        },
        check: function (v) {
            if (!v) {
                return "Írd be még egyszer a jelszót.";
            }
            if (v !== fields.jelszo.input.value) {
                return "A két jelszó nem egyezik.";
            }
            return { text: "A jelszavak egyeznek." };
        }
    });
    //A két jelszómező szemecskéje
    const eyePw = usePasswordToggle(fJelszo);
    const eyeConfirm = usePasswordToggle(fConfirm);

    useEffect(() => {
        const el = fields.szuldatum.input;
        const t = new Date();
        const iso = function (d) {
            return d.toISOString().slice(0, 10);
        };
        el.max = iso(t);
        el.min = iso(new Date(t.getFullYear() - 120, t.getMonth(), t.getDate()));
        const mark = function () {
            el.classList.toggle("has-value", !!el.value);
        };
        ["input", "change", "blur"].forEach(function (ev) {
            el.addEventListener(ev, mark);
        });
        mark();
        return () => ["input", "change", "blur"].forEach(function (ev) {
            el.removeEventListener(ev, mark);
        });
    }, []);

    //A megjegyzés szövege vesszőnként darabolva (a gyorsgombok / chipek ezt használják)
    function noteTokens(v) {
        return v.split(/,\s*/).map(function (s) {
            return s.trim();
        }).filter(Boolean);
    }
    //A megjegyzés szövegét és a számlálót állapotba másolja
    function syncNote() {
        setNote(fields.megjegyzes.input.value);
    }
    //Egy gyors javaslat (chip) hozzáadása / eltávolítása a megjegyzésből
    function toggleChip(add) {
        const ta = fields.megjegyzes.input;
        let tokens = noteTokens(ta.value);
        if (tokens.indexOf(add) !== -1) {
            tokens = tokens.filter(function (t) {
                return t !== add;
            });
        } else {
            tokens.push(add);
        }
        ta.value = tokens.join(", ").slice(0, NOTE_MAX);
        syncNote();
    }
    const tokens = noteTokens(note);

    //A jelszó-szabályok buborékát a mező alatt úgy pozicionálja, hogy beférjen a gombok fölé
    function placePwPop() {
        const wrap = fields.jelszo && fields.jelszo.wrap;
        const pop = wrap && wrap.querySelector(".pw-pop");
        if (!pop || !actionsRef.current) {
            return;
        }
        const ctl = wrap.querySelector(".control").getBoundingClientRect();
        const limit = actionsRef.current.getBoundingClientRect().top - 8;
        const room = limit - (ctl.bottom + 9);
        setPwUp(pop.offsetHeight > room);
    }
    useEffect(() => {
        window.addEventListener("resize", placePwPop);
        return () => window.removeEventListener("resize", placePwPop);
    }, []);

    //A jelszó-szabályok teljesülése és az erősségi szint (0-4)
    const met = {};
    Object.keys(PW_RULES).forEach(function (k) {
        met[k] = PW_RULES[k](pwv);
    });
    let level = 0;
    if (pwv) {
        const count = Object.keys(met).filter(function (k) {
            return met[k];
        }).length;
        if (count <= 1) {
            level = 1;
        } else if (count < 4) {
            level = 2;
        } else {
            level = pwv.length >= 12 ? 4 : 3;
        }
        if (pwIssue(pwv)) {
            level = Math.min(level, 1);
        }
    }
    //A lépéseket tartalmazó doboz magasságát az aktuális lépés magasságához igazítja (animált magasságváltás)
    function syncStepsHeight() {
        const pane = paneRefs.current[stepRef.current - 1];
        if (pane && stepsRef.current) {
            stepsRef.current.style.height = pane.offsetHeight + "px";
        }
    }
    useLayoutEffect(() => {
        syncStepsHeight();
    }, [step]);
    useEffect(() => {
        let ro = null;
        if ("ResizeObserver" in window) {
            ro = new ResizeObserver(syncStepsHeight);
            paneRefs.current.forEach(function (p) {
                if (p) {
                    ro.observe(p);
                }
            });
        }
        window.addEventListener("resize", syncStepsHeight);
        return () => {
            if (ro) {
                ro.disconnect();
            }
            window.removeEventListener("resize", syncStepsHeight);
        };
    }, []);

    //Lépésváltás: elrejti a régi, megjeleníti az új lépést, frissíti a jelzőt, fókuszt ad az első mezőnek
    function goStep(n, opts) {
        opts = opts || {};
        stepRef.current = n;
        setStep(n);
        setHeadKey(function (k) {
            return k + 1;
        });
        if (opts.focus !== false) {
            later(function () {
                const first = paneRefs.current[n - 1].querySelector("input, textarea");
                if (first && canHover && !first.readOnly) {
                    first.focus({ preventScroll: true });
                }
            }, reduceMotion ? 0 : 450);
        }
    }

    //Egy lépés mezőinek ellenőrzése; az első hibásra fókusz + rázás. Igazat ad, ha minden rendben
    function validateStep(n) {
        if (n === 1) {
            if (!regTipusRef.current) {
                shakeTypes();
                toast("Válaszd ki, hogy mesterként vagy felhasználóként regisztrálsz.");
                return false;
            }
            return true;
        }
        let firstBad = null;
        STEP_FIELDS[n].forEach(function (id) {
            const f = fields[id];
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
            return false;
        }
        return true;
    }

    //Kattintás a lépésjelzőre: csak visszafelé, vagy már elvégzett lépésre lehet ugrani
    function onStepperClick(n) {
        if (n < step) {
            goStep(n);
        }
    }

    //A "Vissza" gomb: eggyel korábbi lépés
    function onBack() {
        if (stepRef.current > 1) {
            goStep(stepRef.current - 1);
        }
    }

    //Az űrlap beküldése / "Tovább" gomb: a lépést ellenőrzi, az utolsó lépésben indítja a regisztrációt
    function onSubmit(e) {
        e.preventDefault();
        if (loadingRef.current) {
            return;
        }
        if (!validateStep(stepRef.current)) {
            return;
        }
        if (stepRef.current < TOTAL) {
            goStep(stepRef.current + 1);
        } else {
            submitRegistration();
        }
    }

    //Típusválasztáskor kitörő színes pöttyök a kártyánál
    function burst(type, color, mid) {
        if (reduceMotion) {
            return;
        }
        const colors = [color, mid, "#FFD700", "#ffffff"];
        const made = [];
        for (let i = 0; i < 18; i++) {
            const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.4;
            const d = 50 + Math.random() * 50;
            made.push({
                id: Math.random().toString(36).slice(2),
                type: type,
                style: {
                    "--bx": (Math.cos(a) * d).toFixed(1) + "px",
                    "--by": (Math.sin(a) * d).toFixed(1) + "px",
                    "--c": colors[i % colors.length],
                    "--w": (5 + Math.random() * 6).toFixed(1) + "px"
                }
            });
        }
        setBursts(function (b) {
            return b.concat(made);
        });
        later(function () {
            setBursts(function (b) {
                return b.filter(function (x) {
                    return made.indexOf(x) === -1;
                });
            });
        }, 1100);
    }

    //Típus kiválasztása: állapot, effekt, és rövid várakozás után automatikusan a 2. lépésre ugrik
    function selectType(type, color, mid) {
        regTipusRef.current = type;
        setRegTipus(type);
        setShellType(type);
        burst(type, color, mid);
        clearTimeout(advanceTimer.current);
        advanceTimer.current = setTimeout(function () {
            if (stepRef.current === 1) {
                goStep(2);
            }
        }, reduceMotion ? 0 : 800);
    }

    //A regisztráció beküldése: 1 mp "töltés", foglaltság-ellenőrzés, a felhasználó mentése, sikeres képernyő + konfetti
    async function submitRegistration() {
        loadingRef.current = true;
        setLoading(true);
        const val = function (id) {
            return fields[id].read();
        };
        const szemely = {
            reg_tipus: regTipusRef.current,
            telj_nev: val("teljnev"),
            email: val("email"),
            szul_datum: val("szuldatum"),
            reg_datum: todayISO(),
            telszam: val("tel"),
            lakcim: val("lakcim"),
            megjegyzes: val("megjegyzes"),
            f_nev: val("felhasznalonev")
        };
        //A fiók létrehozása a szerveren (API); foglalt felhasználónév / e-mail esetén visszalépünk a hibás mezőhöz
        const t0 = Date.now();
        const res = await api("/api/auth/register", {
            tipus: szemely.reg_tipus, teljesNev: szemely.telj_nev, email: szemely.email, szulDatum: szemely.szul_datum,
            telszam: szemely.telszam, lakcim: szemely.lakcim, megjegyzes: szemely.megjegyzes,
            fNev: szemely.f_nev, jelszo: val("jelszo")
        });
        await wait(Math.max(0, 900 - (Date.now() - t0)));
        if (!res.ok) {
            loadingRef.current = false;
            setLoading(false);
            const h = res.data && res.data.hiba;
            const stepOf = function (id) {
                return +Object.keys(STEP_FIELDS).find(function (k) {
                    return STEP_FIELDS[k].indexOf(id) !== -1;
                }) || stepRef.current;
            };
            if (h === "foglalt_felhasznalonev") {
                markTaken(szemely.f_nev);
                goStep(stepOf("felhasznalonev"));
                fields.felhasznalonev.update(true);
                fields.felhasznalonev.shake();
            } else if (h === "foglalt_email") {
                goStep(stepOf("email"));
                fields.email.paint("invalid", res.data.uzenet);
                fields.email.shake();
            } else {
                toast((res.data && res.data.uzenet) || "A regisztráció nem sikerült. Próbáld újra később.", {});
            }
            return;
        }

        setLeaving(true);
        await wait(450);
        setFlowHidden(true);
        loadingRef.current = false;
        setLoading(false);

        const nameWords = szemely.telj_nev.replace(/^Dr\.\s+/, "").split(" ");
        const given = nameWords.slice(1).join(" ") || nameWords[0];
        lastRegistered.current = szemely;
        setSuccess({
            title: "Üdv a MASZEK-nél, " + given + "!",
            text: szemely.reg_tipus === "mester"
                ? "A(z) " + szemely.f_nev + " nevű mesterfiókod elkészült. Most már beléphetsz, és felépítheted a profilodat."
                : "A(z) " + szemely.f_nev + " nevű fiókod elkészült. Most már beléphetsz, és kereshetsz szakembert.",
            type: szemely.reg_tipus,
            date: new Date().toLocaleDateString("hu-HU", { year: "numeric", month: "long", day: "numeric" })
        });
        if (!reduceMotion) {
            spawnConfetti();
        }
    }

    //A sikeres regisztráció után lehulló konfetti elkészítése
    function spawnConfetti() {
        const colors = ["#D85A30", "#1D9E75", "#F0997B", "#5DCAA5", "#FFD700", "#F5C4B3"];
        const list = [];
        for (let i = 0; i < 34; i++) {
            list.push({
                "--x": (Math.random() * 100) + "%",
                "--c": colors[i % colors.length],
                "--dl": (Math.random() * 0.5) + "s",
                "--t": (2.2 + Math.random() * 1.4) + "s",
                "--dx": ((Math.random() - 0.5) * 240) + "px",
                "--r": ((Math.random() - 0.5) * 1440) + "deg"
            });
        }
        setConfetti(list);
    }

    //Az űrlap alaphelyzetbe állítása (minden mező, lépés, típus, jelszó-buborék)
    function resetRegistration() {
        formRef.current.reset();
        Object.keys(STEP_FIELDS).forEach(function (k) {
            STEP_FIELDS[k].forEach(function (id) {
                const f = fields[id];
                if (!f) {
                    return;
                }
                f.reset();
                if (f.resetEye) {
                    f.resetEye();
                }
            });
        });
        regTipusRef.current = "";
        setRegTipus("");
        setShellType("");
        setNote("");
        setPwv("");
        setPwOpen(false);
        setLeaving(false);
        setFlowHidden(false);
        setSuccess(null);
        goStep(1, { focus: false });
    }

    //A sikeres képernyő gombja: visszaváltás a belépésre, a most regisztrált felhasználónévvel és jelszóval kitöltve
    function onSuccessGo() {
        const uname = lastRegistered.current ? lastRegistered.current.f_nev : "";
        setMode("login");
        later(function () {
            resetRegistration();
            const u = fields.fnev_be;
            u.input.value = uname;
            u.dirty = true;
            u.update(false);
            const p = fields.jelszo_be.input;
            if (canHover) {
                later(function () {
                    p.focus({ preventScroll: true });
                }, 400);
            }
        }, reduceMotion ? 0 : 900);
    }

    //Az aktuális lépés fejléce és a megjelenítéshez szükséges, kiszámolt értékek
    const eyebrow = step === 1 || !regTipus
        ? "Csatlakozz a MASZEK-hez"
        : "Regisztráció " + (regTipus === "mester" ? "mesterként" : "felhasználóként");
    const bursts1 = bursts.filter(function (b) {
        return b.type === "felhasznalo";
    });
    const bursts2 = bursts.filter(function (b) {
        return b.type === "mester";
    });

    return (
        <div className={"form-view" + (active ? " is-active" : "")} id="view-register" data-view="register" inert={!active} aria-hidden={switched ? String(!active) : undefined}>
            <div className="view-top rise" style={{ "--i": "0" }}>
                <a className="back-link" href="index.html" onClick={goClick("index.html", "back")}>
                    <svg className="ico">
                        <use href="#i-arrow-left" />
                    </svg>
                    {" "}
                    Főoldal
                </a>
                <button type="button" className="switch-link" onClick={() => setMode("login")}>Van már fiókod? <b>Bejelentkezés</b></button>
            </div>

            <div className="view-body">
                <div className={"reg-flow" + (leaving ? " is-leaving" : "")} id="reg-flow" data-step={step} hidden={flowHidden}>
                    <header className="view-head rise" style={{ "--i": "1" }}>
                        <p className="eyebrow tick" id="reg-eyebrow" key={"e" + headKey}>{eyebrow}</p>
                        <h1>Regisztráció</h1>
                        <p className="lead tick" id="reg-lead" key={"l" + headKey}>{LEADS[step]}</p>
                    </header>

                    <ol className="stepper rise" style={{ "--i": "2", "--fill": (step - 1) / (TOTAL - 1) }} id="stepper" aria-label="Regisztráció lépései">
                        {STEPPER.map(([n, lbl]) => (
                            <li className={(n < step ? "is-done " : "") + (n === step ? "is-current" : "")} data-step={n} key={n}>
                                <button type="button" aria-label={n + ". lépés: " + lbl} aria-current={n === step ? "step" : "false"} onClick={() => onStepperClick(n)}>
                                    <span className="dot"><b>{n}</b><svg><use href="#i-check" /></svg></span>
                                    <span className="lbl">{lbl}</span>
                                </button>
                            </li>
                        ))}
                    </ol>

                    <form id="register-form" noValidate autoComplete="on" ref={formRef} onSubmit={onSubmit}>
                        <div className="steps" id="steps" ref={stepsRef}>

                            <fieldset className={"step" + (step === 1 ? " is-active" : "") + (1 < step ? " is-before" : "")} data-step="1" inert={step !== 1} ref={(el) => {
                                paneRefs.current[0] = el;
                            }}>
                                <legend className="sr-only">Regisztráció típusa</legend>
                                <div className={"types" + (typesShaking ? " shake" : "")} id="types" role="group" aria-label="Regisztráció típusa" ref={typesRef}>
                                    <TypeCard
                                        type="felhasznalo" color="#1D9E75" mid="#5DCAA5"
                                        style={{ "--tc": "#1D9E75", "--tc-rgb": "29,158,117", "--tc-soft": "#E1F5EE", "--tc-mid": "#5DCAA5", "--k": "0", "--fx": "-46px" }}
                                        selected={regTipus === "felhasznalo"} dim={!!regTipus && regTipus !== "felhasznalo"}
                                        bursts={bursts1} onPick={selectType}
                                        title="Felhasználó" sub="Mestert keresek"
                                        perks={["Mesterek keresése és összehasonlítása", "Árkalkulátor és ajánlatkérés", "Értékelések írása"]}
                                        art={(
                                            <>
                                                <svg className="tc-ring" viewBox="0 0 120 120" aria-hidden="true">
                                                    <circle cx="60" cy="60" r="56" />
                                                </svg>
                                                <svg className="tc-glyph" viewBox="0 0 96 96" aria-hidden="true">
                                                    <circle cx="42" cy="32" r="14" />
                                                    <path d="M14 80c0-15.5 12.5-26 28-26 6 0 11.5 1.7 16 4.8" />
                                                    <circle className="lens" cx="68" cy="62" r="13" />
                                                    <path d="m78 72 11 11" />
                                                </svg>
                                                <i className="tc-float" style={{ "--x": "10%", "--y": "14%", "--fd": "0s" }}>📍</i>
                                                <i className="tc-float" style={{ "--x": "80%", "--y": "10%", "--fd": "1.1s" }}>⭐</i>
                                                <i className="tc-float" style={{ "--x": "84%", "--y": "66%", "--fd": "2s" }}>💬</i>
                                            </>
                                        )}
                                    />
                                    <TypeCard
                                        type="mester" color="#D85A30" mid="#F0997B"
                                        style={{ "--tc": "#D85A30", "--tc-rgb": "216,90,48", "--tc-soft": "#FAECE7", "--tc-mid": "#F0997B", "--k": "1", "--fx": "46px" }}
                                        selected={regTipus === "mester"} dim={!!regTipus && regTipus !== "mester"}
                                        bursts={bursts2} onPick={selectType}
                                        title="Mester" sub="Munkát vállalok"
                                        perks={["Saját profil és referenciák", "Új megbízások a környékedről", "Értékelések gyűjtése"]}
                                        art={(
                                            <>
                                                <svg className="tc-ring" viewBox="0 0 120 120" aria-hidden="true">
                                                    <circle cx="60" cy="60" r="56" />
                                                </svg>
                                                <svg className="tc-glyph" viewBox="0 0 96 96" aria-hidden="true">
                                                    <path d="M20 58V52a28 28 0 0 1 56 0v6" />
                                                    <path d="M12 58h72v6a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5z" />
                                                    <path d="M42 26v16M54 26v16" />
                                                    <path d="M30 82h36" />
                                                </svg>
                                                <i className="tc-float" style={{ "--x": "10%", "--y": "60%", "--fd": "0.4s" }}>🔧</i>
                                                <i className="tc-float" style={{ "--x": "80%", "--y": "12%", "--fd": "1.4s" }}>⚡</i>
                                                <i className="tc-float" style={{ "--x": "12%", "--y": "12%", "--fd": "2.2s" }}>🛠️</i>
                                            </>
                                        )}
                                    />
                                </div>
                            </fieldset>

                            <fieldset className={"step" + (step === 2 ? " is-active" : "") + (2 < step ? " is-before" : "")} data-step="2" inert={step !== 2} ref={(el) => {
                                paneRefs.current[1] = el;
                            }}>
                                <legend className="sr-only">Személyes adatok</legend>
                                <div {...fTeljnev.wrapProps("")}>
                                    <label htmlFor="teljnev">Teljes név</label>
                                    <div className="control">
                                        <svg className="ico lead-ico">
                                            <use href="#i-user" />
                                        </svg>
                                        <input {...fTeljnev.inputProps} name="name" type="text" autoComplete="name" placeholder="Pl. Kovács Péter" />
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
                                    {fTeljnev.msg}
                                </div>
                                <div {...fSzul.wrapProps("")}>
                                    <label htmlFor="szuldatum">Születési dátum</label>
                                    <div className="control">
                                        <svg className="ico lead-ico">
                                            <use href="#i-calendar" />
                                        </svg>
                                        <input {...fSzul.inputProps} name="bday" type="date" autoComplete="bday" />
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
                                    {fSzul.msg}
                                </div>
                                <div {...fTel.wrapProps("")}>
                                    <label htmlFor="tel">Telefonszám</label>
                                    <div className="control">
                                        <svg className="ico lead-ico">
                                            <use href="#i-phone" />
                                        </svg>
                                        <input {...fTel.inputProps} name="tel" type="tel" inputMode="tel" autoComplete="tel" placeholder="+36 20 123 4567" />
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
                                    <p className="hint">Magyar szám: mobil (20, 30, 31, 50, 70) vagy vezetékes. A formátumot mi beállítjuk.</p>
                                    {fTel.msg}
                                </div>
                            </fieldset>

                            <fieldset className={"step" + (step === 3 ? " is-active" : "") + (3 < step ? " is-before" : "")} data-step="3" inert={step !== 3} ref={(el) => {
                                paneRefs.current[2] = el;
                            }}>
                                <legend className="sr-only">Elérhetőségek</legend>
                                <div {...fEmail.wrapProps("")}>
                                    <label htmlFor="email">E-mail cím</label>
                                    <div className="control">
                                        <svg className="ico lead-ico">
                                            <use href="#i-mail" />
                                        </svg>
                                        <input {...fEmail.inputProps} name="email" type="email" inputMode="email" autoComplete="email" placeholder="nev@email.hu" autoCapitalize="none" spellCheck="false" />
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
                                    {fEmail.msg}
                                </div>
                                <div {...fLakcim.wrapProps("")}>
                                    <label htmlFor="lakcim">Lakcím</label>
                                    <div className="control">
                                        <svg className="ico lead-ico">
                                            <use href="#i-pin" />
                                        </svg>
                                        <input {...fLakcim.inputProps} name="street-address" type="text" autoComplete="street-address" placeholder="9700 Szombathely, Király utca 10." />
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
                                    {fLakcim.msg}
                                </div>
                                <div {...fNote.wrapProps("field-wide")}>
                                    <label htmlFor="megjegyzes">Egyéb megjegyzés <span className="opt">nem kötelező</span><span className="count" id="note-count">{note.length + "/" + NOTE_MAX}</span></label>
                                    <div className="control is-area">
                                        <svg className="ico lead-ico">
                                            <use href="#i-note" />
                                        </svg>
                                        <textarea {...fNote.inputProps} name="megjegyzes" maxLength="200" rows="2" placeholder="Pl. mozgássérült vagyok, akadálymentes hozzáférés kell…" />
                                    </div>
                                    <div className="chips" id="note-chips">
                                        {[["Mozgássérült", "♿ Mozgássérült"], ["Hallássérült", "🦻 Hallássérült"], ["Látássérült", "🦯 Látássérült"]].map(([add, label]) => (
                                            <button type="button" className={"chip-add" + (tokens.indexOf(add) !== -1 ? " is-on" : "")} data-add={add} key={add} onClick={() => toggleChip(add)}>{label}</button>
                                        ))}
                                    </div>
                                    {fNote.msg}
                                </div>
                            </fieldset>

                            <fieldset className={"step" + (step === 4 ? " is-active" : "") + (4 < step ? " is-before" : "")} data-step="4" inert={step !== 4} ref={(el) => {
                                paneRefs.current[3] = el;
                            }}>
                                <legend className="sr-only">Fiók adatai</legend>
                                <div {...fFnev.wrapProps("")}>
                                    <label htmlFor="felhasznalonev">Felhasználónév</label>
                                    <div className="control">
                                        <svg className="ico lead-ico">
                                            <use href="#i-user" />
                                        </svg>
                                        <input {...fFnev.inputProps} name="new-username" type="text" autoComplete="username" placeholder="Pl. kovacs.peter" autoCapitalize="none" spellCheck="false" />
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
                                    <p className="hint">3–20 karakter: betű, szám, pont, kötőjel vagy alsóvonás. Ezzel fogsz belépni.</p>
                                    {fFnev.msg}
                                </div>
                                <div {...fJelszo.wrapProps("", undefined, [pwOpen ? "pw-open" : "", pwUp ? "pw-up" : ""])}>
                                    <label htmlFor="jelszo">Jelszó</label>
                                    <div className="control-wrap">
                                        <div className="control">
                                            <svg className="ico lead-ico">
                                                <use href="#i-lock" />
                                            </svg>
                                            <input
                                                {...fJelszo.inputProps}
                                                name="new-password"
                                                type={eyePw.shown ? "text" : "password"}
                                                autoComplete="new-password"
                                                placeholder="Válassz erős jelszót"
                                                onFocus={() => {
                                                    clearTimeout(pwCloseTimer.current);
                                                    placePwPop();
                                                    setPwOpen(true);
                                                    setPwv(fJelszo.input.value);
                                                }}
                                                onBlur={() => {
                                                    fJelszo.onBlur();
                                                    pwCloseTimer.current = setTimeout(function () {
                                                        setPwOpen(false);
                                                    }, 160);
                                                }}
                                            />
                                            <Eye id="jelszo" eye={eyePw} />
                                        </div>
                                        <div className="pw-pop" id="pw-panel">
                                            <div className="meter" id="meter" data-level={level}>
                                                <div className="meter-bars"><i /><i /><i /><i /></div>
                                                <span className="meter-label" id="meter-label">{LEVEL_LABELS[level]}</span>
                                            </div>
                                            <ul className="rules" id="rules">
                                                {RULES.map(([k, label]) => (
                                                    <li data-rule={k} className={met[k] ? "is-met" : undefined} key={k}><span className="rule-dot"><svg><use href="#i-check" /></svg></span>{label}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                    {fJelszo.msg}
                                </div>
                                <div {...fConfirm.wrapProps()}>
                                    <label htmlFor="jelszomegegyszer">Jelszó megerősítése</label>
                                    <div className="control">
                                        <svg className="ico lead-ico">
                                            <use href="#i-lock" />
                                        </svg>
                                        <input {...fConfirm.inputProps} name="confirm-password" type={eyeConfirm.shown ? "text" : "password"} autoComplete="new-password" placeholder="Írd be még egyszer" />
                                        <Eye id="jelszomegegyszer" eye={eyeConfirm} />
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
                                    {fConfirm.msg}
                                </div>
                            </fieldset>
                        </div>

                        <div className="actions" id="actions" hidden={step === 1} ref={actionsRef}>
                            <button type="button" className="btn btn-ghost" id="btn-back" hidden={step === 1} onClick={onBack}>
                                <svg className="ico">
                                    <use href="#i-arrow-left" />
                                </svg>
                                {" "}
                                Vissza
                            </button>
                            <button type="submit" className={"btn btn-primary" + (loading ? " is-loading" : "")} id="btn-next">
                                <span className="btn-label">
                                    <span id="btn-next-text">{step === TOTAL ? "Regisztráció" : "Tovább"}</span>{" "}
                                    <svg className="ico"><use href="#i-arrow-right" /></svg>
                                </span>
                                <span className="btn-spinner" aria-hidden="true" />
                            </button>
                        </div>
                    </form>
                </div>

                <div className="success" id="success" hidden={!success}>
                    <div className="confetti" id="confetti" aria-hidden="true">
                        {confetti.map((s, i) => <i key={i} style={s} />)}
                    </div>
                    <svg className="success-mark" viewBox="0 0 52 52" aria-hidden="true">
                        <circle className="sm-circle" cx="26" cy="26" r="24" />
                        <path className="sm-check" d="M14 27l8 8 16-17" />
                    </svg>
                    <h2 id="success-title">{success ? success.title : "Sikeres regisztráció!"}</h2>
                    <p id="success-text">{success ? success.text : "A fiókod elkészült."}</p>
                    <div className="sum" id="success-sum" style={success ? { "--tc-rgb": TYPE_RGB[success.type] } : undefined}>
                        {success && (
                            <>
                                <span className="is-type" style={{ "--tc-rgb": TYPE_RGB[success.type] }}>{(success.type === "mester" ? "🔧 " : "🔍 ") + TYPE_LABEL[success.type]}</span>
                                <span>{"📅 " + success.date}</span>
                            </>
                        )}
                    </div>
                    <button type="button" className="btn btn-teal" id="success-go" onClick={onSuccessGo}>
                        Tovább a bejelentkezéshez
                        {" "}
                        <svg className="ico">
                            <use href="#i-arrow-right" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
}