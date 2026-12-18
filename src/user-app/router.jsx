import React from "react";
import { useCallback, useEffect, useState } from "react";

function parse() {
    const raw = window.location.hash.replace(/^#/, '') || "/";
    const [path, qs = ''] = raw.split("?");
    const query = {};
    new URLSearchParams(qs).forEach((v, k) => {
        query[k] = v;
    });
    return { path: path || "/", query };
}

export function useRoute() {
    const [route, setRoute] = useState(parse);
    useEffect(() => {
        const on = () => setRoute(parse());
        window.addEventListener("hashchange", on);
        return () => window.removeEventListener("hashchange", on);
    }, []);
    const go = useCallback((to) => {
        window.location.hash = to;
    }, []);
    return { ...route, go };
}

export function href(to) {
    return `#${to}`;
}