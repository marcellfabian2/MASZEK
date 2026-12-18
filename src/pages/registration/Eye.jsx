//A jelszó láthatóságát váltó "szemecske" gomb és a hozzá tartozó hook
//Váltáskor a kurzor a jelszó végén marad
import React from "react";
import { useState } from "react";
import { flushSync } from "react-dom";

//A mező (useField) input-ját password <-> text típus között váltja
export function usePasswordToggle(f) {
    const [shown, setShown] = useState(false);
    f.resetEye = function () {
        setShown(false);
    };
    //Váltás: a típus és a szemecske ikon cseréje, a fókusz és a kurzor visszaállítása
    function toggle() {
        const show = !shown;
        flushSync(function () {
            setShown(show);
        });
        const input = f.input;
        input.focus({ preventScroll: true });
        const len = input.value.length;
        try {
            input.setSelectionRange(len, len);
        } catch (e) { }
    }
    return { shown, toggle };
}

//A gomb kinézete: id = a mező azonosítója, eye = a hook által visszaadott állapot
export function Eye({ id, eye }) {
    return (
        <button
            type="button"
            className="eye"
            data-eye={id}
            aria-label={eye.shown ? "Jelszó elrejtése" : "Jelszó megjelenítése"}
            aria-pressed={eye.shown ? "true" : "false"}
            onClick={eye.toggle}
        >
            <svg className="eye-on"><use href="#i-eye" /></svg>
            <svg className="eye-off"><use href="#i-eye-off" /></svg>
        </button>
    );
}