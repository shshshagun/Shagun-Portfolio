"use client";
import { useSyncExternalStore } from "react";
import { allSkills } from "./content";

// A tiny "save file" in localStorage: time of day and which skills were mined.
const KEY = "shagun-world";
const fresh = { time: "day", mined: [] };
let state = fresh;
let loaded = false;
const listeners = new Set();

function subscribe(fn) {
  if (!loaded) {
    loaded = true;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved) {
        state = {
          time: saved.time === "night" ? "night" : "day",
          mined: Array.isArray(saved.mined) ? allSkills.map((s) => s.name).filter((s) => saved.mined.includes(s)) : [],
        };
      }
    } catch {
      // Storage blocked or corrupt: start a fresh save.
    }
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function update(patch) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Still works for this visit.
  }
  listeners.forEach((fn) => fn());
}

export const useSave = () => useSyncExternalStore(subscribe, () => state, () => fresh);
export const toggleTime = () => update({ time: state.time === "day" ? "night" : "day" });
export const setMined = (mined) => update({ mined });
export const addMined = (name) => {
  if (!state.mined.includes(name)) update({ mined: [...state.mined, name] });
  return state.mined.length;
};
