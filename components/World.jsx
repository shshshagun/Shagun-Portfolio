"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { sections } from "@/lib/content";
import { toggleTime, useSave } from "@/lib/save";
import Dialog from "./Dialog";
import { useGame } from "./Game";
import Hotbar from "./Hotbar";
import Pixel from "./Pixel";
import { sectionBody } from "./Sections";

const HOME = { id: "spawn", label: "Village square", icon: "grass_side" };
const MINE = { href: "/", label: "Back to the mine", icon: "ladder" };

function Stick({ engine }) {
  const knob = useRef(null);
  const move = (e) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - r.left) / r.width * 2 - 1;
    let y = (e.clientY - r.top) / r.height * 2 - 1;
    const size = Math.max(1, Math.hypot(x, y));
    x /= size;
    y /= size;
    knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    engine.current?.setStick(x, y);
  };
  const release = () => {
    knob.current.style.transform = "";
    engine.current?.setStick(0, 0);
  };
  return (
    <div
      className="stick"
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <i ref={knob} />
    </div>
  );
}

export default function World() {
  const { time } = useSave();
  const { inventoryOpen, toast } = useGame();
  const host = useRef(null);
  const engine = useRef(null);
  const coords = useRef(null);
  const [status, setStatus] = useState("loading");
  const [near, setNear] = useState(null);
  const [panel, setPanel] = useState(null);
  const [dogsNear, setDogsNear] = useState(false);
  const petted = useRef(false);
  const night = time === "night";
  const nightRef = useRef(night);
  const paused = Boolean(panel) || inventoryOpen;

  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        const [{ createWorld }] = await Promise.all([import("@/lib/world"), document.fonts.ready]);
        if (gone) return;
        engine.current = createWorld(host.current, {
          night: nightRef.current,
          calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onNear: setNear,
          onOpen: setPanel,
          onDogs: setDogsNear,
          onPet: () => {
            if (petted.current) return;
            petted.current = true;
            toast("Advancement made!", "Best friends: you petted the dogs", "item_heart");
          },
          onMove: (x, y, z) => {
            if (coords.current) coords.current.textContent = `X ${x}, Y ${y}, Z ${z}`;
          },
        });
        setStatus("ready");
      } catch (error) {
        console.warn("3D world unavailable:", error);
        if (!gone) setStatus("failed");
      }
    })();
    return () => {
      gone = true;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [toast]);

  useEffect(() => {
    nightRef.current = night;
    engine.current?.setNight(night);
  }, [night, status]);

  useEffect(() => {
    engine.current?.setPaused(paused);
  }, [paused, status]);

  const pick = useCallback((id) => {
    if (!engine.current) {
      if (id !== "spawn") setPanel(id);
      return;
    }
    engine.current.travel(id);
    host.current.focus({ preventScroll: true });
  }, []);

  const nearby = sections.find((s) => s.id === near);
  const shown = sections.find((s) => s.id === panel);
  const Body = shown && sectionBody[shown.id];

  return (
    <main className="world">
      <div ref={host} className="world-view" tabIndex={0} role="application" aria-label="3D village. Use the hotbar below to jump to a section, then press F to open it." />

      {status !== "ready" && (
        <div className="world-center" role="status">
          <h2>{status === "loading" ? "Building the village" : "The 3D world can't run in this browser"}</h2>
          {status === "failed" && (
            <>
              <p>Everything is still open from the bar below, or in the mine.</p>
              <Link className="btn btn-green" href="/">Go to the mine</Link>
            </>
          )}
        </div>
      )}

      <div className="world-top">
        <div className="world-info">
          <h1>Shagun&apos;s village</h1>
          <p className="keys-help">WASD or arrows to move, Space to jump, drag to look, F to open, P to pet the dogs.</p>
          <p className="touch-help">Stick to move, drag to look. Tap a sign to open it, or a dog to pet it.</p>
          <p className="coords" ref={coords} aria-hidden="true" />
        </div>
        <div className="row">
          <button type="button" className="btn" onClick={toggleTime}>{night ? "Make it day" : "Make it night"}</button>
          <Link className="btn" href="/#about">Skip the 3D</Link>
        </div>
      </div>

      {status === "ready" && (
        <>
          <Stick engine={engine} />
          <button type="button" className="btn jump" onPointerDown={() => engine.current?.jump()}>Jump</button>
        </>
      )}
      {dogsNear && !paused && (
        <button type="button" className="btn pet" onClick={() => engine.current?.pet()}>
          <Pixel name="item_heart" size={24} />
          <span className="keys-help">Pet the dogs (P)</span>
          <span className="touch-help">Pet</span>
        </button>
      )}
      {nearby && !paused && (
        <button type="button" className="btn btn-green world-prompt" onClick={() => setPanel(nearby.id)}>
          Open {nearby.label}
          <span className="keys-help">&nbsp;(F)</span>
        </button>
      )}

      <Hotbar home={HOME} active={near ?? "spawn"} onPick={pick} link={MINE} />
      <Dialog open={Boolean(shown)} onClose={() => setPanel(null)} label={shown?.label} className="panel">
        <h2 className="gui-title">{shown?.label}</h2>
        {Body && <Body />}
      </Dialog>
    </main>
  );
}
