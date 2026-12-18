//A főoldal nyitó szakasza: cím, kereső, "VÁGJUNK BELE" gomb és a platform bemutató kártyái
import React from "react";
import HeroSearch from "./HeroSearch.jsx";

//Be van-e jelentkezve a felhasználó?
function isAuth() {
    return false;
}

export default function Hero({ openGate }) {
    //"VÁGJUNK BELE": bejelentkezve a szolgáltatásokhoz görget, egyébként a belépést kérő ablakot nyitja
    function start() {
        if (isAuth()) {
            const t = document.getElementById("szolgaltatasok");
            if (t) {
                t.scrollIntoView({ behavior: "smooth" });
            }
        } else {
            openGate("start");
        }
    }

    return (
        <section className="hero" id="hero">
            <div className="wrap">
                <h1>
                    SZAKEMBER KERESŐ
                    {" "}
                    <span>PLATFORM</span>
                </h1>
                <p className="hero-sub">
                    <b>Megbízható szakembert keresel? Találd meg egyszerűen, gyorsan és biztonságosan!</b>
                    {" "}
                    Böngéssz a különböző területek szakemberei között, hasonlítsd össze a lehetőségeket, és találd meg azt, aki a legjobban illik az igényeidhez.
                </p>
                <HeroSearch openGate={openGate} />
                <div className="hero-cta">
                    <button className="btn btn-teal" type="button" id="startBtn" onClick={start}>VÁGJUNK BELE</button>
                </div>
                <div className="platform-preview-grid">
                    <div className="preview-card">
                        <span className="badge">1. lépés: Keresés & kapcsolat</span>
                        <strong style={{ display: "block", marginTop: "4px" }}>Megkeresem a jó szakembert</strong>
                        <div className="chat-bubble">
                            "Szia! Villanyszerelőt keresek 3 új konnektor kiépítéséhez. Mikor tudnál jönni?"
                        </div>
                    </div>
                    <div className="preview-card">
                        <span className="badge" style={{ backgroundColor: "var(--terrakotta-base)" }}>2. lépés: Egyeztetés</span>
                        <strong style={{ display: "block", marginTop: "4px" }}>Rögzítjük az időpontot és az árat</strong>
                        <div style={{ background: "rgba(0,0,0,0.2)", border: "1px dashed var(--terrakotta-light)", borderRadius: "10px", padding: "10px", marginTop: "10px", fontSize: "13px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                                <span style={{ color: "var(--terrakotta-soft)" }}>Időpont:</span>
                                <strong>Csütörtök, 14:00</strong>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                                <span style={{ color: "var(--terrakotta-soft)" }}>Várható munkadíj:</span>
                                <strong style={{ color: "var(--teal-light)" }}>25 000 Ft</strong>
                            </div>
                        </div>
                    </div>
                    <div className="preview-card">
                        <span className="badge" style={{ backgroundColor: "var(--terrakotta-mid)" }}>3. lépés: Értékelés</span>
                        <strong style={{ display: "block", marginTop: "4px" }}>Elkészült a munka, értékelem</strong>
                        <p style={{ fontSize: "13px", color: "var(--terrakotta-soft)", marginTop: "8px" }}>
                            "Gyorsan kiérkezett, tiszta munkát végzett és pontosan annyit kért, amennyiben megegyeztünk!"
                        </p>
                        <div style={{ marginTop: "8px", color: "#FFD700", fontSize: "14px", fontWeight: "bold" }}>
                            ★★★★★
                            {" "}
                            <span style={{ color: "#FFF", fontSize: "12px", marginLeft: "6px" }}>5.0 / 5.0</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}