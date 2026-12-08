//A felső menüsor: márka, szakaszok közötti navigáció, Bejelentkezés / Regisztráció gombok
//A menü aktív eleme automatikusan követi, melyik szakasz látszik a képernyő közepén
import React from "react";
import { useEffect, useState } from "react";
import { goClick } from "../../shared/transition.js";

//A menüből elérhető szakaszok azonosítói
const SECTIONS = ["szolgaltatasok", "funkciok", "folyamat", "kalkulator", "rolunk"];

//Egy menüpont ikonnal és felirattal; "active" osztályt kap, ha a hozzá tartozó szakasz látszik
function NavLink({ id, label, active, children }) {
    return (
        <a href={"#" + id} aria-label={label} className={active ? "active" : undefined}>
            {children}
            <span className="nav-label">{label}</span>
        </a>
    );
}

//activeId: az éppen látható szakasz azonosítója
export default function Topbar() {
    const [activeId, setActiveId] = useState("");

    //IntersectionObserver: figyeli a szakaszokat; amelyik a képernyő közepére ér, az lesz az aktív
    useEffect(() => {
        if (!("IntersectionObserver" in window)) {
            return undefined;
        }
        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) {
                    return;
                }
                setActiveId(entry.target.id);
            });
        }, { rootMargin: "-45% 0px -50% 0px" });
        SECTIONS.concat("hero").forEach(function (id) {
            const s = document.getElementById(id);
            if (s) {
                observer.observe(s);
            }
        });
        return () => observer.disconnect();
    }, []);

    return (
        <header className="topbar">
            <div className="wrap">
                <div className="brand">
                    <a href="#" className="brand-mark" aria-label="MASZEK Főoldal">
                        <img className="logo-full" src="assets/image/maszek_fullLogo.png" alt="MASZEK Főoldal" />
                        <img className="logo-mark" src="assets/image/maszek_logo.svg" alt="" />
                    </a>
                </div>
                <nav className="nav-links" aria-label="Fő navigáció">
                    <NavLink id="szolgaltatasok" label="Szolgáltatások" active={activeId === "szolgaltatasok"}>
                        <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="3" y="3" width="7" height="7" rx="1.5" />
                            <rect x="14" y="3" width="7" height="7" rx="1.5" />
                            <rect x="3" y="14" width="7" height="7" rx="1.5" />
                            <rect x="14" y="14" width="7" height="7" rx="1.5" />
                        </svg>
                    </NavLink>
                    <NavLink id="funkciok" label="Funkciók" active={activeId === "funkciok"}>
                        <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6L3.3 9.3l6.1-.7z" />
                        </svg>
                    </NavLink>
                    <NavLink id="folyamat" label="Folyamat" active={activeId === "folyamat"}>
                        <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
                        </svg>
                    </NavLink>
                    <NavLink id="kalkulator" label="Árkalkulátor" active={activeId === "kalkulator"}>
                        <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="5" y="3" width="14" height="18" rx="2" />
                            <path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" />
                        </svg>
                    </NavLink>
                    <NavLink id="rolunk" label="Rólunk" active={activeId === "rolunk"}>
                        <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 11v5M12 8h.01" />
                        </svg>
                    </NavLink>
                </nav>
                <div className="auth-btns">
                    <button className="btn btn-outline" onClick={goClick("registration.html#belepes")} aria-label="Bejelentkezés">
                        <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="12" cy="8" r="4" />
                            <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
                        </svg>
                        <span className="btn-label">Bejelentkezés</span>
                    </button>
                    <button className="btn btn-primary" onClick={goClick("registration.html#regisztracio")} aria-label="Regisztráció">
                        <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="9" cy="8" r="4" />
                            <path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6" />
                        </svg>
                        <span className="btn-label">Regisztráció</span>
                    </button>
                </div>
            </div>
        </header>
    );
}
