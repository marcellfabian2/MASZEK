//Az űrlapmezők közös logikája
// - fields: az összes mező nyilvántartása azonosító szerint (a két űrlap egymás mezőit is elérheti)
// - useShake: a hibás mezőt megrázó animáció újraindítása
// - useField: egy mező teljes életciklusa: olvasás, ellenőrzés (check), formázás (format),
// állapot-osztályok (is-valid / is-invalid), figyelmeztetés és hibaüzenet kirajzolása
import React from "react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

export const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const canHover = window.matchMedia("(hover: hover)").matches;
export const wait = function (ms) {
    return new Promise(function (r) {
        setTimeout(r, reduceMotion ? 0 : ms);
    });
};

//A mezők nyilvántartása: { azonosító: mező-objektum }
export const fields = {};

//Visszaad egy shake() függvényt, amely újraindítja a .shake animációt az elemen
export function useShake(ref) {
    const [on, setOn] = useState(false);
    const timer = useRef(0);
    const shake = useCallback(function () {
        flushSync(function () {
            setOn(false);
        });
        if (ref.current) {
            void ref.current.offsetWidth;
        }
        setOn(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(function () {
            setOn(false);
        }, 650);
    }, [ref]);
    useEffect(() => () => clearTimeout(timer.current), []);
    return [on, shake];
}

//Lefuttatja a mező ellenőrzőjét, és egységes eredményt ad (ok / hiba / figyelmeztetés + szöveg)
function evaluate(f) {
    const r = f.opts.check(f.read());
    if (!r) {
        return { ok: true };
    }
    if (typeof r === "object") {
        return { ok: true, text: r.text, warn: !!r.warn };
    }
    return { ok: false, msg: r };
}

//A mező hook: opts.check = ellenőrző, opts.format = formázó, opts.touchOnInput = gépeléskor is ellenőriz
export function useField(id, opts) {
    const inputRef = useRef(null);
    const wrapRef = useRef(null);
    const [ui, setUi] = useState({ status: "init", text: "", warn: false, showOk: false });
    const [shaking, shake] = useShake(wrapRef);
    const holder = useRef(null);

    if (!holder.current) {
        holder.current = { id: id, touched: false, dirty: false };
    }
    const f = holder.current;
    f.opts = opts;
    f.shake = shake;
    f.read = function () {
        return f.opts.read ? f.opts.read() : f.input.value.trim();
    };
    f.paint = function (state, text, warn) {
        setUi(function (prev) {
            const out = { status: state, text: prev.text, warn: false, showOk: false };
            if (state === "valid" && text && warn) {
                out.warn = true;
            }
            if (state === "invalid") {
                out.text = text;
            } else if (state === "valid" && text) {
                out.text = text;
                out.showOk = !warn;
            }
            return out;
        });
    };
    f.update = function (force) {
        const res = evaluate(f);
        if (res.ok) {
            f.paint(f.opts.quiet ? "neutral" : "valid", res.text, res.warn);
        } else if (force || f.touched) {
            f.paint("invalid", res.msg);
        } else {
            f.paint("neutral");
        }
        return res.ok;
    };
    f.reset = function () {
        f.touched = false;
        f.dirty = false;
        f.paint("neutral");
    };
    f.onInput = function () {
        f.dirty = true;
        if (f.opts.touchOnInput) {
            f.touched = true;
        }
        if (f.opts.format) {
            f.opts.format(f.input, "input");
        }
        f.update(false);
        if (f.opts.onInput) {
            f.opts.onInput(f);
        }
    };
    f.onBlur = function () {
        if (f.opts.format) {
            f.opts.format(f.input, "blur");
        }
        if (f.dirty || f.input.value) {
            f.touched = true;
        }
        f.update(false);
        if (f.opts.onBlur) {
            f.opts.onBlur(f);
        }
    };

    useLayoutEffect(() => {
        f.input = inputRef.current;
        f.wrap = wrapRef.current;
        fields[id] = f;
        return () => {
            if (fields[id] === f) {
                delete fields[id];
            }
        };
    }, [id, f]);

    //A kirajzoláshoz szükséges értékek: üzenet azonosító, hiba-e, a wrapper osztályai
    const msgId = id + "-msg";
    const invalid = ui.status === "invalid";
    const cls = [
        ui.status === "valid" && "is-valid",
        invalid && "is-invalid",
        ui.status === "valid" && ui.text && ui.warn && "show-warn",
        ui.showOk && "show-ok",
        shaking && "shake"
    ].filter(Boolean);

    f.wrapProps = function (extra, style, more) {
        return {
            className: ["field"].concat(extra ? extra.split(" ") : [], more || [], cls).filter(Boolean).join(" "),
            "data-field": id,
            ref: wrapRef,
            style: style
        };
    };
    f.inputProps = {
        id: id,
        ref: inputRef,
        "aria-describedby": msgId,
        "aria-invalid": invalid ? "true" : (ui.status === "init" ? undefined : "false"),
        onInput: f.onInput,
        onBlur: f.onBlur
    };
    f.msg = <div className="msg"><p id={msgId}>{ui.text}</p></div>;
    return f;
}