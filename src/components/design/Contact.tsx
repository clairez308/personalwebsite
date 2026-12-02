import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import "./contact.css";

// Port of design/Contact.dc.html: the credits block with contact links, the
// colouring book (a canvas over the line art, with colours, eraser, brush,
// save and share) and the puzzle (12 jigsaw pieces that snap into place).

const SWATCHES = [
  { hex: "#e04a2c", name: "tomato" },
  { hex: "#2b4aa0", name: "cobalt" },
  { hex: "#9ec3e6", name: "sky" },
  { hex: "#2f5a3a", name: "forest" },
  { hex: "#f5d867", name: "butter" },
  { hex: "#e88fb0", name: "pink" },
];
const PUZZLES = ["/site-art/games/puzzle-hike.jpg", "/site-art/games/puzzle-jumpstart.jpg", "/site-art/games/puzzle-pmc.jpg"];
const LINEART = "/site-art/games/colouring-lineart-hike.png";
const COLS = 4;
const ROWS = 3;
const PW = 120;
const PH = 120;
const MARGIN = 30;
const TRAY = { x: 40, y: 170 }; // the frame the pieces must fill

type Piece = { id: number; r: number; c: number; d: string; tx: number; ty: number; x: number; y: number; rot: number; locked: boolean; z: number };

// The jigsaw outline for one piece, with tabs chosen by the neighbours.
function edge(L: number, s: number, t: number): (number | string)[][] {
  if (!s) return [["L", L, 0]];
  const h = t * s;
  const a = L * 0.36;
  const b = L * 0.64;
  const m = L / 2;
  return [
    ["L", a, 0],
    ["C", a + t * 0.2, -h * 0.25, m - t * 1.1, -h * 1.15, m, -h * 1.15],
    ["C", m + t * 1.1, -h * 1.15, b - t * 0.2, -h * 0.25, b, 0],
    ["L", L, 0],
  ];
}

function piecePath(pw: number, ph: number, m: number, s: number[]): string {
  const t = Math.min(pw, ph) * 0.24;
  const sides: [number, number, number, number, number, number, number, number][] = [
    [m, m, 1, 0, 0, -1, pw, s[0]],
    [m + pw, m, 0, 1, 1, 0, ph, s[1]],
    [m + pw, m + ph, -1, 0, 0, 1, pw, s[2]],
    [m, m + ph, 0, -1, -1, 0, ph, s[3]],
  ];
  let d = `M${m} ${m}`;
  sides.forEach(([sx, sy, dx, dy, nx, ny, L, sg]) => {
    const P = (u: number, v: number): [number, number] => [sx + dx * u - nx * v, sy + dy * u - ny * v];
    edge(L, sg, t).forEach((seg) => {
      if (seg[0] === "L") {
        const p = P(seg[1] as number, seg[2] as number);
        d += ` L${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      } else {
        const p1 = P(seg[1] as number, seg[2] as number);
        const p2 = P(seg[3] as number, seg[4] as number);
        const p3 = P(seg[5] as number, seg[6] as number);
        d += ` C${[p1, p2, p3].map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ")}`;
      }
    });
  });
  return `${d} Z`;
}

function makePuzzle(): Piece[] {
  const hz: number[][] = [];
  const vt: number[][] = [];
  for (let r = 0; r < ROWS; r++) {
    hz[r] = [];
    vt[r] = [];
    for (let c = 0; c < COLS; c++) {
      hz[r][c] = Math.random() < 0.5 ? 1 : -1;
      vt[r][c] = Math.random() < 0.5 ? 1 : -1;
    }
  }
  const pieces: Piece[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const s = [
        r === 0 ? 0 : -hz[r - 1][c],
        c === COLS - 1 ? 0 : vt[r][c],
        r === ROWS - 1 ? 0 : hz[r][c],
        c === 0 ? 0 : -vt[r][c - 1],
      ];
      pieces.push({
        id: r * COLS + c,
        r,
        c,
        d: piecePath(PW, PH, MARGIN, s),
        tx: TRAY.x + c * PW - MARGIN,
        ty: TRAY.y + r * PH - MARGIN,
        x: 560 + Math.random() * 300,
        y: 170 + Math.random() * 400,
        rot: Math.round(Math.random() * 30 - 15),
        locked: false,
        z: 20 + r * COLS + c,
      });
    }
  }
  return pieces;
}

