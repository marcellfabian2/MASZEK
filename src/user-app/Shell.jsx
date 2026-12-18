import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "./store.jsx";
import { Avatar, Icon, useCountUp } from "./ui.jsx";
import { fmtFt, initials, timeAgo } from "./data.js";
import logo from "./assets/maszek_fullLogo.png";
import { href } from "./router.jsx";
import { GlobalModals } from "./components.jsx";

const NAV = [
    { to: "/", label: "Főoldal", short: "Főoldal", icon: "home" },
    { to: "/mesterek", label: "Mesterek", short: "Mesterek", icon: "search" },
    { to: "/munka", label: "Munkát kérek", short: "Munka", icon: "add" },
    { to: "/megbizasaim", label: "Megbízásaim", short: "Megbízások", icon: "list" },
    { to: "/naptar", label: "Naptár", short: "Naptár", icon: "cal" }
];

function useOutside(ref, on) {
    useEffect(() => {
        const h = (e) => {
            if (ref.current && !ref.current.contains(e.target)) {
                on();
            }
        }
        const k = (e) => {
            if (e.key === "Escape") {
                on();
            }
        }
        document.addEventListener("mousedown", h);
        document.addEventListener("keydown", k);
        return () => {
            document.removeEventListener("mousedown", h);
            document.removeEventListener("keydown", k);
        }
    }, [ref, on]);
}

function Bell() {
    const { state, actions } = useApp();
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    useOutside(ref, () => setOpen(false));
    const unread = state.notifs.filter((n) => !n.read).length;
    return (
        <div className="dd-wrap" ref={ref}>
            <button type="button" className="top-btn" aria-label={`Értesítések${unread ? `: ${unread} új` : ""}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                <Icon name="bell" size={22} />
                {unread > 0 && <span className="top-dot" key={unread} />}
            </button>
            <div className={`dd dd-notif ${open ? "is-open" : ""}`} aria-hidden={!open}>
                <div className="dd-head"><b>Értesítések</b><button type="button" className="link-btn" onClick={actions.markAllRead}>Mind olvasott</button></div>
                <div className="dd-list">
                    {state.notifs.length === 0 && <p className="dd-empty">Nincs új értesítés</p>}
                    {state.notifs.slice(0, 6).map((n) => (
                        <a key={n.id} href={href(n.to)} className={`dd-item ${n.read ? "" : "is-unread"}`} onClick={() => {
                            actions.readNotif(n.id);
                            setOpen(false);
                        }}>
                            <i className="dd-bullet" />
                            <span><span className="dd-text">{n.text}</span><span className="dd-time">{timeAgo(n.ts)}</span></span>
                        </a>
                    ))}
                </div>
            </div>
        </div>
    );
}

function Account() {
    const { state, actions } = useApp();
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    useOutside(ref, () => setOpen(false));
    const ini = initials(state.user.name);
    return (
        <div className="dd-wrap" ref={ref}>
            <button type="button" className="acct" aria-label={`Profil menü: ${state.user.name || "fiók"}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                <Avatar text={ini} size={34} tone="brand" />
                <Icon name="chevD" size={16} stroke={2.4} className={open ? "rot" : ""} />
            </button>
            <div className={`dd dd-acct ${open ? "is-open" : ""}`} aria-hidden={!open}>
                <div className="dd-me"><Avatar text={ini} size={44} tone="brand" /><span><b>{state.user.name || "Üdv a MASZEK-nél"}</b><small>{state.user.email || "Töltsd ki a profilod"}</small></span></div>
                <a href={href("/profil")} className="dd-link" onClick={() => setOpen(false)}><Icon name="user" size={18} />Profilom</a>
                <a href={href("/profil?s=tarca")} className="dd-link" onClick={() => setOpen(false)}><Icon name="wallet" size={18} />Virtuális tárca</a>
                <a href={href("/profil?s=beallitasok")} className="dd-link" onClick={() => setOpen(false)}><Icon name="cog" size={18} />Beállítások</a>
                <button type="button" className="dd-link dd-out" onClick={actions.logout}><Icon name="logout" size={18} />Kijelentkezés</button>
            </div>
        </div>
    );
}

function TopNav({ path }) {
    const navRef = useRef(null);
    const indRef = useRef(null);
    const [ready, setReady] = useState(false);
    const place = () => {
        const nav = navRef.current;
        const ind = indRef.current;
        if (!nav || !ind) {
            return;
        }
        const active = nav.querySelector("a.is-active");
        if (!active) {
            ind.style.opacity = "0";
            return;
        }
        ind.style.opacity = "1";
        ind.style.width = `${active.offsetWidth}px`;
        ind.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    useLayoutEffect(() => {
        place();
    });
    useEffect(() => {
        const on = () => place();
        window.addEventListener("resize", on);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                place();
                setReady(true);
            });
        }
        return () => window.removeEventListener("resize", on);
    }, []);
    return (
        <nav className="topnav" aria-label="Fő navigáció" ref={navRef}>
            {NAV.map((n) => (
                <a key={n.to} href={href(n.to)} className={path === n.to ? "is-active" : ""} aria-current={path === n.to ? "page" : undefined}>
                    <Icon name={n.icon} size={20} />{n.label}
                </a>
            ))}
            <span ref={indRef} className={`topnav-ind ${ready ? "is-ready" : ""}`} />
        </nav>
    );
}

