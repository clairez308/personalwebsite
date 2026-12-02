import { useEffect, useRef, useState } from "react";
import "./design.css";
import Board from "./Board";
import Contact from "./Contact";

// Port of design/Site.dc.html: nav, hero, the star reveal into Projects (a
// bookshelf with a 3D book), Experiences (a flip grid) and the thank-you letter.
// The scroll drives every scene: the page scroll position maps to a 0..1 value
// for each pinned track, and the scenes are sticky inside their track.

export type Book = {
  ver: string;
  title: string;
  spine: string;
  year: string;
  event: string;
  kicker: string;
  desc: string;
  tags: string[];
  img: string;
  bg: string;
  fg: string;
  w: number;
  h: number;
};

export type Experience = {
  org: string;
  orgFull: string;
  role: string;
  dates: string;
  badge: string;
  tile: string;
  tags: string[];
  featured: boolean;
  back: string;
};

type Props = { books: Book[]; experiences: Experience[] };

const COBALT = "#2b4aa0";
const BUTTER = "#f5d867";
const PAPER = "#f6f0e4";
const PAPER_LIGHT = "#fbf8f1";
const INK = "#2b2420";
const GRID = "linear-gradient(rgba(43,74,160,.13) 1px, transparent 1px), linear-gradient(90deg, rgba(43,74,160,.13) 1px, transparent 1px)";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const bounce = (t: number) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

// Cover placements on the page, per the design's 3D book pose table.
const POSES = [
  { sc: 0.55, ry: 70, rx: 10, shift: -80, ty: 180, op: 0, cover: 0 },
  { sc: 1, ry: 26, rx: 8, shift: 0, ty: 0, op: 1, cover: 0 },
  { sc: 1, ry: 0, rx: 5, shift: 150, ty: 0, op: 1, cover: -178 },
];

