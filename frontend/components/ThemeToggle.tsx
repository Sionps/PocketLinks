"use client";
import { Moon, Sun } from "lucide-react";

// The theme lives on <html data-theme>, set before first paint by the script in layout.tsx.
// CSS picks the icon, so there is no React state to get out of sync with it.
export function ThemeToggle({ style }: { style?: React.CSSProperties }) {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try { localStorage.setItem("pocket-theme", next); } catch { /* storage blocked: lasts until reload */ }
  };

  return (
    <button type="button" onClick={toggle} className="btn btn-icon theme-toggle" style={style} aria-label="Toggle light or dark mode" title="Light / dark">
      <Sun size={18} className="only-dark" />
      <Moon size={18} className="only-light" />
    </button>
  );
}