export default function Shell({ route, children, fullBleed }) {
    const { state } = useApp();
    const bal = useCountUp(state.wallet.balance);
    const jobsBadge = state.jobs.filter((j) => j.unread > 0 || (j.status === "open" && j.offers.length > 0)).length;
    const path = NAV.some((n) => n.to === route.path) ? route.path : (route.path === "/profil" ? "" : "/");
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const on = () => setScrolled(window.scrollY > 6);
        on();
        window.addEventListener("scroll", on, {passive: true });
        return () => window.removeEventListener("scroll", on);
    }, []);
    return (
        <div className="app">
            <header className={`topbar ${scrolled ? "is-scrolled" : ""}`}>
                <div className="topbar-in">
                    <a className="brand" href={href("/")} aria-label="MASZEK főoldal"><img src={logo} alt="MASZEK - Magyar Szakember Kereső" className="brand-img"/></a>
                    <TopNav path={path} />
                    <div className="top-right">
                        <Bell />
                        <a className="wallet-chip" href={href("/profil?s=tarca")} aria-label={`Tárca egyenleg: ${fmtFt(state.wallet.balance)}`}>
                            <Icon name="wallet" size={18} />{fmtFt(bal)}
                        </a>
                        <Account />
                    </div>
                </div>
            </header>
            <nav className="tabbar" aria-label="Fő navigáció (mobil)">
                {NAV.map((n) => (
                    <a key={n.to} href={href(n.to)} className={path === n.to ? "is-active" : ""} aria-current={path === n.to ? "page" : undefined}>
                        <span className="tab-ic"><Icon name={n.icon} size={22} />{n.to === "/megbizasaim" && jobsBadge > 0 && <i className="tab-badge">{jobsBadge}</i>}</span>
                        <span className="tab-lb">{n.short}</span>
                    </a>
                ))}
            </nav>
            <main key={route.path} className={`page ${fullBleed ? "page-full" : ""}`}>
                {children}
                {!fullBleed && <Footer />}
            </main>
            <GlobalModals />
        </div>
    );
}

function Footer() {
    const top = (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth"});
    };
    return (
        <footer className="foot">
            <div className="wrap">
                <div className="foot-grid">
                    <div className="foot-col foot-about">
                        <img src={logo} alt="MASZEK" className="foot-logo" />
                        <p>Magyar Szakember Kereső. Minden hibára van egy jó mester.</p>
                        <a className="foot-cta" href={href("/munka")}>Munkát kérek<Icon name="chevR" size={16}/></a>
                    </div>
                    <nav className="foot-col" aria-label="Oldalak">
                        <h4>Oldalak</h4>
                        <a href={href("/")}>Főoldal</a>
                        <a href={href("/mesterek")}>Mesterek</a>
                        <a href={href("/munka")}>Munkát kérek</a>
                        <a href={href("/megbizasaim")}>Megbízásaim</a>
                        <a href={href("/naptar")}>Naptár</a>
                    </nav>
                    <nav className="foot-col" aria-label="Fiókod">
                        <h4>Fiókod</h4>
                        <a href={href("/profil")}>Profilom</a>
                        <a href={href("/profil?s=tarca")}>Virtuális tárca</a>
                        <a href={href("/profil?s=cimek")}>Címeim</a>
                        <a href={href("/profil?s=kedvencek")}>Kedvenc mestereim</a>
                        <a href={href("/profil?s=beallitasok")}>Beállítások</a>
                    </nav>
                    <div className="foot-col">
                        <h4>Hogyan működik?</h4>
                        <ol className="foot-steps">
                            <li><b>1</b><span>Válaszd ki a szakmát, vagy írd le a munkát.</span></li>
                            <li><b>2</b><span>Foglalj időpontot, vagy fogadd el a legjobb ajánlatot.</span></li>
                            <li><b>3</b><span>A munka végén fizess a tárcából, és értékeld a mestert.</span></li>
                        </ol>
                    </div>
                </div>
                <div className="foot-bar">
                    <span>© 2026 MASZEK. Minden jog fenntartva.</span>
                    <a href="#top" className="foot-top" onClick={top}>Vissza a tetejére<Icon name="arrowUp" size={16} /></a>
                </div>
            </div>
        </footer>
    );
}