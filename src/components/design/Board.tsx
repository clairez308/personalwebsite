import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import boardItems from "./data/board-items.json";
import libJson from "./data/board-lib.json";
import queueJson from "./data/board-queue.json";
import "./board.css";

// Port of design/Board.dc.html: a corkboard you can rearrange, a drawer of
// washi, pins, paper and stickers, a photo booth that prints one photo at a
// time, and an edit mode with remove and resize handles.

type Lib = Record<string, { src: string; w: number }>;
const LIB = libJson as Lib;
const QUEUE = queueJson as string[];

type StaticItem = { style: Record<string, string>; html: string };
const STATIC = boardItems as StaticItem[];

type Added = {
  id: string;
  kind: "img" | "photo" | "print";
  src: string;
  w: number;
  x: number;
  y: number;
  rot: number;
  z: number;
};

type Ghost = { src: string; w: number; sx: number; sy: number; cx: number; cy: number; moved: boolean };

// Tray groups, in the order the design shows them.
const GROUPS: { label: string; match: (k: string) => boolean; h: number; maxW: number }[] = [
  { label: "WASHI", match: (k) => k.startsWith("w-"), h: 26, maxW: 78 },
  { label: "PINS", match: (k) => k.startsWith("p-") || k.startsWith("c-"), h: 32, maxW: 96 },
  { label: "PAPER", match: (k) => k.startsWith("a-"), h: 32, maxW: 96 },
  { label: "STICKERS", match: (k) => k.startsWith("s-"), h: 34, maxW: 102 },
];

// The extracted styles use CSS property names; React wants camelCase.
const camel = (obj: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => [k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v]));

const PRINT_FRAME: CSSProperties = { position: "absolute", left: 0, top: 0, width: 124, boxSizing: "border-box", padding: "7px 7px 18px", border: "none", background: "#151312", boxShadow: "3px 6px 8px rgba(0,0,0,.45)", cursor: "pointer" };

