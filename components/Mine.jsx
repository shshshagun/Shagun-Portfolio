"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { certifications, profile, sections } from "@/lib/content";
import { toggleTime, useSave } from "@/lib/save";
import { useGame } from "./Game";
import Hotbar from "./Hotbar";
import Pixel from "./Pixel";
import { sectionBody } from "./Sections";

const HOME = { id: "hero", label: "Surface", icon: "grass_side" };
const WORLD = { href: "/world", label: "Explore the 3D world", icon: "item_globe" };
// Heights (in blocks) of the hills behind the title.
const HILLS = [3, 3, 4, 4, 3, 2, 2, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 5, 5, 4, 4, 3, 3, 4, 5, 6, 6, 5, 5, 4, 4, 5, 5, 6];

const goTo = (id) => {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
};

export default function Mine() {
  const { time } = useSave();
  const { openInventory, toast } = useGame();
  const [active, setActive] = useState("hero");
  const mineRef = useRef(null);
  const shaftRef = useRef(null);
  const minerRef = useRef(null);
  const depthRef = useRef(null);
  const pick = useCallback((id) => goTo(id), []);

  // The page scrolls normally; the miner just digs to keep up with it, one block at a time.
  useEffect(() => {
    const mine = mineRef.current;
    const layers = [...mine.querySelectorAll(".layer")];
    let frame = 0;
    let last = -1;
    let rest;

    const dig = () => {
      frame = 0;
      const tile = shaftRef.current.offsetWidth;
      const target = window.scrollY + window.innerHeight * 0.55 - mine.offsetTop;
      const layer = layers.findLast((l) => l.offsetTop <= target);
      let line = 0;
      if (layer) line = layer.offsetTop + Math.floor((target - layer.offsetTop) / tile) * tile;
      if (line === last) return;
      const digging = last >= 0 && line > last;
      last = line;
      shaftRef.current.style.height = `${line}px`;
      minerRef.current.style.transform = `translateY(${line}px)`;
      depthRef.current.textContent = line ? `Depth ${Math.round(line / tile)} blocks` : "Surface";
      setActive(layer && line > 0 ? layer.id || "contact" : "hero");
      if (digging) {
        minerRef.current.classList.add("digging");
        clearTimeout(rest);
        rest = setTimeout(() => minerRef.current?.classList.remove("digging"), 260);
      }
    };
    const queue = () => {
      frame ||= requestAnimationFrame(dig);
    };
    const resize = new ResizeObserver(queue);
    resize.observe(mine);
    window.addEventListener("scroll", queue, { passive: true });
    dig();
    return () => {
      window.removeEventListener("scroll", queue);
      resize.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(rest);
    };
  }, []);

  // Reaching the diamond level awards the certifications.
  useEffect(() => {
    const timers = [];
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        certifications.forEach((c, i) => timers.push(setTimeout(() => toast("Advancement made!", c.title, "item_trophy"), i * 700)));
      },
      { rootMargin: "-35% 0px -35% 0px" },
    );
    seen.observe(document.getElementById("certifications"));
    return () => {
      seen.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [toast]);

  return (
    <>
      <main>
        <header id="hero" className="hero">
          <div className="stars" aria-hidden="true" />
          <div className="orb" aria-hidden="true" />
          <div className="cloud cloud-a" aria-hidden="true" />
          <div className="cloud cloud-b" aria-hidden="true" />
          <div className="cloud cloud-c" aria-hidden="true" />
          <div className="hills" aria-hidden="true">
            {HILLS.map((h, i) => (
              <span key={i} style={{ "--h": h }} />
            ))}
          </div>
          <div className="title">
            <h1>
              Shagun <br />
              Soni
            </h1>
            <p className="splash">Open to opportunities!</p>
            <p className="role">{profile.role}</p>
            <div className="menu">
              <button type="button" className="btn btn-green btn-wide" onClick={() => goTo("about")}>Start digging</button>
              <Link href="/world" className="btn btn-wide">Explore the 3D world</Link>
              <button type="button" className="btn" onClick={openInventory}>Inventory</button>
              <button type="button" className="btn" onClick={toggleTime}>{time === "day" ? "Sleep until night" : "Wake at sunrise"}</button>
            </div>
          </div>
        </header>

        <div className="mine" ref={mineRef}>
          <div className="shaft" ref={shaftRef} aria-hidden="true" />
          <div className="miner" ref={minerRef} aria-hidden="true">
            <Pixel name="player" size={48} height={96} className="miner-body" />
            <Pixel name="item_pickaxe" size={40} className="miner-pick" />
            <i /><i /><i /><i />
          </div>

          {sections.map(({ id, label }) => {
            const Body = sectionBody[id];
            return (
              <section key={id} id={id} className={`layer layer-${id}`} aria-labelledby={`${id}-title`}>
                <div className="layer-inner">
                  <h2 id={`${id}-title`}>{label}</h2>
                  {id === "about" && <p className="lede">{profile.intro}</p>}
                  <Body />
                </div>
              </section>
            );
          })}
          <footer className="layer layer-bedrock">
            <div className="layer-inner">
              <p>{profile.motto}</p>
              <p>You reached the bottom. Designed and built by Shagun Soni with Next.js and Three.js. © 2026</p>
              <button type="button" className="btn" onClick={() => goTo("hero")}>Climb back up</button>
            </div>
          </footer>
        </div>
      </main>
      <p className="depth" ref={depthRef} aria-hidden="true">Surface</p>
      <Hotbar home={HOME} active={active} onPick={pick} link={WORLD} />
    </>
  );
}
