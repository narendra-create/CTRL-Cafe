"use client";
import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const id = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(id); // cancels the old timer on every keystroke
    }, [value, delay]);
    return debounced;
}