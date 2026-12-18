//Üdvözlő borító ("Minden hibára van egy jó mester.") a főoldal tetején
//Az első görgetésre / nyílbillentyűre / érintéses húzásra felcsúszik és megnyitja az oldalt
//Hash-sel (pl. #kapcsolat) érkezve vagy már legörgetett oldalnál nem jelenik meg
import React from "react";
import { Fragment, useEffect, useRef, useState } from "react";
import { reduceMotion } from "../../shared/reveal.jsx";

//A cím szavai egyenként, hogy külön-külön animálhatók legyenek
const WORDS = ["Minden", "hibára", "van", "egy", "jó", <em key="m">mester.</em>];

//Megméri a görgetősáv szélességét (a borító alatti oldal ne ugorjon el, amikor a sáv eltűnik)
function scrollbarWidth() {
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;top:-9999px;width:100px;height:100px;overflow:scroll";
    document.body.appendChild(probe);
    const w = probe.offsetWidth - probe.clientWidth;
    document.body.removeChild(probe);
    return w;
}

//gone: a borító végleg eltűnt; leaving: épp felcsúszik
export default function Cover() {
    const ref = useRef(null);
    const openRef = useRef(null);
    const [gone, setGone] = useState(false);
    const [leaving, setLeaving] = useState(false);

    //Az egész borító-logika: ha az oldal nincs letakarva, azonnal eltávolítjuk; különben figyeljük a "megnyitó" mozdulatokat
    useEffect(() => {
        const root = document.documentElement;
        const timers = [];

        if (!root.classList.contains("is-covered")) {
            setGone(true);
            return undefined;
        }

        //Megnyitja az oldalt: leveszi az is-covered osztályt; azonnali (instant) vagy animált módon
        function openSite(instant) {
            if (!root.classList.contains("is-covered")) {
                return;
            }
            document.body.style.paddingRight = "";
            if (instant || reduceMotion) {
                root.classList.remove("is-covered");
                setGone(true);
                return;
            }
            setLeaving(true);
            root.classList.remove("is-covered");
            timers.push(setTimeout(function () {
                setGone(true);
            }, 1400));
        }

        if (location.hash || window.scrollY > 8) {
            openSite(true);
            return undefined;
        }

        const sw = scrollbarWidth();
        if (sw > 0) {
            document.body.style.paddingRight = sw + "px";
        }

        let touchY = null;
        //A felvett figyelők, hogy egyszerre le lehessen venni őket
        const triggers = [];
        function on(target, type, handler, opts) {
            target.addEventListener(type, handler, opts);
            triggers.push(function () {
                target.removeEventListener(type, handler, opts);
            });
        }
        function off() {
            triggers.forEach(function (fn) {
                fn();
            });
            triggers.length = 0;
        }
        //Az első megnyitó mozdulat után leveszi a figyelőket és megnyitja az oldalt
        function go() {
            off();
            openSite(false);
        }
        openRef.current = go;

        //Megnyitó mozdulatok: lefelé görgetés, felfelé húzás érintőképernyőn, lefelé nyíl/PageDown/End/szóköz
        on(window, "wheel", function (e) {
            if (e.deltaY > 4) {
                go();
            }
        }, { passive: true });
        on(window, "touchstart", function (e) {
            touchY = e.touches[0].clientY;
        }, { passive: true });
        on(window, "touchmove", function (e) {
            if (touchY !== null && touchY - e.touches[0].clientY > 24) {
                go();
            }
        }, { passive: true });
        on(window, "keydown", function (e) {
            if (["ArrowDown", "PageDown", "End", " ", "Spacebar"].indexOf(e.key) > -1) {
                e.preventDefault();
                go();
            }
        });

        //Betöltés végén: ha közben az oldal már legörgetett állapotban van (pl. frissítés), a borító nem kell
        function onLoad() {
            if (window.scrollY > 8) {
                off();
                openSite(true);
            }
        }
        if (document.readyState === "complete") {
            onLoad();
        } else {
            on(window, "load", onLoad);
        }

        return () => {
            off();
            timers.forEach(clearTimeout);
        };
    }, []);

    //Ha eltűnt, nem renderelünk semmit
    if (gone) {
        return null;
    }

    return (
        <div className={"cover" + (leaving ? " is-leaving" : "")} id="cover" role="region" aria-label="Üdvözlő képernyő" ref={ref}>
            <div className="cover-icons" aria-hidden="true">
                <span style={{ "--x": "10%", "--y": "20%", "--d": "0s" }}>⚡</span>
                <span style={{ "--x": "84%", "--y": "16%", "--d": "1.2s" }}>💧</span>
                <span style={{ "--x": "16%", "--y": "70%", "--d": "2.1s" }}>🎨</span>
                <span style={{ "--x": "80%", "--y": "66%", "--d": "0.7s" }}>🔧</span>
                <span style={{ "--x": "90%", "--y": "42%", "--d": "1.8s" }}>🏠</span>
            </div>
            <div className="cover-inner">
                <img className="cover-logo" src="assets/image/maszek_fullLogo.png" alt="MASZEK" />
                <span className="cover-eyebrow">Magyar Szakember Kereső</span>
                <h2 className="cover-title" aria-label="Minden hibára van egy jó mester.">
                    {WORDS.map((w, i) => (
                        <Fragment key={i}>
                            {i > 0 && " "}
                            <span className="word" aria-hidden="true" style={{ "--w": i }}><span>{w}</span></span>
                        </Fragment>
                    ))}
                </h2>
                <p className="cover-sub">
                    Villanyszerelő, vízvezeték-szerelő, festő, magántanár – a MASZEK egy helyre hozza a megbízható magyar szakembereket és mindazokat, akiknek épp szükségük van rájuk.
                </p>
            </div>
            <button className="scroll-hint" type="button" aria-label="Görgess a továbbiakért" onClick={() => openRef.current && openRef.current()}>
                <span className="mouse" aria-hidden="true" />
            </button>
        </div>
    );
}