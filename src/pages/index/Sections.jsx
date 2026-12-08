//A főoldal tartalmi szakaszai:
// - Features: "Funkciók" rács
// - Process: "Miért minket válassz" + "Hogyan működik" (megrendelő / mester váltóval)
// - About: "Rólunk" számlálókkal és a bővebb ablak gombjával
// - Footer: kapcsolat / feliratkozás
import React from "react";
import { useState } from "react";
import { Reveal, Stagger, Counter } from "../../shared/reveal.jsx";

//Funkciók szakasz: a kártyák egymás után jelennek meg görgetéskor (Stagger)
export function Features() {
    return (
        <section className="features-section" id="funkciok">
            <div className="wrap">
                <Reveal className="section-title-wrap">
                    <h2>A PLATFORM ELŐNYEI</h2>
                    <p>Minden funkciót úgy terveztünk, hogy a folyamat gyors és biztonságos legyen.</p>
                </Reveal>
                <Stagger className="features-grid">
                    <div className="feature-box">
                        <div className="feature-icon">🗓️</div>
                        <h4>Egyszerű egyeztetés</h4>
                        <p>
                            Rögzítsétek a megbeszélt időpontot, a munka részleteit és a várható költségeket egyetlen átlátható felületen.
                        </p>
                    </div>
                    <div className="feature-box">
                        <div className="feature-icon">📑</div>
                        <h4>Átlátható árazás</h4>
                        <p>Előre rögzített árajánlatok, elkerülve a munka közbeni kellemetlen meglepetéseket.</p>
                    </div>
                    <div className="feature-box">
                        <div className="feature-icon">🛡️</div>
                        <h4>Valós értékelések</h4>
                        <p>
                            Kizárólag olyan megrendelők értékelhetnek, akiknél a szakember valóban elvégezte a munkát.
                        </p>
                    </div>
                    <div className="feature-box">
                        <div className="feature-icon">🔍</div>
                        <h4>Szűrt profilok</h4>
                        <p>A szakemberek azonosítóit és vállalkozói adatait előzetesen átvizsgáljuk.</p>
                    </div>
                </Stagger>
            </div>
        </section>
    );
}

