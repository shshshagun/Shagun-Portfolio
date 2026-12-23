"use client";
import { useGame } from "./Game";
import Pixel from "./Pixel";

// Rendered once for the page and again inside an open dialog, because
// modal dialogs sit in the browser's top layer above everything else.
export default function Toasts() {
  const { toasts } = useGame();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          <Pixel name={t.icon} size={32} />
          <div>
            <strong>{t.title}</strong>
            <span>{t.text}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
