import React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useApp } from "./store.jsx";

export const ICONS = {
    home: "M3 11l9-8 9 8M5 10v10h14V10",
    search: "M21 21l-4.3-4.3M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z",
    add: "M12 5v14M5 12h14M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z",
    plus: "M12 5v14M5 12h14",
    list: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
    bullets: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    cal: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM16 3v4M8 3v4M3 11h18",
    bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0",
    wallet: "M3 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7V6a2 2 0 0 1 2-2h12M17 14h.01",
    chevD: "M6 9l6 6 6-6",
    chevL: "M15 6l-6 6 6 6",
    chevR: "M9 6l6 6-6 6",
    check: "M5 12l5 5 9-10",
    x: "M6 6l12 12M18 6L6 18",
    pin: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0zM12 10h.01",
    heart: "M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z",
    star: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6L3.3 9.3l6.1-.7z",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5",
    map: "M9 4l-6 2v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
    msg: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
    send: "M22 2L11 13M22 2l-7 20-4-9-9-4z",
    clip: "M21 11l-9 9a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8",
    phone: "M22 17v3a2 2 0 0 1-2.2 2A19 19 0 0 1 2 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.4-1.2a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.8.7A2 2 0 0 1 22 17z",
    user: "M20 21a8 8 0 0 0-16 0M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
    logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
    cog: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
    upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
    arrowUp: "M12 19V5M5 12l7-7 7 7",
    arrowDown: "M12 5v14M19 12l-7 7-7-7",
    bank: "M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18",
    file: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6",
    nav: "M3 11l18-8-8 18-2-8z",
    refresh: "M21 12a9 9 0 1 1-3-6.7M21 4v5h-5",
    filter: "M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0",
    compare: "M7 4v16M17 4v16M3 8h8M13 16h8",
    edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
    camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
    image: "M3 4h18v16H3zM9 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM21 16l-5-5-8 8",
    clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
    bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
    card: "M3 6h18v12H3zM3 10h18M7 15h3",
    info: "M12 8h.01M11 12h1v5h1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"
};

export function Icon({ name, path, size = 20, fill = "none", stroke = 2, className, style }) {
    return (
        <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={path || ICONS[name]} />
        </svg>
    );
}

export function Avatar({ text, size = 48, tone = "soft", online }) {
    return (
        <span className={`avatar avatar-${tone}`} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {text}
      {online && <i className="avatar-dot" />}
    </span>
    );
}

export function Stars({ value, size = 14 }) {
    return (
        <span className="stars" aria-label={`${value} csillag az 5-ből`}>
      {[1, 2, 3, 4, 5].map((i) => (
                <Icon key={i} name="star" size={size} fill={i <= Math.round(value) ? "#E08A2B" : "none"} stroke={1.6} style={{ color: i <= Math.round(value) ? "#E08A2B" : "#B4B2A9" }} />
            ))}
    </span>
    );
}

export function Toggle({ on, onChange, label }) {
    return (
        <button type="button" role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? "is-on" : ""}`} onClick={() => onChange(!on)}>
      <i />
    </button>
    );
}

export function Check({ on, onChange, children, count }) {
    return (
        <label className="check">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className="check-box"><Icon name="check" size={12} stroke={4} /></span>
      <span className="check-label">{children}</span>
      {count !== undefined && <span className="check-count">{count}</span>}
    </label>
    );
}

export function Modal({ open, onClose, title, children, wide, footer }) {
    const [mounted, setMounted] = useState(open);
    const [show, setShow] = useState(false);
    const boxRef = useRef(null);
    useEffect(() => {
        if (open) {
            setMounted(true);
            const r = requestAnimationFrame(() => setShow(true));
            return () => cancelAnimationFrame(r);
        }
        setShow(false);
        const t = setTimeout(() => setMounted(false), 260);
        return () => clearTimeout(t);
    }, [open]);
    useEffect(() => {
        if (!open) {
            return undefined;
        }
        const prev = document.activeElement;
        const on = (e) => {
            if (e.key === "Escape") {
                onClose();
            }
        };
        document.addEventListener("keydown", on);
        document.body.style.overflow = "hidden";
        setTimeout(() => {
            const f = boxRef.current && boxRef.current.querySelector("input, select, textarea, button.btn-primary");
            if (f) {
                f.focus();
            }
        }, 60);
        return () => {
            document.removeEventListener("keydown", on);
            document.body.style.overflow = "";
            if (prev && prev.focus) {
                prev.focus();
            }
        };
    }, [open, onClose]);
    if (!mounted) {
        return null;
    }
    return createPortal(
    <div className={`modal-wrap ${show ? "is-open" : ""}`} onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
        onClose();
            }
        }}>
      <div className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} ref={boxRef}>
                <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Bezárás" onClick={onClose}><Icon name="x" size={18} stroke={2.4} /></button>
                </div>
                <div className="modal-body">{children}</div>
                {footer && <div className="modal-foot">{footer}</div>}
            </div>
        </div>,
        document.body
    );
}

export function Toasts() {
    const { toasts, dismissToast } = useApp();
    return createPortal(
        <div className="toasts" aria-live="polite">
            {toasts.map((t) => (
                <button type="button" key={t.id} className={`toast toast-${t.kind}`} onClick={() => dismissToast(t.id)}>
                    <Icon name={t.kind === "info" ? "info" : t.kind === "err" ? "x" : "check"} size={18} stroke={2.6} />
                    <span>{t.text}</span>
                </button>
            ))}
        </div>,
        document.body
    );
}

export function useCountUp(value, ms = 700) {
    const [v, setV] = useState(value);
    const prev = useRef(value);
    useEffect(() => {
        const from = prev.current;
        const to = value;
        if (from === to) {
            return undefined;
        }
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setV(to);
            prev.current = to;
            return undefined;
        }
        const start = performance.now();
        let raf;
        const tick = (t) => {
            const p = Math.min(1, (t - start) / ms);
            const e = 1 - Math.pow(1 - p, 3);
            setV(from + (to - from) * e);
            if (p < 1) {
                raf = requestAnimationFrame(tick);
            } else {
                prev.current = to;
            }
        };
        raf = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(raf);
            prev.current = to;
        };
    }, [value, ms]);
    return v;
}

export function useReveal() {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) {
            return undefined;
        }
        const items = el.querySelectorAll("[data-reveal]");
        if (!("IntersectionObserver" in window)) {
            items.forEach((i) => i.classList.add("is-in"));
            return undefined;
        }
        const io = new IntersectionObserver((es) => es.forEach((e) => {
            if (e.isIntersecting) {
                e.target.classList.add("is-in");
                io.unobserve(e.target);
            }
        }), { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
        items.forEach((i, idx) => {
        i.style.setProperty("--d", `${Math.min(idx % 6, 5) * 55}ms`);
        io.observe(i);
        });
        return () => io.disconnect();
    });
    return ref;
}

export function Empty({ icon = "search", title, text, action }) {
    return(
    <div className="empty">
            <span className="empty-ic"><Icon name={icon} size={28} /></span>
            <h3>{title}</h3>
            {text && <p>{text}</p>}
            {action}
        </div>
  );
}

export function Segmented({ value, onChange, options, label }) {
    return (
        <div className="seg" role="tablist" aria-label={label}>
            {options.map((o) => (
                <button type="button" role="tab" aria-selected={value === o.id} key={o.id} className={value === o.id ? "is-on" : ""} onClick={() => onChange(o.id)}>
                    {o.icon && <Icon name={o.icon} size={16} />}{o.label}
                </button>
            ))}
        </div>
    );
}