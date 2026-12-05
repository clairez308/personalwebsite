import { useState } from "react";
import type { Book, Experience } from "./SiteScene";
import Board from "./Board";
import Contact from "./Contact";
import SmiskiGuide from "./SmiskiGuide";
import "./mobile.css";

// The phone layout (under 900px). The desktop scenes are fixed-width stages that
// scale down to nothing on a phone, so this stacks the same content instead:
// hero, the books as a row you swipe through, the experiences grid, the board
// (which pans sideways) and the credits.

type Props = { books: Book[]; experiences: Experience[] };

const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export default function MobileSite({ books, experiences }: Props) {
  const [open, setOpen] = useState(-1);
  const [tab, setTab] = useState<"featured" | "all">("featured");
  const [flipped, setFlipped] = useState<string | null>(null);
  const list = tab === "featured" ? experiences.filter((e) => e.featured) : experiences;
  const ob = open >= 0 ? books[open] : null;

  return (
    <div className="m-site">
      <nav className="m-nav" aria-label="Main">
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top" className="m-star">
          <img src="/site-art/stickers/s-denim-star.png" alt="" />
        </button>
        <div className="m-links">
          <button type="button" onClick={() => go("m-work")}>work</button>
          <button type="button" onClick={() => go("m-experience")}>experience</button>
          <button type="button" onClick={() => go("board")}>board</button>
          <button type="button" onClick={() => go("say-hi")}>say hi</button>
        </div>
      </nav>

      <header className="m-hero">
        <div className="m-hero-art">
          <img src="/site-art/photos/claire-cutout.png" alt="Claire Zhang" />
        </div>
        <span className="label-box">CS @ UBC</span>
        <h1 className="m-name">
          <span>Claire</span>
          <em>Zhang</em>
        </h1>
        <p className="m-pill"><span aria-hidden="true">*</span> aspiring PM</p>
        <button type="button" className="m-cta" onClick={() => go("m-work")}>scroll to learn more ↓</button>
      </header>

      <section id="m-work" className="m-section">
        <span className="label-box">projects</span>
        <h2 className="m-title">Cool projects <em>I&apos;ve built</em></h2>
        <p className="m-hint">swipe the shelf · tap a book</p>
        <div className="m-shelf" role="list">
          {books.map((b, i) => (
            <button key={b.ver} type="button" role="listitem" className="m-book" onClick={() => setOpen(i)} aria-label={`Open ${b.title}`}
              style={{ background: b.bg, color: b.fg }}>
              <span className="m-book-ver">{b.ver}</span>
              <span className="m-book-spine">{b.spine}</span>
              <span className="m-book-year">{b.year}</span>
            </button>
          ))}
        </div>
        <div className="m-guide">
          <SmiskiGuide x={0} y={0} size={96} visible />
        </div>
      </section>

      <section id="m-experience" className="m-section">
        <span className="label-box">experiences</span>
        <h2 className="m-title">Places <em>I&apos;ve been</em></h2>
        <div role="tablist" aria-label="Filter experiences" className="m-tabs">
          {([["featured", "Featured"], ["all", "All"]] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={tab === id ? "is-on" : ""}>{label}</button>
          ))}
        </div>
        <div className="m-grid">
          {list.map((it) => (
            <button key={it.org + it.role} type="button" className={`m-card ${flipped === it.org + it.role ? "is-flipped" : ""}`}
              onClick={() => setFlipped(flipped === it.org + it.role ? null : it.org + it.role)} aria-pressed={flipped === it.org + it.role}>
              <div className="m-card-front" style={{ background: it.tile }}>
                <div className="logo-box"><img src={it.logo} alt={`${it.org} logo`} /></div>
                {it.badge && <span className="ex-badge">{it.badge}</span>}
              </div>
              <div className="m-card-back"><p>{it.back}</p></div>
              <div className="m-card-meta">
                <h3>{it.role}</h3>
                <span>{it.dates}</span>
                {it.url && <a className="ex-link" href={it.url} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>visit ↗</a>}
              </div>
            </button>
          ))}
        </div>
        <p className="m-hint">tap a card to flip it</p>
      </section>

      <section className="m-section m-board">
        <Board />
      </section>

      <section id="say-hi" className="m-section m-contact">
        <Contact />
      </section>

      {ob && (
        <div className="m-sheet-back" onClick={() => setOpen(-1)}>
          <div className="m-sheet" role="dialog" aria-modal="true" aria-label={ob.title} onClick={(e) => e.stopPropagation()}>
            <img src={ob.img} alt={ob.title} />
            <p className="m-sheet-kicker">{ob.ver} · {ob.event}</p>
            <h3>{ob.title}</h3>
            <p>{ob.desc}</p>
            <div className="m-tags">{ob.tags.map((t) => <span key={t} className="tag-pill">{t}</span>)}</div>
            <a className="cta-yellow" href={ob.href} target={ob.href.startsWith("/") ? undefined : "_blank"} rel="noopener">View project ↗</a>
            <button type="button" className="cta-yellow" onClick={() => setOpen(-1)}>close ×</button>
          </div>
        </div>
      )}
    </div>
  );
}