export default function SiteScene({ books, experiences }: Props) {
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState({ W: 1440, H: 836 });
  const [trackTop, setTrackTop] = useState(0);
  const [trackH, setTrackH] = useState(1);
  const [track2Top, setTrack2Top] = useState(0);
  const [track2H, setTrack2H] = useState(1);
  const [tab, setTab] = useState<"featured" | "all">("featured");
  const [openIdx, setOpenIdx] = useState(-1);
  const [stage, setStage] = useState(0);

  const trackRef = useRef<HTMLDivElement>(null);
  const track2Ref = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  // Measure the page: where the tracks start and how tall they are.
  useEffect(() => {
    const measure = () => {
      const y = window.scrollY;
      setViewport({ W: window.innerWidth, H: window.innerHeight - 64 });
      if (trackRef.current) {
        const r = trackRef.current.getBoundingClientRect();
        setTrackTop(r.top + y);
        setTrackH(trackRef.current.offsetHeight);
      }
      if (track2Ref.current) {
        const r = track2Ref.current.getBoundingClientRect();
        setTrack2Top(r.top + y);
        setTrack2H(track2Ref.current.offsetHeight);
      }
      setScrollTop(y);
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    const t = window.setTimeout(measure, 80);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
      window.clearTimeout(t);
      timers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const { W, H } = viewport;
  const sc = Math.min(W / 1440, H / 836);
  const range = Math.max(1, trackH - H);
  const range2 = Math.max(1, track2H - H);
  const p = clamp((scrollTop - trackTop) / range);
  const q = clamp((scrollTop - track2Top) / range2);

  // Scroll to a point in the track (0..1).
  const go = (value: number) => window.scrollTo({ top: trackTop + value * range, behavior: "smooth" });

  // Close the open book when the shelf is scrolled away from.
  useEffect(() => {
    if (openIdx >= 0 && (p < 0.2 || p > 0.72)) closeBook();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  const openBook = (i: number) => {
    clearTimers();
    setOpenIdx(i);
    setStage(0);
    timers.current.push(window.setTimeout(() => setStage(1), 40));
    timers.current.push(window.setTimeout(() => setStage(2), 800));
  };
  const closeBook = () => {
    if (openIdx < 0) return;
    clearTimers();
    setStage(1);
    timers.current.push(window.setTimeout(() => setStage(0), 900));
    timers.current.push(window.setTimeout(() => setOpenIdx(-1), 1400));
  };

  // Star reveal: a star-shaped window grows from Claire's shoulder.
  const t1 = clamp(p / 0.2);
  const s1 = ease(t1);
  const cx = W / 2 + (536 - 720) * sc;
  const cy = H / 2 + (592 - 418) * sc;
  const r0 = 52 * sc;
  const Rmax = Math.hypot(W, H) * 2.4;
  const R = t1 <= 0 ? 0 : r0 + (Rmax - r0) * Math.pow(s1, 2.2);
  const rot = s1 * 0.7;
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + rot + (i * Math.PI) / 5;
    const rr = i % 2 ? R * 0.45 : R;
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  const starClip = t1 >= 1 ? "none" : `polygon(${pts.map((v) => `${v[0].toFixed(1)}px ${v[1].toFixed(1)}px`).join(",")})`;
  const starPath = `M${pts.map((v) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`).join(" L")} Z`;

  const t2 = clamp((p - 0.24) / 0.44);
  const idx = Math.min(books.length - 1, Math.floor(t2 * books.length));
  const t3 = ease(clamp((p - 0.72) / 0.18));

  const cur = books[idx];
  const oi = openIdx >= 0 ? openIdx : idx;
  const ob = books[oi];
  const bk = POSES[openIdx >= 0 ? stage : 0];
  const isOpen = openIdx >= 0;

  // Thank-you letter: ink spread, the paper ball bounces, the letter unfolds.
  const ti = clamp(q / 0.4);
  const CIRC: [number, number][] = [[640, 0], [620, 0.08], [560, 0.16], [380, 0.1], [440, 0.12], [320, 0.22], [400, 0.26], [360, 0.3], [340, 0.2], [280, 0.34], [340, 0.32], [280, 0.4]];
  const inkR = CIRC.map(([r, start]) => (r * ease(clamp((ti - start) / (1 - start)))).toFixed(1));
  const inkFill = ti >= 1 ? 1 : 0;
  const introOp = (1 - clamp(ti * 4)).toFixed(2);
  const pageOp = clamp((ti - 0.85) / 0.15).toFixed(2);
  const tb = clamp((q - 0.42) / 0.16);
  const tu = clamp((q - 0.6) / 0.24);
  const eu = ease(tu);
  const ballY = (-640 * (1 - bounce(tb))).toFixed(1);
  const ballRot = (tb * 320 + tu * 90).toFixed(1);
  const ballS = (1 + clamp(tu / 0.45) * 0.7).toFixed(3);
  const ballOp = tb <= 0 ? 0 : (1 - clamp(tu / 0.45)).toFixed(2);
  const letOp = clamp(tu / 0.25).toFixed(2);
  const letS = (0.25 + 0.75 * eu).toFixed(3);
  const letRot = (18 - 20 * eu).toFixed(2);
  const jit = (1 - eu) * 32;
  const J: [number, number][] = [[0, 0], [50, -1], [100, 0], [101, 50], [100, 100], [50, 101], [0, 100], [-1, 50]];
  const JIT: [number, number][] = [[1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
  const WOB = [0.9, 0.5, 1, 0.7, 0.85, 0.4, 1, 0.6];
  const letClip = `polygon(${J.map((v, i) => `${(v[0] + JIT[i][0] * jit * WOB[i]).toFixed(1)}% ${(v[1] + JIT[i][1] * jit * WOB[(i + 3) % 8]).toFixed(1)}%`).join(",")})`;

  const experienceItems = (tab === "featured" ? experiences.filter((e) => e.featured) : experiences);

  const goBoard = () => window.scrollTo({ top: (boardRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 64, behavior: "smooth" });
  const goHi = () => window.scrollTo({ top: track2Top + range2 * 0.96, behavior: "smooth" });

  const expX = 100 * (1 - t3);
  const pjX = -100 * t3;

  return (
    <div className="site-scene" style={{ background: PAPER, color: INK, fontFamily: "Inter, system-ui, sans-serif" }}>
      {/* Global nav */}
      <nav className="st-nav" aria-label="Main">
        <button type="button" onClick={() => go(0)} aria-label="Back to top" className="st-star">
          <img src="/design/stickers/s-gold-star.png" alt="" aria-hidden="true" />
        </button>
        <div className="st-links">
          <button type="button" onClick={() => go(0.26)}>work</button>
          <button type="button" onClick={() => go(0.93)}>experience</button>
          <button type="button" onClick={goBoard}>board</button>
          <button type="button" onClick={goHi}>say hi</button>
        </div>
        <a href="/Claire_Zhang_Resume.pdf" target="_blank" rel="noopener" className="st-resume">résumé ↗</a>
      </nav>

      {/* Pinned track: hero → star → shelf → experience */}
      <div ref={trackRef} style={{ position: "relative", height: "760vh" }}>
        <div style={{ position: "sticky", top: 64, height: "calc(100vh - 64px)", overflow: "hidden", background: PAPER }}>
          {/* PAGE 01: HERO */}
          <div style={{ position: "absolute", inset: 0, backgroundColor: PAPER, backgroundImage: GRID, backgroundSize: "30px 30px", opacity: t1 >= 1 ? 0 : 1 }}>
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 1440, height: 836, transform: `translate(-50%, -50%) scale(${sc}) translateY(${(-70 * s1).toFixed(1)}px)` }}>
              <div style={{ position: "absolute", left: "50%", right: "4%", top: 28, display: "flex", justifyContent: "space-between", gap: 20, paddingBottom: 12, borderBottom: `1.5px solid ${INK}`, opacity: (1 - clamp(t1 * 3)).toFixed(2) }}>
                {[["Based in", "Vancouver, BC"], ["Now", "VP Events, UBC PMC"], ["Next", "Arc'teryx, Jan 2027"]].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase" }}>{k}</span>
                    <span style={{ fontFamily: "Fraunces, Georgia, serif", fontStyle: "italic", fontSize: 16, color: COBALT }}>{v}</span>
                  </div>
                ))}
              </div>
              {/* collage (moves faster: parallax) */}
              <div style={{ position: "absolute", left: 0, top: 0, width: 677, height: 816, transform: `translateY(${(-90 * s1).toFixed(1)}px)` }}>
                <img src="/design/textures/crumpled-grid-paper.jpg" alt="" style={{ position: "absolute", left: "14%", top: 40, width: "70%", height: 560, objectFit: "cover", transform: "rotate(-6deg)", boxShadow: "5px 7px 0 rgba(43,36,32,.18)" }} />
                <img src="/design/textures/torn-blue-paper.png" alt="" style={{ position: "absolute", left: "6%", top: 100, width: "82%", height: 660, objectFit: "cover", objectPosition: "50% 0", filter: "drop-shadow(5px 7px 0 rgba(43,36,32,.2))" }} />
                <p style={{ position: "absolute", left: "11%", top: 148, margin: 0, display: "flex", alignItems: "center", gap: 8, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 13, letterSpacing: ".14em", color: PAPER }}>
                  <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#e04a2c" }} />REC 00:20:26
                </p>
                <img src="/design/photos/claire-cutout.png" alt="Claire Zhang" style={{ position: "absolute", left: 81, bottom: 0, height: 660, width: "auto", filter: "drop-shadow(8px 10px 0 rgba(43,36,32,.35))" }} />
                <img src="/design/stickers/w-yellow-dots.png" alt="" style={{ position: "absolute", left: "2%", top: 86, width: 150, height: "auto", transform: "rotate(-12deg)", zIndex: 4 }} />
                <img src="/design/stickers/w-sage-gingham.png" alt="" style={{ position: "absolute", left: "74%", top: 84, width: 150, height: "auto", transform: "rotate(9deg)", zIndex: 4 }} />
                <img src="/design/stickers/a-red-numbers.png" alt="" style={{ position: "absolute", left: "0%", bottom: 60, width: 190, height: "auto", transform: "rotate(-7deg)", zIndex: 4, filter: "drop-shadow(2px 4px 2px rgba(43,36,32,.35))" }} />
                <img src="/design/stickers/s-cherries.png" alt="" style={{ position: "absolute", left: "18%", bottom: 96, width: 72, height: "auto", transform: "rotate(8deg)", zIndex: 5, filter: "drop-shadow(2px 4px 2px rgba(43,36,32,.35))" }} />
                <img src="/design/stickers/s-gold-star.png" alt="" aria-hidden="true" style={{ position: "absolute", left: "82%", top: 300, width: 70, height: "auto", transform: "rotate(14deg)", filter: "drop-shadow(2px 4px 2px rgba(43,36,32,.35))" }} />
              </div>
              {/* text (moves slower) */}
              <div style={{ position: "absolute", left: 707, top: 0, right: 0, height: 816, display: "flex", flexDirection: "column", justifyContent: "center", boxSizing: "border-box", padding: "60px 115px 60px 0", transform: `translateY(${(-25 * s1).toFixed(1)}px)` }}>
                <div style={{ position: "relative", alignSelf: "flex-start", padding: "44px 48px 40px 36px" }}>
                  <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
                  <span style={{ display: "inline-block", background: INK, color: PAPER, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 25, letterSpacing: ".14em", padding: "8px 14px", transform: "rotate(-2deg)" }}>CS @ UBC</span>
                  <h1 style={{ margin: "18px 0 0", fontWeight: 600, lineHeight: 0.86 }}>
                    <span style={{ display: "block", fontFamily: "Fraunces, Georgia, serif", fontSize: 168, textShadow: `7px 7px 0 ${COBALT}` }}>Claire</span>
                    <span style={{ display: "block", marginLeft: 110, fontFamily: "Fraunces, Georgia, serif", fontStyle: "italic", fontSize: 168, textShadow: `7px 7px 0 ${COBALT}` }}>Zhang</span>
                  </h1>
                  <div style={{ display: "flex", alignItems: "center", gap: 18, margin: "34px 0 0 110px" }}>
                    <span style={{ display: "inline-block", padding: "9px 24px", border: `3px solid ${INK}`, borderRadius: 999, background: BUTTER, fontFamily: "Fraunces, Georgia, serif", fontStyle: "italic", fontSize: 25, boxShadow: `4px 4px 0 ${INK}`, transform: "rotate(-2deg)" }}>aspiring PM</span>
                    <span style={{ fontFamily: "Caveat, cursive", fontSize: 26, color: COBALT, transform: "rotate(-4deg)" }}>hi, nice to meet you!</span>
                  </div>
                </div>
                <span style={{ position: "absolute", right: 58, bottom: 40, fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: ".2em" }}>PG. 01</span>
              </div>
            </div>
            <button type="button" onClick={() => go(0.26)} className="scroll-cta">
              <img src="/design/stickers/s-gold-star.png" alt="" aria-hidden="true" />
              <span>Scroll to learn more</span>
              <svg width="26" height="24" viewBox="0 0 24 24" fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v15M5 12l7 7 7-7" /></svg>
            </button>
          </div>

          {/* PAGE 02: PROJECTS, revealed through the star */}
          <div style={{ position: "absolute", inset: 0, backgroundColor: "#efe4cf", backgroundImage: "linear-gradient(rgba(43,36,32,.1) 1px, transparent 1px)", backgroundSize: "100% 32px", clipPath: starClip, transform: `translateX(${pjX.toFixed(2)}%)`, filter: `brightness(${(1 - 0.18 * t3).toFixed(3)})`, visibility: t1 > 0 && t3 < 1 ? "visible" : "hidden" }}>
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 1440, height: 836, transform: `translate(-50%, -50%) scale(${sc})` }}>
              <div style={{ position: "absolute", left: 64, right: 64, top: 22, display: "flex", justifyContent: "space-between", paddingBottom: 8, borderBottom: `1.5px solid ${INK}`, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: ".3em" }}>
                <span>THE PORTFOLIO ISSUE · CLAIRE ZHANG</span><span>PG. 02 — PROJECTS</span>
              </div>
              <div style={{ position: "absolute", left: 64, top: 62 }}>
                <p className="label-box">projects</p>
                <h2 className="section-title">Cool projects <em>I&apos;ve built</em></h2>
              </div>
              <p style={{ position: "absolute", right: 320, top: 128, margin: 0, fontFamily: "Caveat, cursive", fontSize: 26, color: COBALT, transform: "rotate(-4deg)" }}>scroll to browse, click to open →</p>

              {/* bookshelf */}
              <div style={{ position: "absolute", left: 170, top: 192, width: 1100, height: 430, borderRadius: 6, background: "repeating-linear-gradient(90deg, rgba(0,0,0,.07) 0 2px, transparent 2px 11px), linear-gradient(180deg, #7d5133, #5a3721)", boxShadow: "12px 14px 0 rgba(43,36,32,.3), inset 0 2px 0 rgba(255,220,180,.25)" }}>
                <div style={{ position: "absolute", left: 22, right: 22, top: 22, bottom: 38, background: "linear-gradient(180deg, #2c1a10, #3d2517 60%, #2a180e)", boxShadow: "inset 0 22px 30px rgba(0,0,0,.55), inset 0 -8px 14px rgba(0,0,0,.45)" }}>
                  <div style={{ position: "absolute", left: 22, right: 22, bottom: 0, height: 364, display: "flex", alignItems: "flex-end", gap: 4 }}>
                    <div style={{ flex: "0 0 auto", alignSelf: "flex-end", marginRight: 14 }}>
                      <img src="/design/stickers/s-lantern.png" alt="" style={{ display: "block", width: 96, height: "auto", filter: "drop-shadow(2px 4px 2px rgba(43,36,32,.35))" }} />
                    </div>
                    {books.map((b, i) => {
                      const on = i === idx;
                      const dark = b.fg !== INK;
                      const band = dark ? "rgba(245,216,103,.75)" : "rgba(43,36,32,.6)";
                      return (
                        <button
                          key={b.ver}
                          type="button"
                          className="st-book"
                          onClick={() => openBook(i)}
                          aria-label={`Open ${b.title}`}
                          style={{ position: "relative", flex: "0 0 auto", width: b.w, height: b.h, padding: 0, border: "none", borderRadius: "3px 3px 1px 1px", background: `linear-gradient(90deg, rgba(0,0,0,.38) 0, rgba(255,255,255,.2) 13%, rgba(255,255,255,0) 30%, rgba(0,0,0,.06) 70%, rgba(0,0,0,.4) 100%), ${b.bg}`, color: b.fg, transform: `translateY(${on ? -26 : 0}px)`, boxShadow: on ? "0 30px 22px -14px rgba(0,0,0,.7), 0 0 0 2px #f5d867" : "0 6px 8px -4px rgba(0,0,0,.6)", cursor: "pointer", font: "inherit" }}
                        >
                          <span style={{ position: "absolute", left: 6, right: 6, top: 16, height: 3, background: band, boxShadow: `0 6px 0 ${band}` }} />
                          <span style={{ position: "absolute", left: 6, right: 6, bottom: 22, height: 3, background: band, boxShadow: `0 -6px 0 ${band}` }} />
                          <span style={{ position: "absolute", left: 0, right: 0, top: 36, textAlign: "center", fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700 }}>{b.ver}</span>
                          <span style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%) rotate(180deg)", writingMode: "vertical-rl", fontFamily: "Fraunces, Georgia, serif", fontWeight: 600, fontSize: 22, letterSpacing: ".04em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{b.spine}</span>
                          <span style={{ position: "absolute", left: "50%", top: -46, transform: "translateX(-50%) rotate(-4deg)", whiteSpace: "nowrap", fontFamily: "Caveat, cursive", fontSize: 22, color: BUTTER, opacity: on && !isOpen ? 1 : 0, transition: "opacity .3s" }}>open me ↓</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 38, borderRadius: "0 0 6px 6px", background: "linear-gradient(180deg, #9a6a45 0, #7a5032 12%, #5d3922)" }} />
              </div>

              {/* current book strip */}
              <div style={{ position: "absolute", left: 170, right: 170, top: 650, display: "flex", alignItems: "center", gap: 28 }}>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 14, letterSpacing: ".1em", padding: "8px 10px", background: INK, color: PAPER }}>{String(idx + 1).padStart(2, "0")} / {String(books.length).padStart(2, "0")}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 12, letterSpacing: ".16em", textTransform: "uppercase", color: COBALT }}>{cur.ver} · {cur.event}</p>
                  <p style={{ margin: "4px 0 0", fontFamily: "Fraunces, Georgia, serif", fontWeight: 600, fontSize: 34, lineHeight: 1 }}>{cur.title} <em style={{ fontSize: 22, fontWeight: 600, color: "#4a3f38" }}>— {cur.kicker}</em></p>
                </div>
                <button type="button" onClick={() => openBook(idx)} className="open-btn">open the book</button>
              </div>
              <div style={{ position: "absolute", right: 26, bottom: 14, transform: "rotate(10deg)" }}>
                <img src="/design/stickers/s-goldfish.png" alt="Goldfish sticker" style={{ display: "block", width: 120, height: "auto", filter: "drop-shadow(2px 4px 2px rgba(43,36,32,.35))" }} />
              </div>

              {/* 3D open book */}
              <div style={{ position: "absolute", inset: 0, zIndex: 30, visibility: isOpen ? "visible" : "hidden" }}>
                <div onClick={closeBook} style={{ position: "absolute", inset: -400, background: "rgba(43,36,32,.62)", opacity: isOpen && stage > 0 ? 1 : 0, transition: "opacity .5s" }} />
                <div style={{ position: "absolute", left: 120, top: 120, width: 720, height: 600, perspective: 2200, pointerEvents: "none" }}>
                  <div style={{ position: "absolute", left: "50%", top: "50%", width: 300, height: 430, margin: "-215px 0 0 -150px", transformStyle: "preserve-3d", transform: `translate3d(${bk.shift}px, ${bk.ty}px, 0) rotateX(${bk.rx}deg) rotateY(${bk.ry}deg) scale(${bk.sc})`, opacity: bk.op, transition: "transform 1s cubic-bezier(.2,.8,.2,1), opacity .5s" }}>
                    <div style={{ position: "absolute", inset: 0, borderRadius: "2px 6px 6px 2px", background: ob.bg, transform: "translateZ(-40px)", boxShadow: "30px 40px 50px rgba(0,0,0,.45)" }} />
                    {/* right page */}
                    <div style={{ position: "absolute", left: 0, right: 4, top: 6, bottom: 6, transform: "translateZ(-3px)", boxSizing: "border-box", padding: "34px 28px", background: PAPER_LIGHT, backgroundImage: GRID.replace(/rgba\(43,74,160,\.13\)/g, "rgba(43,74,160,.14)"), backgroundSize: "30px 30px", display: "flex", flexDirection: "column", gap: 12, color: INK }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: ".18em", textTransform: "uppercase" }}>From the library of Claire Zhang</span>
                      <span style={{ fontFamily: "Fraunces, Georgia, serif", fontWeight: 600, fontSize: 30, lineHeight: 1 }}>{ob.title}</span>
                      <span style={{ fontFamily: "Fraunces, Georgia, serif", fontStyle: "italic", fontSize: 17, lineHeight: 1.35 }}>“{ob.kicker}”</span>
                      <span style={{ flex: 1 }} />
                      <span style={{ fontFamily: "Caveat, cursive", fontSize: 22, color: COBALT }}>{ob.ver} · {ob.year}</span>
                    </div>
                    {/* hinged cover: the image sits on the inside, the front is the cover */}
                    <div style={{ position: "absolute", inset: 0, transformOrigin: "left center", transformStyle: "preserve-3d", transform: `rotateY(${bk.cover}deg)`, transition: "transform 1.25s cubic-bezier(.35,.7,.2,1)" }}>
                      <div className="book-face front" style={{ background: ob.bg, color: ob.fg }}>
                        <span className="book-rule" />
                        <span style={{ display: "flex", justifyContent: "space-between", fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, letterSpacing: ".16em" }}><span>{ob.ver}</span><span>{ob.year}</span></span>
                        <span style={{ marginTop: 22, fontFamily: "Fraunces, Georgia, serif", fontWeight: 600, fontSize: 38, lineHeight: 0.95 }}>{ob.title}</span>
                        <span style={{ display: "block", marginTop: 18 }}>
                          <img src={ob.img} alt={ob.title} style={{ display: "block", width: "100%", height: 150, objectFit: "cover", border: "2px solid currentColor", boxSizing: "border-box" }} />
                        </span>
                        <span style={{ flex: 1 }} />
                        <span style={{ textAlign: "center", fontSize: 18, letterSpacing: ".3em" }}>★★★</span>
                      </div>
                      <div className="book-face back" style={{ background: PAPER_LIGHT, color: INK }}>
                        <img src={ob.img} alt={ob.title} style={{ display: "block", width: "100%", height: 300, objectFit: "cover", border: "2px solid currentColor", boxSizing: "border-box" }} />
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: ".16em", textTransform: "uppercase", textAlign: "center" }}>fig. 1 · {ob.title}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div style={{ position: "absolute", left: 900, top: 190, width: 420, display: "flex", flexDirection: "column", gap: 14, color: PAPER, opacity: isOpen && stage === 2 ? 1 : 0, transform: `translateY(${isOpen && stage === 2 ? 0 : 20}px)`, transition: "opacity .5s .2s, transform .5s .2s" }}>
                  <p style={{ margin: 0, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 12, letterSpacing: ".16em", textTransform: "uppercase", color: BUTTER }}>{ob.ver} · {ob.event}</p>
                  <h3 style={{ margin: 0, fontFamily: "Fraunces, Georgia, serif", fontWeight: 600, fontSize: 52, lineHeight: 0.95 }}>{ob.title}</h3>
                  <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55 }}>{ob.desc}</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {ob.tags.map((t) => <span key={t} className="tag-pill light">{t}</span>)}
                  </div>
                  <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
                    <a href={`/case-studies/${ob.ver === "v1.3" ? "atlas" : ""}`} className="cta-yellow" style={{ visibility: ob.ver === "v1.3" ? "visible" : "hidden" }}>Read the case study →</a>
                    <button type="button" onClick={closeBook} className="ghost-btn">close ×</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* expanding star outline */}
          <svg width="100%" height="100%" viewBox={`0 0 ${Math.round(W)} ${Math.round(H)}`} preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", visibility: t1 > 0 && t1 < 1 ? "visible" : "hidden" }}>
            <path d={starPath} fill="none" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          </svg>

          {/* PAGE 03: EXPERIENCE (pushes in from the right) */}
          <div style={{ position: "absolute", inset: 0, backgroundColor: "#e7ecf6", backgroundImage: GRID, backgroundSize: "30px 30px", transform: `translateX(${expX.toFixed(2)}%)`, boxShadow: `-18px 0 0 ${INK}, -40px 0 60px rgba(43,36,32,.35)`, visibility: t3 > 0 ? "visible" : "hidden" }}>
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 1440, height: 836, transform: `translate(-50%, -50%) scale(${sc})` }}>
              <div style={{ position: "absolute", left: 64, right: 64, top: 22, display: "flex", justifyContent: "space-between", paddingBottom: 8, borderBottom: `1.5px solid ${INK}`, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: ".3em" }}>
                <span>THE PORTFOLIO ISSUE · CLAIRE ZHANG</span><span>PG. 03 — EXPERIENCE</span>
              </div>
              <img src="/design/stickers/s-goldfish.png" alt="Goldfish sticker" style={{ position: "absolute", left: 30, top: 44, width: 120, height: "auto", transform: "rotate(-12deg)", filter: "drop-shadow(2px 4px 2px rgba(43,36,32,.35))" }} />
              <div style={{ position: "absolute", left: 150, top: 62 }}>
                <p className="label-box">experiences</p>
                <h2 className="section-title big">Places <em>I&apos;ve been</em></h2>
                <p style={{ margin: "10px 0 0", fontSize: 16 }}>Work, leadership and community roles. Hover a card to flip it.</p>
              </div>
              <img src="/design/stickers/w-butterflies.png" alt="" style={{ position: "absolute", right: 150, top: 120, width: 230, height: "auto", transform: "rotate(4deg)" }} />
              <div role="tablist" aria-label="Filter experiences" style={{ position: "absolute", left: 150, top: 238, display: "flex", gap: 10 }}>
                {([["featured", "Featured"], ["all", "All"]] as const).map(([id, label]) => {
                  const on = tab === id;
                  return (
                    <button key={id} type="button" role="tab" aria-selected={on} onClick={() => setTab(id)} style={{ padding: "9px 26px 11px", border: `2px solid ${INK}`, borderBottom: "none", borderRadius: "16px 16px 0 0", background: on ? INK : PAPER_LIGHT, color: on ? PAPER : INK, fontFamily: "Fraunces, Georgia, serif", fontSize: 19, cursor: "pointer" }}>{label}</button>
                  );
                })}
              </div>
              <div style={{ position: "absolute", left: 150, right: 150, top: 284, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", borderTop: `2px solid ${INK}`, borderLeft: `2px solid ${INK}`, background: PAPER }}>
                {experienceItems.map((it) => (
                  <div key={it.org + it.role} className="ex-card" tabIndex={0} style={{ boxSizing: "border-box", padding: "16px 16px 18px", borderRight: `2px solid ${INK}`, borderBottom: `2px solid ${INK}`, display: "flex", flexDirection: "column", gap: 10 }}>
                    <div className="ex-flip" style={{ height: 132 }}>
                      <div className="ex-face" style={{ position: "absolute", inset: 0, boxSizing: "border-box", border: `2.5px solid ${INK}`, borderRadius: 16, background: it.tile, boxShadow: `5px 5px 0 ${INK}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <div style={{ width: "70%", height: "62%", borderRadius: 12, background: PAPER_LIGHT, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, textAlign: "center", padding: "0 8px", boxSizing: "border-box" }}>
                          <span style={{ fontFamily: "Fraunces, Georgia, serif", fontWeight: 600, fontSize: 21, lineHeight: 1 }}>{it.org}</span>
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: ".2em", textTransform: "uppercase" }}>{it.tags[0]}</span>
                        </div>
                        {it.badge && <span style={{ position: "absolute", right: 10, top: 10, padding: "2px 9px", border: `2px solid ${INK}`, borderRadius: 999, background: PAPER_LIGHT, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 11 }}>{it.badge}</span>}
                      </div>
                      <div className="ex-face ex-back" style={{ position: "absolute", inset: 0, boxSizing: "border-box", padding: "14px 16px", border: `2.5px solid ${INK}`, borderRadius: 16, background: PAPER_LIGHT, boxShadow: `5px 5px 0 ${INK}`, display: "flex", alignItems: "center" }}>
                        <p style={{ margin: 0, fontFamily: "Fraunces, Georgia, serif", fontStyle: "italic", fontSize: 15, lineHeight: 1.3 }}>{it.back}</p>
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                      <h3 style={{ margin: 0, fontWeight: 700, fontSize: 15, lineHeight: 1.2 }}>{it.role}</h3>
                      <span style={{ flex: "0 0 auto", fontFamily: "Fraunces, Georgia, serif", fontSize: 13 }}>{it.dates}</span>
                    </div>
                    <p style={{ margin: "-4px 0 0", fontFamily: "Fraunces, Georgia, serif", fontSize: 15 }}>{it.orgFull}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {it.tags.map((t) => <span key={t} className="tag-pill">{t}</span>)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PAGE 04: BOARD */}
      <div ref={boardRef}>
        <Board />
      </div>

      {/* PAGE 05: THANK YOU (ink spread → paper ball → letter) */}
      <div ref={track2Ref} style={{ position: "relative", height: "480vh" }}>
        <div style={{ position: "sticky", top: 64, height: "calc(100vh - 64px)", overflow: "hidden", backgroundColor: PAPER, backgroundImage: GRID, backgroundSize: "30px 30px" }}>
          <p style={{ position: "absolute", left: 0, right: 0, top: "44%", margin: 0, textAlign: "center", fontFamily: "Caveat, cursive", fontSize: 34, color: COBALT, opacity: introOp }}>one last page ↓</p>
          <svg width="100%" height="100%" viewBox="0 0 1440 836" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
            <defs>
              <filter id="cz-goo" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="20" result="b" />
                <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 30 -12" />
              </filter>
            </defs>
            <g filter="url(#cz-goo)" fill={COBALT}>
              {[[120, 760], [1330, 90], [700, 420], [380, 180], [1050, 700], [250, 450], [1200, 420], [600, 800], [900, 120], [60, 60], [1400, 800], [720, 40]].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={inkR[i]} />
              ))}
            </g>
          </svg>
          <div style={{ position: "absolute", inset: 0, background: COBALT, opacity: inkFill }} />
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 1440, height: 836, transform: `translate(-50%, -50%) scale(${sc})` }}>
            <div style={{ position: "absolute", inset: 0, opacity: pageOp }}>
              <div style={{ position: "absolute", left: 64, right: 64, top: 22, display: "flex", justifyContent: "space-between", paddingBottom: 8, borderBottom: "1.5px solid rgba(246,240,228,.6)", fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: ".3em", color: PAPER }}>
                <span>THE PORTFOLIO ISSUE · CLAIRE ZHANG</span><span>PG. 05 — SAY HI</span>
              </div>
              <h2 style={{ position: "absolute", left: 0, right: 0, top: 52, margin: 0, textAlign: "center", fontFamily: "Fraunces, Georgia, serif", fontWeight: 600, fontStyle: "italic", fontSize: 64, color: PAPER, textShadow: `5px 5px 0 ${INK}` }}>thanks for reading</h2>
            </div>
            {/* paper ball */}
            <div style={{ position: "absolute", left: 620, top: 360, width: 200, height: 200, transform: `translateY(${ballY}px) rotate(${ballRot}deg) scale(${ballS})`, opacity: Number(ballOp), filter: "drop-shadow(8px 12px 0 rgba(20,20,40,.35))" }}>
              <div style={{ width: "100%", height: "100%", background: "url(/design/textures/crumpled-grid-paper.jpg) center / 340px auto", clipPath: "polygon(50% 2%, 66% 6%, 80% 12%, 92% 26%, 97% 44%, 95% 60%, 90% 76%, 78% 88%, 62% 96%, 46% 98%, 30% 93%, 16% 83%, 6% 68%, 3% 50%, 7% 32%, 17% 17%, 32% 7%)", boxShadow: "inset -18px -22px 40px rgba(43,36,32,.35), inset 14px 12px 30px rgba(255,255,255,.4)" }} />
            </div>
            {/* letter */}
            <div style={{ position: "absolute", left: 430, top: 150, width: 580, height: 640, transform: `rotate(${letRot}deg) scale(${letS})`, opacity: Number(letOp), clipPath: letClip }}>
              <div style={{ position: "absolute", inset: 0, boxSizing: "border-box", padding: "46px 52px 40px 74px", background: `${PAPER_LIGHT} url(/design/textures/crumpled-grid-paper.jpg) center / cover`, color: INK, fontFamily: "Caveat, cursive", fontSize: 26, lineHeight: "34px", boxShadow: "12px 14px 0 rgba(20,20,40,.35)" }}>
                <p style={{ margin: 0 }}>Hi there,</p>
                <p style={{ margin: "34px 0 0" }}>Thank you for flipping through this little issue of me. The books on the shelf, the photos on the board and the places I&apos;ve been are all pieces of how I like to work: curious, hands-on, and always making something.</p>
                <p style={{ margin: "34px 0 0" }}>I&apos;m a CS student at UBC who wants to build products people genuinely love using. If anything here sparked an idea, a question or a coffee chat, I&apos;d love to hear from you.</p>
                <p style={{ margin: "34px 0 0" }}>See you soon,</p>
                <p style={{ margin: 0, fontSize: 46, color: COBALT }}>Claire ★</p>
                <div style={{ position: "absolute", left: 74, right: 52, bottom: 32, display: "flex", gap: 10, flexWrap: "wrap", fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, lineHeight: 1 }}>
                  <a href="mailto:clairezhang838@gmail.com" className="letter-link solid">email me</a>
                  <a href="https://www.linkedin.com/in/claire-zhang-985410301/" target="_blank" rel="noopener" className="letter-link">LinkedIn ↗</a>
                  <a href="/Claire_Zhang_Resume.pdf" target="_blank" rel="noopener" className="letter-link">résumé ↗</a>
                </div>
              </div>
              <img src="/design/stickers/w-yellow-dots.png" alt="" style={{ position: "absolute", left: 215, top: -22, width: 150, height: "auto", transform: "rotate(-3deg)" }} />
            </div>
          </div>
        </div>
      </div>

      {/* PAGE 06: THE END: credits, games and footer */}
      <Contact />
    </div>
  );
}

