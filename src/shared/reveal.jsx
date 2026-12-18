//Görgetésre megjelenő elemek (reveal) és a felfutó számlálók
// - Reveal:  egy elem, ami a képernyőre görgetéskor kap is-visible osztályt
// - Stagger: egy csoport, amelynek gyerekei egymás után, késleltetve jelennek meg
// - Counter: szám, ami 0-tól felfut a célértékig, amikor látszik
import React from "react";
import { Children, cloneElement, isValidElement, useEffect, useRef, useState } from "react";

//Csökkentett mozgás kérése: ilyenkor minden azonnal látszik, animáció nélkül
export const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
//Csak akkor figyelünk (IntersectionObserver), ha van rá lehetőség és nincs csökkentett mozgás
const canObserve = "IntersectionObserver" in window && !reduceMotion;

//Egyetlen közös figyelő minden Reveal elemnek, így az egyszerre belépők sorrendben, késleltetve jelennek meg
let revealObserver = null;
const revealHandlers = new Map();

//Létrehozza a közös figyelőt. Ha több elem lép be egyszerre, felülről lefelé / balról jobbra sorrendbe rakja őket, és mindegyiknek növekvő késleltetést ad (max. 0,72 mp)
function getRevealObserver() {
    if (!revealObserver) {
        revealObserver = new IntersectionObserver(function (entries) {
            const visible = entries
                .filter(function (e) {
                    return e.isIntersecting;
                })
                .sort(function (a, b) {
                    return (a.boundingClientRect.top - b.boundingClientRect.top) ||
                        (a.boundingClientRect.left - b.boundingClientRect.left);
                });
            visible.forEach(function (entry, i) {
                const el = entry.target;
                el.style.setProperty("--reveal-delay", Math.min(i * 0.12, 0.72) + "s");
                const show = revealHandlers.get(el);
                if (show) {
                    show();
                }
                revealHandlers.delete(el);
                revealObserver.unobserve(el);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    }
    return revealObserver;
}
//<Reveal as="h2" variant="left">: data-reveal attribútumot renderel, és is-visible osztályt kap, ha látszik
//variant: az animáció iránya (up, left, right, zoom...), üres = alapértelmezett
export function Reveal({ as: Tag = "div", variant = "", className, children, ...rest }) {
    const ref = useRef(null);
    const [visible, setVisible] = useState(!canObserve);

    useEffect(() => {
        const el = ref.current;
        if (!canObserve || !el) {
            return undefined;
        }
        revealHandlers.set(el, function () {
            setVisible(true);
        });
        getRevealObserver().observe(el);
        return () => {
            revealHandlers.delete(el);
            if (revealObserver) {
                revealObserver.unobserve(el);
            }
        };
    }, []);

    const cls = [className, visible ? "is-visible" : ""].filter(Boolean).join(" ") || undefined;
    return <Tag ref={ref} data-reveal={variant} className={cls} {...rest}>{children}</Tag>;
}

//A csoport minden közvetlen gyerekét Reveal-lé alakítja ugyanazzal a variánssal (alapértelmezés: "up")
export function Stagger({ as: Tag = "div", variant = "", children, ...rest }) {
    const v = variant || "up";
    return (
        <Tag data-stagger={variant} {...rest}>
            {Children.map(children, function (child) {
                if (!isValidElement(child) || child.props["data-reveal"] !== undefined) {
                    return child;
                }
                const { children: kids, ...props } = child.props;
                return <Reveal as={child.type} variant={v} {...props}>{kids}</Reveal>;
            })}
        </Tag>
    );
}

//A számláló szövegét szétbontja: cél érték, tizedesek száma, utótag ("4.9 ★" -> 4.9, 1, " ★")
function parseCounter(text) {
    const m = text.trim().match(/^([\d.,]+)(.*)$/);
    if (!m) {
        return null;
    }
    return {
        target: parseFloat(m[1].replace(",", ".")),
        decimals: (m[1].split(/[.,]/)[1] || "").length,
        suffix: m[2]
    };
}

//Felfutó szám: amikor 60%-ban látszik, 1,8 mp alatt 0-ról a célértékre számol (index*120 ms késleltetéssel)
export function Counter({ text, index = 0 }) {
    const c = parseCounter(text);
    const ref = useRef(null);
    const [shown, setShown] = useState(c && canObserve ? (0).toFixed(c.decimals) + c.suffix : text);

    useEffect(() => {
        const el = ref.current;
        if (!c || !canObserve || !el) {
            return undefined;
        }
        setShown((0).toFixed(c.decimals) + c.suffix);
        let done = false;
        let startTimer = 0;
        let raf = 0;
        function run(delay) {
            if (done) {
                return;
            }
            done = true;
            const duration = 1800;
            startTimer = setTimeout(function () {
                const start = performance.now();
                (function frame(now) {
                    const t = Math.min((now - start) / duration, 1);
                    const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
                    setShown((c.target * eased).toFixed(c.decimals) + c.suffix);
                    if (t < 1) {
                        raf = requestAnimationFrame(frame);
                    }
                })(start);
            }, delay);
        }
        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) {
                    return;
                }
                run(index * 120);
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.6 });
        observer.observe(el);
        return () => {
            observer.disconnect();
            clearTimeout(startTimer);
            cancelAnimationFrame(raf);
            done = false;
        };
    }, [text, index]);

    return <b ref={ref}>{shown}</b>;
}