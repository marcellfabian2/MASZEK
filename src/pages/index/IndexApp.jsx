//A főoldal (index.html) gyökér komponense
//Összefűzi az oldal részeit sorrendben, és két dolgot tart kézben: a "Rólunk" ablak és a belépést kérő ablak (gate) nyitott/zárt állapotát
import React from "react";
import { useEffect, useRef, useState } from "react";
import PageTransition from "../../shared/PageTransition.jsx";
import Standby from "../../shared/Standby.jsx";
import Cover from "./Cover.jsx";
import Topbar from "./Topbar.jsx";
import Hero from "./Hero.jsx";
import Services from "./Services.jsx";
import Calculator from "./Calculator.jsx";
import { Features, Process, About, Footer } from "./Sections.jsx";
import { AboutModal, GateModal } from "./Modals.jsx";

//A főoldal: a kinyitott ablakok állapota itt van, a részek callbackeken keresztül nyitják őket
export default function IndexApp() {
    const progressRef = useRef(null);
    const [aboutOpen, setAboutOpen] = useState(false);
    const [gate, setGate] = useState({ open: false, reason: "start", data: null });

    //Megnyitja a belépést kérő ablakot. reason: start / search / pick; data: a kereséshez vagy kiválasztott szakemberhez tartozó adat
    function openGate(reason, data) {
        setGate({ open: true, reason: reason, data: data });
    }

    //Az oldal indulásakor: js-ready jelzés (a head-beli kis script ezt várja), és az olvasási folyamatjelző sáv
    useEffect(() => {
        const root = document.documentElement;
        root.classList.add("js-ready");

        const progress = progressRef.current;
        let ticking = false;
        //Görgetéskor (animációs képkockánként egyszer) frissíti a felső sáv kitöltését (--p: 0..1)
        function onScroll() {
            if (ticking) {
                return;
            }
            ticking = true;
            requestAnimationFrame(function () {
                const max = root.scrollHeight - window.innerHeight;
                if (progress) {
                    progress.style.setProperty("--p", max > 0 ? Math.min(window.scrollY / max, 1) : 0);
                }
                ticking = false;
            });
        }
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
        //Az oldal részei, fentről lefelé. A PageTransition és a Standby minden oldalon ott van
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <>
            <PageTransition />
            <div className="scroll-progress" aria-hidden="true" ref={progressRef} />
            <Cover />
            <Topbar />
            <Hero openGate={openGate} />
            <Services />
            <Features />
            <Process />
            <Calculator />
            <About openAbout={() => setAboutOpen(true)} />
            <Footer />
            <AboutModal open={aboutOpen} onClosed={() => setAboutOpen(false)} />
            <GateModal open={gate.open} reason={gate.reason} data={gate.data} onClosed={() => setGate((g) => ({ ...g, open: false }))} />
            <Standby />
        </>
    );
}
