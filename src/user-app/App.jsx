import React from "react";
import { useEffect } from "react";
import { useRoute } from "./router.jsx";
import { useApp } from "./store.jsx";
import { logout } from "./api.js";
import logo from "./assets/maszek_fullLogo.png";
import { Toasts } from "./ui.jsx";
import Shell from "./Shell.jsx";
import Home from "./pages/Home.jsx";
import Masters from "./pages/Masters.jsx";
import Request from "./pages/Request.jsx";
import Jobs from "./pages/Jobs.jsx";
import Calendar from "./pages/Calendar.jsx";
import Profile from "./pages/Profile.jsx";

const ROUTES = {
    "/": Home,
    "/mesterek": Masters,
    "/munka": Request,
    "/megbizasaim": Jobs,
    "/naptar": Calendar,
    "/profil": Profile
}

const TITLES = {
    "/": "Főoldal",
    "/mesterek": "Mesterek",
    "/munka": "Munkát kérek",
    "/megbizasaim": "Megbízásaim",
    "/naptar": "Naptár",
    "/profil": "Profilom"
}

function Gate({ children }) {
    const { status, error, retry, state } = useApp();
    if (status == "ready") {
        return children;
    }
    return (
        <div className="gate">
            <div className="gate-card">
                <img src={logo} alt="MASZEK" className="gate-logo" />
                {status === "loading" && (<><div className="spin" aria-hidden="true" /><p>Adataid betöltése…</p></>)}
                {status === "error" && (<><h1>Nem sikerült betölteni</h1><p>{error}</p><div className="btn-row"><button type="button" className="btn btn-primary" onClick={retry}>Újrapróbálom</button><button type="button" className="btn btn-ghost" onClick={logout}>Vissza a belépéshez</button></div></>)}
                {status === "master" && (<><h1>Üdv, {state && state.user && state.user.name}!</h1><p>A mesteri felület hamarosan érkezik. Addig a felhasználói oldal nem érhető el ezzel a fiókkal.</p><button type="button" className="btn btn-primary" onClick={logout}>Kijelentkezés</button></>)}
            </div>
        </div>
    );
}

export default function App() {
    const route = useRoute();
    const Page = ROUTES[route.path] || Home;
    const key = ROUTES[route.path] ? route.path : "/";
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "auto" });
    }, [key]);
    useEffect(() => {
        document.title = TITLES[key] || "MASZEK";
    }, [key]);
    return (
        <>
            <Gate>
                <Shell route={route} fullBleed={key === "/megbizasaim" || key === "/naptar"}>
                    <Page route={route} />
                </Shell>
            </Gate>
            <Toasts />
        </>
    );
}