//Az oldalátmenet takarója (.pt) és az érkezési animáció indítása
//Mindkét oldalon (főoldal, regisztráció) be van építve. Ha az előző oldal átmenettel küldött ide, a useEffect elindítja az érkezési animációt.
import React from "react";
import { useEffect } from "react";
import { arrive, finish, resetLeaving } from "./transition.js";

export default function PageTransition() {
    useEffect(() => {
        if (document.documentElement.classList.contains("pt-arrive")) {
            arrive();
        }

        function onPageShow(e) {
            if (!e.persisted) {
                return;
            }
            resetLeaving();
            finish();
        }
        window.addEventListener("pageshow", onPageShow);
        return () => window.removeEventListener("pageshow", onPageShow);
    }, []);

    return (
        <div className="pt" id="pt" aria-hidden="true">
            <div className="pt-inner">
                <img className="pt-logo" src="assets/image/maszek_fullLogo.png" alt="" />
                <span className="pt-bar" />
            </div>
        </div>
    );
}