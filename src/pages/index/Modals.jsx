//A főoldal két párbeszédablaka:
// - AboutModal: "Rólunk" bővebb leírás
// - GateModal:  a belépést kérő ablak (keresés / kiválasztás / "Vágjunk bele" után)
import React from "react";
import Modal from "../../shared/Modal.jsx";
import { goClick } from "../../shared/transition.js";
import { initials, stars } from "./data/pros.js";

//A "Rólunk" ablak (tartalma statikus)
export function AboutModal({ open, onClosed }) {
    return (
        <Modal id="modal-about" open={open} onClosed={onClosed} labelledBy="modal-about-title">
            <div className="modal-dialog">
                <button className="modal-close" type="button" data-close="" aria-label="Bezárás">✕</button>
                <span className="modal-eyebrow" data-m="" style={{ "--m": "0" }}>Magyar Szakember Kereső</span>
                <h2 id="modal-about-title" data-m="" style={{ "--m": "1" }}>MI IS AZ A MASZEK?</h2>
                <p className="modal-lead" data-m="" style={{ "--m": "2" }}>
                    Egy helyre hozzuk a magyar szakembereket, mestereket, magántanárokat és induló kisvállalkozásokat. Néhány kattintással megtalálhatod a számodra megfelelőt – akár térképen is –, a munkakérelem, az ajánlatadás és a foglalás pedig könnyen és problémamentesen zajlik.
                </p>
                <h3 className="modal-section-title" data-m="" style={{ "--m": "3" }}>Miben vagyunk mások?</h3>
                <div className="modal-grid">
                    <div className="modal-item" data-m="" style={{ "--m": "4" }}>
                        <div className="modal-icon">🗺️</div>
                        <div>
                            <h4>Térképes keresés</h4>
                            <p>
                                Földrajzi helyzet alapján találd meg a megyédben vagy a környékeden dolgozó specialistákat.
                            </p>
                        </div>
                    </div>
                    <div className="modal-item" data-m="" style={{ "--m": "5" }}>
                        <div className="modal-icon">💬</div>
                        <div>
                            <h4>Szöveges értékelések</h4>
                            <p>Nem csak csillagok: a korábbi megrendelők részletes véleményét is elolvashatod.</p>
                        </div>
                    </div>
                    <div className="modal-item" data-m="" style={{ "--m": "6" }}>
                        <div className="modal-icon">🧰</div>
                        <div>
                            <h4>Sokféle szakma</h4>
                            <p>
                                Burkolók, villanyszerelők és kőművesek mellett magántanárok, kisebb vállalkozások is helyet kapnak.
                            </p>
                        </div>
                    </div>
                    <div className="modal-item" data-m="" style={{ "--m": "7" }}>
                        <div className="modal-icon">👛</div>
                        <div>
                            <h4>Virtuális tárca</h4>
                            <p>Nem a helyszínen kell a fizetéssel bajlódni, az könnyedén a weboldalon is megtörténhet.</p>
                        </div>
                    </div>
                    <div className="modal-item" data-m="" style={{ "--m": "8" }}>
                        <div className="modal-icon">📅</div>
                        <div>
                            <h4>Naptár a mestereknek</h4>
                            <p>Az elvállalt munkák egy átlátható felületen, naptárban rendszerezhetők.</p>
                        </div>
                    </div>
                    <div className="modal-item" data-m="" style={{ "--m": "9" }}>
                        <div className="modal-icon">🛡️</div>
                        <div>
                            <h4>Admin felügyelet</h4>
                            <p>Egy admin felület köti össze a két oldalt, és az egész platform biztonságát kezeli.</p>
                        </div>
                    </div>
                </div>
                <div className="modal-note" data-m="" style={{ "--m": "10" }}>
                    <strong>Átlátható díjazás.</strong>
                    {" "}
                    A mesterek kevés díj fejében hirdethetik magukat: az elvégzett munka végösszegéből egy kisebb rész az oldal fenntartására megy, a hirdetés pedig a megjelenéstől számított hatodik hónaptól díjköteles.
                </div>
                <div className="modal-actions" data-m="" style={{ "--m": "13" }}>
                    <button className="btn btn-primary" type="button" data-close="" data-goto="#kapcsolat">Lépj kapcsolatba</button>
                    <button className="btn btn-ghost" type="button" data-close="">Bezárás</button>
                </div>
            </div>
        </Modal>
    );
}