export default function Board() {
  const [added, setAdded] = useState<Added[]>([]);
  const [edit, setEdit] = useState(false);
  const [printed, setPrinted] = useState(0);
  const [printImg, setPrintImg] = useState("");
  const [strip, setStrip] = useState({ y: -102, rot: 0, drop: 0, tr: "none" });
  const [ghost, setGhost] = useState<Ghost | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  // The board is laid out at the design's 1440px width and scaled down to fit,
  // the same way the projects and experiences scenes scale.
  const fitRef = useRef<HTMLDivElement>(null);
  const designRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ s: 1, h: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const outer = fitRef.current;
      const design = designRef.current;
      if (!outer || !design) return;
      const wide = window.innerWidth >= 900;
      const s = wide ? Math.min(1, outer.clientWidth / 1440) : 1;
      setFit({ s, h: design.offsetHeight * s });
    };
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver !== "undefined" && designRef.current ? new ResizeObserver(measure) : null;
    if (ro && designRef.current) ro.observe(designRef.current);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, []);
  const zRef = useRef(40);
  const uidRef = useRef(0);
  const dragRef = useRef<{ el: HTMLElement; x: number; y: number; tx: number; ty: number; k: number } | null>(null);
  const resizeRef = useRef<{ el: HTMLElement; x: number; y: number; s: number; k: number } | null>(null);
  const timers = useRef<number[]>([]);
  const ghostRef = useRef<Ghost | null>(null);
  ghostRef.current = ghost;

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // Board-to-screen scale (the board can be scaled by its parent).
  const ratio = () => {
    const b = boardRef.current;
    if (!b || !b.offsetWidth) return 1;
    return b.getBoundingClientRect().width / b.offsetWidth;
  };
  const randomSpot = (): [number, number] => {
    const b = boardRef.current;
    const W = b ? b.clientWidth : 900;
    const H = b ? b.clientHeight : 840;
    return [60 + Math.random() * (W - 220), 60 + Math.random() * (H - 200)];
  };
  const addAt = (spec: Omit<Added, "id" | "x" | "y" | "rot" | "z">, x: number, y: number) => {
    const item: Added = { ...spec, id: "a" + ++uidRef.current, x: Math.round(x), y: Math.round(y), rot: Math.round(Math.random() * 24 - 12), z: ++zRef.current };
    setAdded((list) => list.concat([item]));
  };

  // Drag from the tray: a ghost follows the pointer; dropping on the board places it.
  useEffect(() => {
    if (!ghost) return;
    const move = (e: PointerEvent) => {
      const g = ghostRef.current;
      if (!g) return;
      const moved = g.moved || Math.abs(e.clientX - g.sx) + Math.abs(e.clientY - g.sy) > 6;
      setGhost({ ...g, cx: e.clientX, cy: e.clientY, moved });
    };
    const up = (e: PointerEvent) => {
      const g = ghostRef.current;
      setGhost(null);
      if (!g) return;
      const b = boardRef.current;
      if (!g.moved) {
        const [x, y] = randomSpot();
        addAt({ kind: "img", src: g.src, w: g.w }, x, y);
        return;
      }
      if (!b) return;
      const r = b.getBoundingClientRect();
      const k = ratio();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      const off = [g.w / 2, g.w / 4];
      addAt({ kind: "img", src: g.src, w: g.w }, (e.clientX - r.left) / k - 16 - off[0], (e.clientY - r.top) / k - 16 - off[1]);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!ghost]);

  // Board-level pointer handling: grab, resize, remove.
  const onBoardDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const item = target.closest(".cb-item") as HTMLElement | null;
    if (!item) return;
    if (target.closest(".cb-x")) {
      e.stopPropagation();
      item.style.display = "none";
      return;
    }
    if (target.closest(".cb-rs")) {
      e.preventDefault();
      e.stopPropagation();
      resizeRef.current = { el: item, x: e.clientX, y: e.clientY, s: parseFloat(item.dataset.sc || "1"), k: ratio() };
      (target as Element).setPointerCapture?.(e.pointerId);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = { el: item, x: e.clientX, y: e.clientY, tx: parseFloat(item.dataset.tx || "0"), ty: parseFloat(item.dataset.ty || "0"), k: ratio() };
    item.style.zIndex = String(++zRef.current);
    item.style.cursor = "grabbing";
    item.setPointerCapture?.(e.pointerId);
  };
  const onBoardMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = resizeRef.current;
    if (r) {
      const d = (e.clientX - r.x + (e.clientY - r.y)) / r.k;
      const sc = Math.max(0.3, Math.min(3, r.s * (1 + d / 220)));
      r.el.dataset.sc = String(sc);
      r.el.style.scale = String(sc);
      return;
    }
    const drag = dragRef.current;
    if (!drag) return;
    const tx = drag.tx + (e.clientX - drag.x) / drag.k;
    const ty = drag.ty + (e.clientY - drag.y) / drag.k;
    drag.el.dataset.tx = String(tx);
    drag.el.dataset.ty = String(ty);
    drag.el.style.translate = `${tx}px ${ty}px`;
  };
  const onBoardUp = () => {
    resizeRef.current = null;
    if (dragRef.current) {
      dragRef.current.el.style.cursor = "grab";
      dragRef.current = null;
    }
  };

  const onPhotoPicked = (file: File | undefined) => {
    if (!file) return;
    const [x, y] = randomSpot();
    addAt({ kind: "photo", src: URL.createObjectURL(file), w: 180 }, x, y);
  };

  // Photo booth: one print slides out of the slot, then drops and tilts.
  const doPrint = () => {
    const img = QUEUE[printed % QUEUE.length];
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setPrintImg(img);
    setStrip({ y: -102, rot: 0, drop: 0, tr: "none" });
    setPrinted(printed + 1);
    timers.current.push(window.setTimeout(() => setStrip({ y: 0, rot: 0, drop: 0, tr: "transform 2.2s cubic-bezier(.45,.05,.35,1)" }), 60));
    timers.current.push(window.setTimeout(() => setStrip({ y: 0, rot: 4, drop: 22, tr: "transform .6s cubic-bezier(.3,1.5,.5,1)" }), 2350));
  };
  const pinPrint = () => {
    if (!printImg) return;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const [x, y] = randomSpot();
    addAt({ kind: "print", src: printImg, w: 110 }, x, y);
    setPrintImg("");
    setStrip({ y: -102, rot: 0, drop: 0, tr: "none" });
  };

  const trayStart = (src: string, w: number) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setGhost({ src, w, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, moved: false });
  };

  // Copy every item's current position, so it can be saved as the default layout.
  const [copied, setCopied] = useState(false);
  const copyLayout = async () => {
    const cork = boardRef.current;
    if (!cork) return;
    const items = Array.from(cork.children)
      .filter((el) => el.classList.contains("cb-item"))
      .map((el, i) => {
        const h = el as HTMLElement;
        return { index: i, left: h.style.left, top: h.style.top, zIndex: h.style.zIndex, translate: h.style.translate, scale: h.style.scale, display: h.style.display };
      });
    const text = JSON.stringify(items, null, 1);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      console.log(text);
    }
  };

  const printedLabel = printed === 1 ? "1 printed" : `${printed} printed`;

  return (
    <section id="board" className="board" aria-labelledby="board-title">
      <div ref={fitRef} className="board-fit" style={{ height: fit.h || undefined }}>
      <div ref={designRef} className="board-design" style={{ transform: `scale(${fit.s})`, transformOrigin: "top left", width: 1440 }}>
      <div className="board-inner">
        <div className="running-head">
          <span>THE PORTFOLIO ISSUE · CLAIRE ZHANG</span>
          <span>PG. 04 — BOARD</span>
        </div>
        <div className="board-head">
          <div>
            <p className="label-box">board</p>
            <h2 id="board-title" className="board-title">Notes, photos &amp; <em>beyond work</em></h2>
            <p className="board-lede">This is a playspace! I wanted to mimic my own messy journal filled with memories &amp; random thoughts - move things around, add new items, go ham ~</p>
          </div>
        </div>

        <div className="board-layout">
          {/* Photo booth (from your reference) */}
          <aside className="booth">
            <div className="booth-frame">
              <img src="/site-art/textures/photo-booth.png" alt="Photo booth" className="booth-img" />
              <div className="booth-slot">
                {printImg && (
                  <button
                    type="button"
                    onClick={pinPrint}
                    aria-label="Pin this print to the board"
                    style={{ ...PRINT_FRAME, transformOrigin: "50% 0", transform: `translateY(${strip.y}%) rotate(${strip.rot}deg) translateY(${strip.drop}px)`, transition: strip.tr }}
                  >
                    <img src={printImg} alt="Photo booth print" style={{ display: "block", width: 110, height: "auto" }} />
                  </button>
                )}
              </div>
            </div>
            <button type="button" className="print-btn" onClick={doPrint}>print a photo</button>
            <p className="print-count">{printedLabel}</p>
          </aside>

          <div className="board-main">
            {/* Drawer */}
            <div className="drawer">
              {GROUPS.map((g) => {
                const keys = Object.keys(LIB).filter(g.match);
                return (
                  <div key={g.label} className="drawer-row">
                    <span className="drawer-label">{g.label}</span>
                    {keys.map((k) => (
                      <button key={k} type="button" className="cb-tray" aria-label={`Add ${k}`} onPointerDown={trayStart(LIB[k].src, LIB[k].w)}>
                        <img src={LIB[k].src} alt="" draggable={false} style={{ display: "block", height: g.h, width: "auto", maxWidth: g.maxW, objectFit: "contain", pointerEvents: "none" }} />
                      </button>
                    ))}
                  </div>
                );
              })}
              <div className="drawer-actions">
                <label className="photo-btn">
                  + photo
                  <input type="file" accept="image/*" onChange={(e) => { onPhotoPicked(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                {edit && (
                  <button type="button" className="edit-btn" onClick={copyLayout}>{copied ? "copied" : "copy layout"}</button>
                )}
                <button type="button" className="edit-btn" aria-pressed={edit} onClick={() => setEdit(!edit)}
                  style={{ background: edit ? "#2b2420" : "#fbf8f1", color: edit ? "#f6f0e4" : "#2b2420" }}>
                  {edit ? "done" : "edit board"}
                </button>
              </div>
            </div>

            {/* Corkboard */}
            <div
              ref={boardRef}
              className={`cb ${edit ? "cb-edit" : ""}`}
              onPointerDown={onBoardDown}
              onPointerMove={onBoardMove}
              onPointerUp={onBoardUp}
              onPointerCancel={onBoardUp}
            >
              {STATIC.map((it, i) => {
                // The saved move and scale: the drag and resize handlers read them back.
                const [tx, ty] = (it.style.translate ?? "0px 0px").split(" ").map((v) => parseFloat(v) || 0);
                const sc = it.style.scale ?? "1";
                return (
                  <div
                    key={i}
                    className="cb-item"
                    data-tx={tx}
                    data-ty={ty}
                    data-sc={sc}
                    style={{ ...camel(it.style), cursor: "grab", userSelect: "none", touchAction: "none" } as CSSProperties}
                    dangerouslySetInnerHTML={{ __html: it.html }}
                  />
                );
              })}
              {added.map((it) => (
                <div
                  key={it.id}
                  className="cb-item"
                  data-sc="1"
                  style={{ position: "absolute", left: it.x, top: it.y, zIndex: it.z, transform: `rotate(${it.rot}deg)`, cursor: "grab", userSelect: "none", touchAction: "none" }}
                >
                  {it.kind === "photo" && (
                    <div className="frame-photo">
                      <img src={it.src} alt="A photo I added" draggable={false} />
                    </div>
                  )}
                  {it.kind === "print" && (
                    <div className="frame-print">
                      <img src={it.src} alt="A photo booth print" draggable={false} />
                    </div>
                  )}
                  {it.kind === "img" && <img src={it.src} alt="" draggable={false} style={{ display: "block", width: it.w, height: "auto", pointerEvents: "none", filter: "drop-shadow(2px 4px 2px rgba(43,36,32,.35))" }} />}
                  <button type="button" className="cb-x" aria-label="Remove from board" onClick={(e) => { e.stopPropagation(); setAdded((l) => l.filter((x) => x.id !== it.id)); }}>×</button>
                  <span className="cb-rs" aria-hidden="true" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      </div>
      </div>

      {ghost && (
        <div style={{ position: "fixed", left: ghost.cx, top: ghost.cy, zIndex: 999, transform: "translate(-50%, -50%) rotate(-6deg)", pointerEvents: "none", opacity: 0.85 }}>
          <img src={ghost.src} alt="" style={{ display: "block", width: ghost.w, height: "auto" }} />
        </div>
      )}
    </section>
  );
}
