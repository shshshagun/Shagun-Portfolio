"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { allSkills } from "@/lib/content";
import { addMined, setMined, useSave } from "@/lib/save";
import Inventory from "./Inventory";
import Toasts from "./Toasts";

const GameContext = createContext(null);
export const useGame = () => useContext(GameContext);

export const isTyping = (t) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export default function Game({ children }) {
  const { time } = useSave();
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  useEffect(() => {
    document.documentElement.dataset.time = time;
  }, [time]);

  const toast = useCallback((title, text, icon) => {
    const id = nextId.current++;
    setToasts((list) => [...list.slice(-2), { id, title, text, icon }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4500);
  }, []);

  const mineSkill = useCallback(
    (skill) => {
      const total = addMined(skill.name);
      if (total === allSkills.length) toast("Advancement made!", "Full stack: every skill mined", "item_pickaxe");
      else toast("Item collected", `${skill.name} (${total} of ${allSkills.length})`, `item_${skill.ore}`);
    },
    [toast],
  );

  const mineAll = useCallback(() => {
    setMined(allSkills.map((s) => s.name));
    toast("Advancement made!", "Full stack: every skill mined", "item_pickaxe");
  }, [toast]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() !== "e" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const other = document.querySelector("dialog[open]:not(.inventory)");
      if (other) return;
      e.preventDefault();
      setInventoryOpen((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <GameContext.Provider value={{ toasts, inventoryOpen, openInventory: () => setInventoryOpen(true), toast, mineSkill, mineAll }}>
      {children}
      <Inventory open={inventoryOpen} onClose={() => setInventoryOpen(false)} />
      <Toasts />
    </GameContext.Provider>
  );
}
