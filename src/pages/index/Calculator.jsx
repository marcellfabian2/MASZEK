//Gyors árbecslő kalkulátor: szakma + mennyiség -> becsült munkadíj
//A szakmák és az alapárak a data/trades.js-ből jönnek
import React from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { Reveal, reduceMotion } from "../../shared/reveal.jsx";
import { TRADES } from "./data/trades.js";

//Alapértelmezetten a "Festés" van kiválasztva
const DEFAULT_TRADE = Math.max(TRADES.findIndex(function (t) {
    return t.s === "Festés";
}), 0);

//trade: kiválasztott szakma sorszáma; amount: beírt mennyiség; pulse: az eredmény felvillantásának számlálója
export default function Calculator() {
    const selectRef = useRef(null);
    const [trade, setTrade] = useState(DEFAULT_TRADE);
    const [amount, setAmount] = useState("10");
    const [pulse, setPulse] = useState(0);

    //Több szakmának azonos az ára, ezért a kiválasztást sorszám szerint tartjuk
    useLayoutEffect(() => {
        selectRef.current.selectedIndex = DEFAULT_TRADE;
    }, []);

    //Becsült díj = alapár * mennyiség (üres mennyiségnél 1)
    const price = TRADES[trade].p;
    const total = price * (amount || 1);

    //Változáskor felvillantja az eredményt
    function bump() {
        if (!reduceMotion) {
            setPulse(function (n) {
                return n + 1;
            });
        }
    }

    return (
        <section className="calculator-section" id="kalkulator">
            <div className="wrap">
                <Reveal variant="zoom" className="calc-card">
                    <h3>💡 GYORS ÁRBECSLŐ KALKULÁTOR</h3>
                    <p style={{ color: "var(--teal-light)", fontSize: "14px", marginBottom: "20px" }}>Próbáld ki, körülbelül milyen munkadíjra számíthatsz!</p>
                    <div className="calc-grid">
                        <div className="calc-field">
                            <label style={{ fontSize: "12px", fontWeight: "700", display: "block", marginBottom: "4px", color: "#FFF" }}>Szakma kiválasztása:</label>
                            <select id="calcTrade" ref={selectRef} onChange={(e) => {
                                setTrade(e.target.selectedIndex);
                                bump();
                            }}>
                                {TRADES.map((t, i) => (
                                    <option value={t.p} data-unit={t.u} key={i}>{t.s + " (" + t.u + " alapon)"}</option>
                                ))}
                            </select>
                        </div>
                        <div className="calc-field">
                            <label id="calcUnitLabel" style={{ fontSize: "12px", fontWeight: "700", display: "block", marginBottom: "4px", color: "#FFF" }}>{"Mennyiség (" + TRADES[trade].u + "):"}</label>
                            <input type="number" id="calcAmount" value={amount} min="1" onChange={(e) => {
                                setAmount(e.target.value);
                                bump();
                            }} />
                        </div>
                    </div>
                    <div className={"calc-result" + (pulse ? " pulse" : "")} id="calcOutput" key={pulse}>
                        {`Becsült munkadíj: ~ ${total.toLocaleString("hu-HU")} Ft`}
                    </div>
                </Reveal>
            </div>
        </section>
    );
}