export default function Contact() {
  const [colourOpen, setColourOpen] = useState(false);
  const [puzzleOpen, setPuzzleOpen] = useState(false);
  const [color, setColor] = useState("#2b4aa0");
  const [brush, setBrush] = useState(16);
  const [eraser, setEraser] = useState(false);
  const [shareLabel, setShareLabel] = useState("share");
  const [scale, setScale] = useState(1);
  const [pzIdx, setPzIdx] = useState(0);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [solved, setSolved] = useState(false);
  const [zTop, setZTop] = useState(20);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const painting = useRef(false);
  const last = useRef<[number, number] | null>(null);
  const pzBox = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; dx: number; dy: number; k: number } | null>(null);

  // Fit the modals into the window.
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerWidth - 32) / 1000, (window.innerHeight - 32) / 720));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  const clearCanvas = () => {
    const c = canvasRef.current;
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, c.width, c.height);
  };
  useEffect(() => {
    if (colourOpen) clearCanvas();
  }, [colourOpen]);

  const canvasPoint = (e: ReactPointerEvent<HTMLCanvasElement>): [number, number] => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height];
  };
  const stroke = (from: [number, number], to: [number, number]) => {
    const c = canvasRef.current;
    const g = c?.getContext("2d");
    if (!g) return;
    g.strokeStyle = eraser ? "#ffffff" : color;
    g.lineWidth = brush;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(from[0], from[1]);
    g.lineTo(to[0], to[1]);
    g.stroke();
  };

  const paintDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    painting.current = true;
    const p = canvasPoint(e);
    last.current = p;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    stroke(p, p);
  };
  const paintMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!painting.current || !last.current) return;
    const p = canvasPoint(e);
    stroke(last.current, p);
    last.current = p;
  };
  const paintUp = () => {
    painting.current = false;
  };

  const savePicture = () => {
    const c = canvasRef.current;
    if (!c) return;
    const out = document.createElement("canvas");
    out.width = c.width;
    out.height = c.height;
    const g = out.getContext("2d");
    if (!g) return;
    g.drawImage(c, 0, 0);
    const img = new Image();
    img.onload = () => {
      g.drawImage(img, 0, 0, out.width, out.height);
      const a = document.createElement("a");
      a.href = out.toDataURL("image/png");
      a.download = "claire-colouring.png";
      a.click();
    };
    img.src = LINEART;
  };

  const sharePicture = () => {
    const done = (t: string) => {
      setShareLabel(t);
      window.setTimeout(() => setShareLabel("share"), 1800);
    };
    if (navigator.share) {
      navigator.share({ title: "Claire Zhang", text: "I coloured in Claire's portfolio!", url: location.href }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(location.href).then(() => done("link copied")).catch(() => done("share"));
    }
  };

  // Puzzle.
  const openPuzzle = () => {
    setPieces(makePuzzle());
    setSolved(false);
    setPuzzleOpen(true);
  };
  const closeAll = () => {
    setColourOpen(false);
    setPuzzleOpen(false);
  };
  const nextMemory = () => {
    setPzIdx((i) => (i + 1) % PUZZLES.length);
    setPieces(makePuzzle());
    setSolved(false);
  };

  const pieceDown = (p: Piece) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (p.locked || !pzBox.current) return;
    e.preventDefault();
    const r = pzBox.current.getBoundingClientRect();
    const k = r.width / pzBox.current.offsetWidth;
    drag.current = { id: p.id, dx: (e.clientX - r.left) / k - p.x, dy: (e.clientY - r.top) / k - p.y, k };
    const z = zTop + 1;
    setZTop(z);
    setPieces((list) => list.map((q) => (q.id === p.id ? { ...q, z, rot: 0 } : q)));
  };
  const boxMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !pzBox.current) return;
    const r = pzBox.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / d.k - d.dx;
    const y = (e.clientY - r.top) / d.k - d.dy;
    setPieces((list) => list.map((q) => (q.id === d.id ? { ...q, x, y } : q)));
  };
  const boxUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setPieces((list) => {
      const next = list.map((q) => {
        if (q.id !== d.id) return q;
        if (Math.hypot(q.x - q.tx, q.y - q.ty) < 24) return { ...q, x: q.tx, y: q.ty, locked: true, z: 5 };
        return q;
      });
      setSolved(next.every((q) => q.locked));
      return next;
    });
  };

  const placed = pieces.filter((p) => p.locked).length;

  return (
    <div className="contact">
      {/* Footer: credits, games, and Claire with Mei Mei */}
      <div className="footer-wrap">
        <div className="footer-inner">
          <div className="footer-top">
            <span>THE PORTFOLIO ISSUE · CLAIRE ZHANG</span>
            <span />
          </div>
          <div className="cz-cols">
            <div className="credits">
              <h2 className="roll">Roll <em>credits.</em></h2>
              <p className="credits-blurb">Thanks for reading all the way to the end. I love talking about products, hackathons, events and the small details that make things feel human. If something here made you curious, say hi. I&apos;d love a coffee chat.</p>
              <div className="contact-rows">
                <a className="cz-link" href="mailto:clairezhang838@gmail.com"><span>EMAIL</span><span>clairezhang838@gmail.com</span></a>
                <a className="cz-link" href="https://www.linkedin.com/in/claire-zhang-985410301/" target="_blank" rel="noopener"><span>LINKEDIN</span><span>linkedin.com/in/claire-zhang-985410301 ↗</span></a>
                <a className="cz-link" href="/Claire_Zhang_Resume.pdf" target="_blank" rel="noopener"><span>RÉSUMÉ</span><span>download ↗</span></a>
              </div>
              <p className="play-note">before you go, play some games ↓</p>
              <div className="play-row">
                <button type="button" className="cz-play rot-l" onClick={() => { setColourOpen(true); }}>
                  <img src="/site-art/stickers/s-blue-flower.png" alt="" />
                  <span className="play-text"><span className="play-kicker">ACTIVITY 01</span><span className="play-title">open the colouring book</span></span>
                </button>
                <button type="button" className="cz-play rot-r" onClick={openPuzzle}>
                  <img src="/site-art/stickers/s-green-star.png" alt="" />
                  <span className="play-text"><span className="play-kicker">ACTIVITY 02</span><span className="play-title">piece together a memory</span></span>
                </button>
              </div>
            </div>
            <div className="sway-wrap">
              <div className="sway">
                <img src="/site-art/photos/sticker-claire-meimei.png" alt="Claire with Mei Mei the bunny" />
                <img className="gold-star" src="/site-art/stickers/s-gold-star.png" alt="" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Colouring book */}
      {colourOpen && (
        <div className="modal-backdrop">
          <div className="modal colour" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
            <div className="modal-head">
              <span className="modal-kicker">ACTIVITY 01 · COLOURING BOOK</span>
              <button type="button" className="cz-pill" onClick={closeAll}>close ×</button>
            </div>
            <p className="colour-title">CLAIRE TAKES IN THE VIEW</p>
            <div className="canvas-frame">
              <canvas ref={canvasRef} width={1100} height={619} onPointerDown={paintDown} onPointerMove={paintMove} onPointerUp={paintUp} onPointerLeave={paintUp} />
              <img src={LINEART} alt="Line drawing of Claire on a rock overlooking a lake" />
            </div>
            <div className="colour-tools">
              <div className="tool-grid">
                <button type="button" className="cz-pill" onClick={clearCanvas}>start over</button>
                <button type="button" className="cz-pill" onClick={() => setEraser(!eraser)} style={{ background: eraser ? "#f5d867" : "#fbf8f1" }}>eraser</button>
                <button type="button" className="cz-pill" onClick={savePicture}>save</button>
                <button type="button" className="cz-pill" onClick={sharePicture}>{shareLabel}</button>
              </div>
              <div role="radiogroup" aria-label="Colours" className="swatches">
                {SWATCHES.map((c) => {
                  const on = !eraser && color === c.hex;
                  return (
                    <button key={c.hex} type="button" role="radio" aria-checked={on} aria-label={c.name} className="cz-sw" onClick={() => { setColor(c.hex); setEraser(false); }}
                      style={{ background: c.hex, boxShadow: on ? "0 0 0 3px #ecebe7, 0 0 0 5px #2b2420" : "none" }} />
                  );
                })}
              </div>
              <label className="brush">BRUSH<input type="range" min={4} max={48} value={brush} onChange={(e) => setBrush(+e.target.value)} /></label>
            </div>
          </div>
        </div>
      )}

      {/* Puzzle */}
      {puzzleOpen && (
        <div className="modal-backdrop">
          <div ref={pzBox} className="modal puzzle" style={{ transform: `translate(-50%, -50%) scale(${scale})` }} onPointerMove={boxMove} onPointerUp={boxUp} onPointerCancel={boxUp}>
            <div className="puzzle-top">
              <span className="modal-kicker">ACTIVITY 02 · PUZZLE</span>
              <div className="puzzle-btns">
                <button type="button" className="cz-pill" onClick={() => { setPieces(makePuzzle()); setSolved(false); }}>shuffle</button>
                <button type="button" className="cz-pill" onClick={nextMemory}>next memory</button>
                <button type="button" className="cz-pill" onClick={closeAll}>close ×</button>
              </div>
            </div>
            <p className="puzzle-title">The <em>piece</em> <span>of my life</span></p>
            <p className="puzzle-count">drag the pieces into the frame · {solved ? "all 12 in place" : `${placed} / 12 placed`}</p>
            <div className="puzzle-tray" />
            {pieces.map((p) => (
              <div key={p.id} onPointerDown={pieceDown(p)} className="piece"
                style={{ left: p.x, top: p.y, width: PW + 2 * MARGIN, height: PH + 2 * MARGIN, zIndex: p.z, transform: `rotate(${p.locked ? 0 : p.rot}deg)`, cursor: p.locked ? "default" : "grab", filter: p.locked ? "none" : "drop-shadow(3px 5px 4px rgba(20,24,50,.45))" }}>
                <svg width={PW + 2 * MARGIN} height={PH + 2 * MARGIN} viewBox={`0 0 ${PW + 2 * MARGIN} ${PH + 2 * MARGIN}`} aria-hidden="true">
                  <defs>
                    <clipPath id={`cz-pz-${pzIdx}-${p.id}`}><path d={p.d} /></clipPath>
                  </defs>
                  <image href={PUZZLES[pzIdx]} x={MARGIN - p.c * PW} y={MARGIN - p.r * PH} width={480} height={360} clipPath={`url(#cz-pz-${pzIdx}-${p.id})`} preserveAspectRatio="none" />
                  <path d={p.d} fill="none" stroke="rgba(255,255,255,.75)" strokeWidth={1.5} />
                </svg>
              </div>
            ))}
            {solved && (
              <div className="solved">
                <img src="/site-art/stickers/s-gold-star.png" alt="" style={{ width: 60, transform: "rotate(-12deg)" }} />
                <img src="/site-art/stickers/s-gold-star.png" alt="" style={{ width: 44, transform: "rotate(10deg)" }} />
                <p>you pieced it together!</p>
                <p className="solved-sub">try the next memory ↑</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
