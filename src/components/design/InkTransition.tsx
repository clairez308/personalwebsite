import { useEffect, useRef, useState } from "react";

// The ink between the notes and the credits: cobalt ink spreads across the
// paper, then melts back into the page as the credits come up. Scroll drives it.

const COBALT = "#2b4aa0";
const CIRC: [number, number][] = [[640, 0], [620, 0.08], [560, 0.16], [380, 0.1], [440, 0.12], [320, 0.22], [400, 0.26], [360, 0.3], [340, 0.2], [280, 0.34], [340, 0.32], [280, 0.4]];
const POS: [number, number][] = [[120, 760], [1330, 90], [700, 420], [380, 180], [1050, 700], [250, 450], [1200, 420], [600, 800], [900, 120], [60, 60], [1400, 800], [720, 40]];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function InkTransition() {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const range = el.offsetHeight - window.innerHeight;
      const top = el.getBoundingClientRect().top;
      setP(clamp(-top / Math.max(1, range)));
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  // 0..0.6: the ink spreads. 0.6..0.9: it holds. 0.9..1: it melts into the page.
  const spread = clamp(p / 0.6);
  const fade = clamp((p - 0.9) / 0.1);

  return (
    <div ref={ref} className="ink-track" aria-hidden="true">
      <div className="ink-stage">
        <svg width="100%" height="100%" viewBox="0 0 1440 836" preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0 }}>
          <defs>
            <filter id="ink-goo" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="20" result="b" />
              <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 30 -12" />
            </filter>
          </defs>
          <g filter="url(#ink-goo)" fill={COBALT}>
            {CIRC.map(([r, start], i) => {
              const t = clamp((spread - start) / (1 - start));
              return <circle key={i} cx={POS[i][0]} cy={POS[i][1]} r={r * ease(t)} />;
            })}
          </g>
        </svg>
        <div style={{ position: "absolute", inset: 0, background: COBALT, opacity: spread >= 1 ? 1 - fade : 0 }} />
      </div>
    </div>
  );
}
