"use client";
import { useEffect, useRef } from "react";

/** Native modal: the browser handles the focus trap, Escape and the backdrop. */
export function Dialog({ title, closeLabel, onClose, children }: { title: string; closeLabel: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, []);

  return (
    <dialog ref={ref} className="sheet" aria-labelledby="dialog-title" onClose={onClose}>
      <header className="sheet-head">
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="btn btn-plain" onClick={onClose}>{closeLabel}</button>
      </header>
      {children}
    </dialog>
  );
}
