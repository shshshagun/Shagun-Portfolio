"use client";
import { useState } from "react";
import { allSkills, certifications, profile, projects, stats, tagItem } from "@/lib/content";
import { useSave } from "@/lib/save";
import Dialog from "./Dialog";
import Pixel from "./Pixel";

const items = [
  ...allSkills.map((s) => ({ name: s.name, short: s.short, icon: `item_${s.ore}`, note: s.group })),
  ...certifications.map((c) => ({ name: c.title, short: "", icon: "item_trophy", note: `${c.issuer}, ${c.code}`, cert: true })),
];

// Empty slots that square off the grid at both 9 and 6 columns.
const spare = (18 - (items.length % 18)) % 18;

function Contents() {
  const { mined } = useSave();
  const [picked, setPicked] = useState(null);
  const [recipe, setRecipe] = useState(0);
  const project = projects[recipe];

  return (
    <>
      <h2 className="gui-title">Inventory</h2>
      <div className="inv-top">
        <div className="inv-player">
          <div className="inv-portrait">
            <Pixel name="player" size={64} height={128} alt="Blocky Shagun in glasses and a blazer" />
          </div>
          <dl className="inv-stats">
            <dt>Name</dt>
            <dd>{profile.name}</dd>
            {stats.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="inv-craft">
          <h3>Crafting</h3>
          <div className="craft-row">
            <div className="craft-grid" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => {
                const tag = project.tags[project.tags.length > 3 ? i : i - 3];
                return (
                  <span key={i} className="slot">
                    {tag && <Pixel name={`item_${tagItem[tag]}`} size={24} />}
                  </span>
                );
              })}
            </div>
            <span className="craft-arrow" aria-hidden="true" />
            <span className="slot slot-big">
              <Pixel name={`item_${project.icon}`} size={40} />
            </span>
          </div>
          <p className="craft-text">
            {project.tags.join(" + ")} = <a href={project.live ?? project.github} target="_blank" rel="noreferrer">{project.title}</a>
          </p>
          <div className="craft-pick" role="group" aria-label="Choose a project recipe">
            {projects.map((p, i) => (
              <button key={p.title} type="button" className="slot" aria-pressed={i === recipe} aria-label={`${p.title} recipe`} title={p.title} onClick={() => setRecipe(i)}>
                <Pixel name={`item_${p.icon}`} size={28} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <h3>
        Skills and certifications <span className="gui-note">{mined.length} of {allSkills.length} skills mined</span>
      </h3>
      <div className="inv-grid">
        {items.map((it) => {
          const have = it.cert || mined.includes(it.name);
          return (
            <button
              key={it.name}
              type="button"
              className={`slot ${have ? "" : "slot-unmined"}`}
              aria-label={`${it.name}, ${it.note}${have ? "" : ", not mined yet"}`}
              onMouseEnter={() => setPicked(it)}
              onFocus={() => setPicked(it)}
              onClick={() => setPicked(it)}
            >
              <Pixel name={it.icon} size={28} />
              {it.short && <span className="slot-count">{it.short}</span>}
            </button>
          );
        })}
        {Array.from({ length: spare }, (_, i) => (
          <span key={i} className="slot" aria-hidden="true" />
        ))}
      </div>
      <p className="inv-detail">
        {picked ? (
          <>
            <strong>{picked.name}</strong> {picked.note}
          </>
        ) : (
          "Point at or tap an item to see what it is."
        )}
      </p>
    </>
  );
}

export default function Inventory({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} label="Inventory" className="inventory">
      <Contents />
    </Dialog>
  );
}