//Folyamat szakasz
export function Process() {
    //Melyik nézet aktív: "user" (Megrendelőként) vagy "master" (Mesterként)
    const [role, setRole] = useState("user");

    return (
        <section className="split-section" id="folyamat">
            <div className="wrap split-grid">
                <div className="why-us-content">
                    <Reveal variant="zoom" className="why-us-visual">
                        <div className="stacked-card">
                            🔧
                            <span>Profizmus</span>
                        </div>
                        <div className="stacked-card">
                            🏆
                            <span>Minőség</span>
                        </div>
                        <div className="stacked-card">
                            🛡️
                            <span>Biztonság</span>
                        </div>
                    </Reveal>
                    <Reveal as="h2" variant="left">MIÉRT MINKET VÁLASSZ?</Reveal>
                    <Reveal as="p" variant="left">A MASZEK garanciát jelent a gyors és megbízható ügyintézésre mindkét fél számára.</Reveal>
                    <Stagger as="ul" variant="left" className="checklist">
                        <li>
                            <span className="check-icon">✓</span>
                            {" "}
                            Ellenőrzött mesterek és vállalkozások
                        </li>
                        <li>
                            <span className="check-icon">✓</span>
                            {" "}
                            Átlátható felület és részletes profilok
                        </li>
                        <li>
                            <span className="check-icon">✓</span>
                            {" "}
                            Széles választék a környéked szakembereiből
                        </li>
                    </Stagger>
                </div>
                <div className="process-content">
                    <Reveal as="h2" variant="right">HOGYAN MŰKÖDIK A MASZEK?</Reveal>
                    <Reveal variant="right" className="role-toggle-wrap">
                        <button className={"role-btn" + (role === "user" ? " active" : "")} onClick={() => setRole("user")}>Megrendelőként</button>
                        <button className={"role-btn" + (role === "master" ? " active" : "")} onClick={() => setRole("master")}>Mesterként</button>
                    </Reveal>
                    <Stagger variant="right" className={"process-steps role-view" + (role === "user" ? " active" : "")} id="view-user">
                        <div className="process-step">
                            <div className="step-number">1</div>
                            <div className="step-text">
                                <h3>KERESS</h3>
                                <p>Válaszd ki a szakmát, add meg a várost és találd meg a számodra szimpatikus mestert.</p>
                            </div>
                        </div>
                        <div className="process-step">
                            <div className="step-number">2</div>
                            <div className="step-text">
                                <h3>EGYEZTESS</h3>
                                <p>
                                    Beszéld át a munka részleteit, rögzítsétek a foglalást, állapodjatok meg az árban és kezdődhet is a munka.
                                </p>
                            </div>
                        </div>
                        <div className="process-step">
                            <div className="step-number">3</div>
                            <div className="step-text">
                                <h3>ÉRTÉKELJ</h3>
                                <p>A munka elvégzését követően értékeld a szakembert és segítsd a közösséget.</p>
                            </div>
                        </div>
                    </Stagger>
                    <Stagger variant="right" className={"process-steps role-view" + (role === "master" ? " active" : "")} id="view-master">
                        <div className="process-step">
                            <div className="step-number">1</div>
                            <div className="step-text">
                                <h3>REGISZTRÁLJ</h3>
                                <p>Hozd létre a szakmai profilodat, add meg a szakterületedet és a vállalási körzetedet.</p>
                            </div>
                        </div>
                        <div className="process-step">
                            <div className="step-number">2</div>
                            <div className="step-text">
                                <h3>FOGADD A MEGBÍZÁSOKAT</h3>
                                <p>
                                    Vedd fel a kapcsolatot a megrendelőkkel, egyeztesd a feladat helyszínét és végezd el a munkát.
                                </p>
                            </div>
                        </div>
                        <div className="process-step">
                            <div className="step-number">3</div>
                            <div className="step-text">
                                <h3>ÉPÍTS KARRIERT</h3>
                                <p>
                                    Gyűjtsd a jó értékeléseket minden sikeres munka után, és szerezz folyamatosan új ügyfeleket.
                                </p>
                            </div>
                        </div>
                    </Stagger>
                </div>
            </div>
        </section>
    );
}

//Rólunk szakasz; openAbout megnyitja a bővebb ablakot
export function About({ openAbout }) {
    return (
        <section className="about-section" id="rolunk">
            <div className="wrap about-content">
                <Reveal as="h2">RÓLUNK</Reveal>
                <Reveal as="p">A MASZEK küldetése, hogy modern, átlátható és megbízható platformot biztosítson a hazai szakemberek és lakossági megrendelők számára. Elkötelezettek vagyunk a minőségi munkavégzés és a tiszta kommunikáció mellett.</Reveal>
                <Stagger variant="zoom" className="stats-row">
                    <div className="stat-item"><Counter text="120+" index={0} /><span>AKTÍV MESTER</span></div>
                    <div className="stat-item"><Counter text="4.9 ★" index={1} /><span>ÁTLAGOS ÉRTÉKELÉS</span></div>
                    <div className="stat-item"><Counter text="500+" index={2} /><span>ELVÉGZETT MUNKA</span></div>
                </Stagger>
                <Reveal as="button" className="btn btn-primary" type="button" onClick={openAbout} aria-haspopup="dialog" aria-controls="modal-about">TUDJ MEG TÖBBET</Reveal>
            </div>
        </section>
    );
}

//Lábléc: feliratkozás e-mail címmel
export function Footer() {
    return (
        <footer id="kapcsolat">
            <div className="wrap">
                <Reveal as="h2">LÉPJ KAPCSOLATBA</Reveal>
                <Reveal as="p">Iratkozz fel értesítéseinkre vagy regisztrálj még ma a platformunkra!</Reveal>
                <Reveal as="form" className="footer-form">
                    <input type="email" placeholder="E-mail címed" required />
                    <button type="submit" className="btn btn-primary">KÜLDÉS</button>
                </Reveal>
                <Reveal className="footer-bottom">
                    © 2026 MASZEK. Minden jog fenntartva.
                </Reveal>
            </div>
        </footer>
    );
}
