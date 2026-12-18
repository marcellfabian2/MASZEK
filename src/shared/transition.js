//Amikor másik oldalra lépünk (főoldal <-> belépés/regisztráció), egy teljes képernyős takaró (#pt) csúszik be, utána megtörténik az átnavigálás, az új oldalon pedig a takaró kicsúszik 
//Az irányt (előre / vissza) sessionStorage-ban adjuk át az új oldalnak

const root = document.documentElement;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(0.77, 0, 0.18, 1)";
const FLAG = "maszek_pt";
let leaving = false;
let arrived = false;

//Az animáció két iránya: előre (alulról felfelé) és vissza (felülről lefelé)
//Mindkettőnél van kezdő (from) és kimenő (out) állapot
const DIR = {
    fwd: {
        from: { transform: "translateY(100%)", borderRadius: "50% 50% 0 0 / 18vh 18vh 0 0" },
        out: { transform: "translateY(-105%)", borderRadius: "0 0 50% 50% / 0 0 18vh 18vh" }
    },
    back: {
        from: { transform: "translateY(-100%)", borderRadius: "0 0 50% 50% / 0 0 18vh 18vh" },
        out: { transform: "translateY(105%)", borderRadius: "50% 50% 0 0 / 18vh 18vh 0 0" }
    }
};
const CLOSED = { transform: "translateY(0)", borderRadius: "0" };

function overlayEl() {
    return document.getElementById("pt");
}

//Átlép egy másik oldalra: lejátssza a takaró becsúszását, majd átnavigál az url-re
//dir: "back" = vissza irány, minden más = előre
export function go(url, dir) {
    if (leaving) {
        return;
    }
    leaving = true;
    dir = dir === "back" ? "back" : "fwd";
    const overlay = overlayEl();
    if (!overlay || reduce || !overlay.animate) {
        window.location.href = url;
        return;
    }
    try {
        sessionStorage.setItem(FLAG, dir);
    } catch (e) { }

    overlay.classList.add("is-on");
    const logo = overlay.querySelector(".pt-inner");
    if (logo) {
        logo.animate(
            [{ opacity: 0, transform: "translateY(18px) scale(0.94)" }, { opacity: 1, transform: "none" }],
            { duration: 650, delay: 380, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "both" }
        );
    }
    const a = overlay.animate([DIR[dir].from, CLOSED], { duration: 850, easing: EASE, fill: "forwards" });
    a.finished.then(function () {
        setTimeout(function () {
            window.location.href = url;
        }, 260);
    }, function () {
        window.location.href = url;
    });
}
window.maszekGo = go;

export function goClick(url, dir) {
    return function (e) {
        if (e.defaultPrevented) {
            return;
        }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) {
            return;
        }
        e.preventDefault();
        go(url, dir);
    };
}

//Az érkezési animáció vége: a takaró eltűnik, az oldal teljesen látszik
export function finish() {
    const overlay = overlayEl();
    root.classList.add("pt-go", "pt-done");
    if (!overlay) {
        return;
    }
    overlay.getAnimations({ subtree: true }).forEach(function (x) {
        x.cancel();
    });
    overlay.classList.remove("is-on");
}

//Érkezéskor lefut: megvárja az oldal betöltését (de legfeljebb 1,6 mp-et), majd a takarót kicsúsztatja a képernyőről
export function arrive() {
    if (arrived) {
        return;
    }
    arrived = true;
    const overlay = overlayEl();
    const dir = root.classList.contains("pt-back") ? "back" : "fwd";
    if (!overlay || reduce || !overlay.animate) {
        finish();
        return;
    }
    const t0 = Date.now();
    const ready = new Promise(function (resolve) {
        if (document.readyState === "complete") {
            resolve();
        } else {
            window.addEventListener("load", resolve, { once: true });
        }
        setTimeout(resolve, 1600);
    });
    ready.then(function () {
        setTimeout(function () {
            root.classList.add("pt-go");
            const a = overlay.animate([CLOSED, DIR[dir].out], { duration: 1050, easing: EASE, fill: "forwards" });
            a.finished.then(finish, finish);
        }, Math.max(0, 520 - (Date.now() - t0)));
    });
}

export function resetLeaving() {
    leaving = false;
}