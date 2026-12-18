//Újrahasznosítható párbeszédablak (modal)
//Feladatai: megnyitáskor lezárja az oldal görgetését, kinyitó/bezáró animáció, bezáráskor visszaadja a fókuszt oda, ahonnan megnyitották.
import React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { reduceMotion } from "./reveal.jsx";

//Az ablakban lévő, fókuszolható és látható elemek
function focusables(modal) {
    return Array.from(modal.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"))
        .filter(function (el) {
            return !el.disabled && el.offsetParent !== null;
        });
}

export default function Modal({ id, open, onClosed, className = "modal", labelledBy, children }) {
    const ref = useRef(null);
    const [hidden, setHidden] = useState(true);
    const [isOpen, setIsOpen] = useState(false);
    const hiddenRef = useRef(true);
    const closing = useRef(false);
    const lastFocus = useRef(null);
    const timers = useRef([]);
    const onClosedRef = useRef(onClosed);
    onClosedRef.current = onClosed;

    function later(fn, ms) {
        const t = setTimeout(fn, ms);
        timers.current.push(t);
        return t;
    }

    useLayoutEffect(() => {
        if (!open || !hiddenRef.current) {
            return;
        }
        const root = document.documentElement;
        lastFocus.current = document.activeElement;
        const scrollbar = window.innerWidth - root.clientWidth;
        document.body.style.overflow = "hidden";
        if (scrollbar > 0) {
            document.body.style.paddingRight = scrollbar + "px";
        }
        hiddenRef.current = false;
        setHidden(false);
    }, [open]);

    useLayoutEffect(() => {
        if (hidden || isOpen || closing.current || !open) {
            return;
        }
        const modal = ref.current;
        modal.querySelector(".modal-dialog").scrollTop = 0;
        void modal.offsetHeight;
        setIsOpen(true);
        later(function () {
            const closeBtn = modal.querySelector(".modal-close");
            if (closeBtn) {
                closeBtn.focus({ preventScroll: true });
            }
        }, 60);
    }, [hidden, open]);

    function close(afterClose) {
        if (hiddenRef.current || closing.current) {
            return;
        }
        closing.current = true;
        setIsOpen(false);
        later(function () {
            hiddenRef.current = true;
            setHidden(true);
            document.body.style.overflow = "";
            document.body.style.paddingRight = "";
            closing.current = false;
            if (lastFocus.current && lastFocus.current.focus) {
                lastFocus.current.focus({ preventScroll: true });
            }
            if (afterClose) {
                afterClose();
            }
            if (onClosedRef.current) {
                onClosedRef.current();
            }
        }, reduceMotion ? 0 : 450);
    }

    useEffect(() => {
        if (hidden) {
            return undefined;
        }
        function onKeyDown(e) {
            const modal = ref.current;
            if (!modal) {
                return;
            }
            if (e.key === "Escape") {
                close();
                return;
            }
            if (e.key === "Tab") {
                const items = focusables(modal);
                if (!items.length) {
                    return;
                }
                const first = items[0];
                const last = items[items.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                }
                else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [hidden]);

    useEffect(() => () => timers.current.forEach(clearTimeout), []);

    function onClick(e) {
        if (e.target === e.currentTarget) {
            close();
            return;
        }
        const closer = e.target.closest("[data-close]");
        if (!closer) {
            return;
        }
        const goto = closer.getAttribute("data-goto");
        close(goto ? function () {
            const target = document.querySelector(goto);
            if (target) {
                target.scrollIntoView({ behavior: "smooth" });
            }
        } : null);
    }

    return (
        <div
            className={className + (isOpen ? " is-open" : "")}
            id={id}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            hidden={hidden}
            ref={ref}
            onClick={onClick}
        >
            {children}
        </div>
    );
}