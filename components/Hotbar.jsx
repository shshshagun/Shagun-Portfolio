"use client";
import Link from "next/link";
import { useEffect } from "react";
import { sections } from "@/lib/content";
import { isTyping, useGame } from "./Game";
import Pixel from "./Pixel";

// Bottom bar shared by both views. Number keys pick a slot.
export default function Hotbar({ home, active, onPick, link }) {
  const { openInventory } = useGame();
  const slots = [home, ...sections];
  const current = slots.find((s) => s.id === active);

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || document.querySelector("dialog[open]")) return;
      const slot = [home, ...sections][Number(e.key) - 1];
      if (slot) onPick(slot.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [home, onPick]);

  return (
    <nav className="hotbar" aria-label="Sections">
      <span key={active} className="hotbar-label" aria-hidden="true">{current?.label}</span>
      <div className="hotbar-slots">
        {slots.map((s) => (
          <button key={s.id} type="button" className="slot" title={s.label} aria-label={s.label} aria-current={s.id === active ? "true" : undefined} onClick={() => onPick(s.id)}>
            <Pixel name={s.icon} size={32} />
          </button>
        ))}
        <button type="button" className="slot slot-gap" title="Inventory (E)" aria-label="Open inventory" onClick={openInventory}>
          <Pixel name="item_bag" size={32} />
        </button>
        <Link href={link.href} className="slot" title={link.label} aria-label={link.label}>
          <Pixel name={link.icon} size={32} />
        </Link>
      </div>
    </nav>
  );
}