//A belépést kérő ablak szövegei az alapján, hogy mi váltotta ki (start / search / pick), és a hozzá tartozó "chip" (keresett szó vagy kiválasztott szakember)
function gateContent(reason, data) {
    let eyebrow = "Vágjunk bele!";
    let title = "Lépj be a folytatáshoz";
    let text = "Jelentkezz be vagy regisztrálj, és máris megtalálhatod a számodra megfelelő szakembert.";
    let chip = null;
    if (reason === "search") {
        eyebrow = "Keresés";
        title = "A kereséshez be kell lépned";
        text = "A keresés a regisztrált tagjaink számára érhető el. Lépj be, vagy hozz létre egy ingyenes fiókot.";
        if (data && data.q) {
            chip = (
                <>
                    <span className="gc-ico">🔍</span>
                    <span className="gc-main"><b>{data.q}</b><small>{data.count ? data.count + " szakember vár erre" : "a keresésed"}</small></span>
                </>
            );
        }
    } else if (reason === "pick") {
        eyebrow = "Szakember kiválasztása";
        title = "Jelentkezz be a kiválasztáshoz";
        text = "Lépj be, és felveheted a kapcsolatot a szakemberrel, megbeszélhetitek az időpontot és az árat.";
        if (data && data.pro) {
            const p = data.pro;
            chip = (
                <>
                    <span className="pro-avatar">{initials(p.n)}</span>
                    <span className="gc-main"><b>{p.n}</b><small>{p.t} · {p.c} · {stars(p.r)}</small></span>
                </>
            );
        }
    }
    return { eyebrow, title, text, chip };
}

//A belépést kérő ablak; a gombok a belépő/regisztrációs oldalra visznek átmenettel
export function GateModal({ open, reason, data, onClosed }) {
    const g = gateContent(reason, data);
    return (
        <Modal id="modal-gate" open={open} onClosed={onClosed} labelledBy="gate-title">
            <div className="modal-dialog gate-dialog ofhidden">
                <button className="modal-close" type="button" data-close="" aria-label="Bezárás">✕</button>

                <div className="gate-art" data-m="" style={{ "--m": "0" }} aria-hidden="true">
                    <svg className="gate-ring" viewBox="0 0 120 120">
                        <circle cx="60" cy="60" r="56" />
                    </svg>
                    <svg className="gate-lock" viewBox="0 0 48 48">
                        <path className="gate-shackle" d="M16 21v-6a8 8 0 0 1 16 0v6" />
                        <rect x="10" y="21" width="28" height="21" rx="5" />
                        <circle cx="24" cy="30" r="2.6" />
                        <path d="M24 32.5v4.5" />
                    </svg>
                    <i className="gate-float" style={{ "--x": "4%", "--y": "20%", "--fd": "0s" }}>🔧</i>
                    <i className="gate-float" style={{ "--x": "84%", "--y": "14%", "--fd": "1.2s" }}>⚡</i>
                    <i className="gate-float" style={{ "--x": "90%", "--y": "64%", "--fd": "0.6s" }}>🎨</i>
                    <i className="gate-float" style={{ "--x": "2%", "--y": "68%", "--fd": "1.8s" }}>💧</i>
                </div>

                <span className="modal-eyebrow" id="gate-eyebrow" data-m="" style={{ "--m": "1" }}>{g.eyebrow}</span>
                <h2 id="gate-title" data-m="" style={{ "--m": "2" }}>{g.title}</h2>
                <p className="gate-text" id="gate-text" data-m="" style={{ "--m": "3" }}>{g.text}</p>
                <div className="gate-chip" id="gate-chip" data-m="" style={{ "--m": "4" }} hidden={!g.chip}>{g.chip}</div>
                <div className="gate-actions" data-m="" style={{ "--m": "5" }}>
                    <button className="btn btn-primary" type="button" onClick={goClick("registration.html#belepes")}>Bejelentkezés</button>
                    <button className="btn btn-teal" type="button" onClick={goClick("registration.html#regisztracio")}>Regisztráció</button>
                </div>
                <p className="gate-note" data-m="" style={{ "--m": "6" }}>A regisztráció ingyenes és csak egy percet vesz igénybe.</p>
            </div>
        </Modal>
    );
}
