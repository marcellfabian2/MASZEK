//A bal oldali díszpanel: logó, szlogen, "Főoldal" visszalépés és a belépés / regisztráció váltó
//A logó betöltési hibáját kezeli (szöveges MASZEK feliratra cserél)
import React from "react";
import { useEffect, useRef, useState } from "react";

//setMode: nézetváltó a gomboknak
export default function Panel({ setMode }) {
    const logoRef = useRef(null);
    const [logoFailed, setLogoFailed] = useState(false);

    //Ha a logókép nem töltődik be, szöveges jelölésre cseréljük
    useEffect(() => {
        const logo = logoRef.current;
        if (logo && logo.complete && logo.naturalWidth === 0) {
            setLogoFailed(true);
        }
    }, []);

    return (
        <aside className="panel" aria-label="MASZEK">
            <div className="panel-glow" aria-hidden="true" />
            <div className="panel-icons" aria-hidden="true">
                <span style={{ "--x": "12%", "--y": "14%", "--d": "0s" }}>⚡</span>
                <span style={{ "--x": "78%", "--y": "10%", "--d": "1.2s" }}>💧</span>
                <span style={{ "--x": "8%", "--y": "72%", "--d": "2.1s" }}>🎨</span>
                <span style={{ "--x": "84%", "--y": "66%", "--d": "0.7s" }}>🔧</span>
                <span style={{ "--x": "86%", "--y": "36%", "--d": "1.8s" }}>🏠</span>
            </div>

            <div className="panel-inner">
                {logoFailed
                    ? <span className="wordmark">MASZEK</span>
                    : <img className="panel-logo" src="assets/image/maszek_fullLogo.png" alt="MASZEK" ref={logoRef} onError={() => setLogoFailed(true)} />}

                <div className="panel-copies">
                    <div className="panel-copy for-login">
                        <span className="chip rise-p" style={{ "--p": "0" }}>Magyar Szakember Kereső</span>
                        <h2 className="rise-p" style={{ "--p": "1" }}>Új vagy?</h2>
                        <p className="rise-p" style={{ "--p": "2" }}>
                            Hozz létre egy fiókot, és találd meg a megbízható szakembert egyszerűen, gyorsan és biztonságosan.
                        </p>
                        <button type="button" className="btn btn-outline rise-p" style={{ "--p": "3" }} onClick={() => setMode("register")}>Regisztráció <svg className="ico"><use href="#i-arrow-right" /></svg></button>
                    </div>
                    <div className="panel-copy for-register">
                        <span className="chip rise-p" style={{ "--p": "0" }}>Magyar Szakember Kereső</span>
                        <h2 className="rise-p" style={{ "--p": "1" }}>Van már fiókod?</h2>
                        <p className="rise-p" style={{ "--p": "2" }}>
                            Jelentkezz be, és folytasd ott, ahol legutóbb abbahagytad: a mestereid és a munkáid várnak.
                        </p>
                        <button type="button" className="btn btn-outline rise-p" style={{ "--p": "3" }} onClick={() => setMode("login")}><svg className="ico"><use href="#i-arrow-left" /></svg> Bejelentkezés</button>
                    </div>
                </div>

                <ul className="trust" aria-label="MASZEK számokban">
                    <li>
                        <b>120+</b>
                        <span>aktív mester</span>
                    </li>
                    <li>
                        <b>4.9 ★</b>
                        <span>átlagos értékelés</span>
                    </li>
                    <li>
                        <b>500+</b>
                        <span>elvégzett munka</span>
                    </li>
                </ul>
            </div>
        </aside>
    );
}
