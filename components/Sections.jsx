"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { allSkills, bio, certifications, profile, projects, skillGroups, stats, strengths, tagItem, training, workshop } from "@/lib/content";
import { setMined, useSave } from "@/lib/save";
import { useGame } from "./Game";
import Pixel from "./Pixel";

function About() {
  return (
    <div className="about">
      <figure className="painting">
        <Image src={profile.photo} alt="Portrait of Shagun Soni" width={1024} height={1024} sizes="(max-width: 800px) 80vw, 300px" />
      </figure>
      <div className="plaque about-bio">
        {bio.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <dl className="gui about-stats">
        {stats.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="gui about-more">
        <h3>Core strengths</h3>
        <ul className="perks">
          {strengths.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <h3>Training</h3>
        <ul className="training">
          {training.map((t) => (
            <li key={t.title}>
              <strong>{t.title}</strong>
              <span className="gui-note">{t.meta}</span>
              <span>{t.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Skills() {
  const { mined } = useSave();
  const { mineSkill, mineAll } = useGame();
  const done = mined.length === allSkills.length;

  return (
    <div className="skills">
      <div className="skills-bar">
        <p>
          Click an ore to mine it into your inventory. {mined.length} of {allSkills.length} collected.
        </p>
        <button type="button" className="btn" onClick={() => (done ? setMined([]) : mineAll())}>
          {done ? "Refill the mine" : "Mine everything"}
        </button>
      </div>
      {skillGroups.map((g) => (
        <section key={g.name} className="vein">
          <h3>{g.name}</h3>
          <ul>
            {g.skills.map(([name]) => {
              const got = mined.includes(name);
              return (
                <li key={name}>
                  <button type="button" className={`ore ${got ? "ore-mined" : ""}`} aria-pressed={got} aria-label={got ? `${name}, mined` : `Mine ${name}`} onClick={() => !got && mineSkill({ name, ore: g.ore })}>
                    <Pixel name={`ore_${g.ore}`} size={64} className="ore-block" />
                    <Pixel name={`item_${g.ore}`} size={40} className="ore-drop" />
                  </button>
                  <span>{name}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Chest({ project }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="chest">
      <button type="button" className="chest-box" aria-expanded={open} aria-label={`${open ? "Close" : "Open"} the ${project.title} chest`} onClick={() => setOpen(!open)}>
        <Pixel name={open ? "chest_open" : "chest_closed"} size={128} />
        {open && (
          <span className="loot" aria-hidden="true">
            <Pixel name={`item_${project.icon}`} size={56} />
          </span>
        )}
      </button>
      <div className="gui">
        <h3>{project.title}</h3>
        <p className="gui-note">{project.subtitle}</p>
        <ul className="points">
          {project.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <ul className="ingredients" aria-label="Built with">
          {project.tags.map((t) => (
            <li key={t}>
              <Pixel name={`item_${tagItem[t]}`} size={20} /> {t}
            </li>
          ))}
        </ul>
        <div className="row">
          {project.live && (
            <a className="btn btn-green" href={project.live} target="_blank" rel="noreferrer" aria-label={`Visit ${project.title}`}>Visit site</a>
          )}
          <a className="btn" href={project.github} target="_blank" rel="noreferrer" aria-label={`${project.title} on GitHub`}>GitHub</a>
        </div>
      </div>
    </li>
  );
}

function Work() {
  return (
    <ul className="chests">
      {projects.map((p) => (
        <Chest key={p.title} project={p} />
      ))}
    </ul>
  );
}

function Certifications() {
  return (
    <ul className="advancements">
      {certifications.map((c) => (
        <li key={c.code}>
          <span className="slot slot-big"><Pixel name="item_trophy" size={40} /></span>
          <div>
            <h3>{c.title}</h3>
            <p>{c.issuer}</p>
            <p className="code">{c.code}</p>
          </div>
        </li>
      ))}
      <li>
        <span className="slot slot-big"><Pixel name="item_book" size={40} /></span>
        <div>
          <h3>{workshop.title}</h3>
          <p>{workshop.text}</p>
        </div>
      </li>
    </ul>
  );
}

function Contact() {
  const id = useId();
  const [opened, setOpened] = useState(false);

  // There is no mail server behind this site, so hand the message to the visitor's own email app.
  const submit = (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const subject = `Portfolio message from ${data.get("name")}`;
    const body = `${data.get("message")}\n\n${data.get("name")}\n${data.get("email")}`;
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  return (
    <div className="book">
      <div className="page">
        <h3>Let&apos;s build something together</h3>
        <p>
          Open to internships, collaborative projects, and full-time opportunities. If you have a problem that needs an execution-oriented engineer, reach out.
        </p>
        <ul className="links">
          <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
          <li><a href={profile.github} target="_blank" rel="noreferrer">GitHub</a></li>
          <li><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
        </ul>
      </div>
      <form className="page" onSubmit={submit}>
        <label htmlFor={`${id}n`}>Your name</label>
        <input id={`${id}n`} name="name" autoComplete="name" required />
        <label htmlFor={`${id}e`}>Your email</label>
        <input id={`${id}e`} name="email" type="email" autoComplete="email" required />
        <label htmlFor={`${id}m`}>Message</label>
        <textarea id={`${id}m`} name="message" rows={5} required />
        <button className="btn btn-green">Write the email</button>
        <p className="page-note" role="status">
          {opened
            ? `Your email app should have opened with the message ready to send. If it didn't, write to ${profile.email}.`
            : "This opens your email app with the message filled in."}
        </p>
      </form>
    </div>
  );
}

export const sectionBody = { about: About, skills: Skills, work: Work, certifications: Certifications, contact: Contact };
