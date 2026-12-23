"use client";
import { useEffect, useRef } from "react";
import Toasts from "./Toasts";

// Native modal dialog: focus trap, Esc and background inertness come for free.
export default function Dialog({ open, onClose, label, className = "", children }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`dialog ${className}`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {open && <Toasts />}
      {open && (
        <div className="dialog-body">
          <button type="button" className="slot dialog-close" onClick={onClose} aria-label="Close">
            <span aria-hidden="true">X</span>
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}
