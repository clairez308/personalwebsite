import { useEffect, useRef, useState } from "react";

// The Smiski sticker. Click it: a speech bubble says the next thing for three
// seconds, and stickers fall from the top of the page (see scripts/larp.ts).
const MESSAGES = ["click a book to read!", "thanks for popping by", 'try typing "larp"'];

type Props = { x: number; y: number; size: number; visible: boolean };

export default function SmiskiGuide({ x, y, size, visible }: Props) {
  const [index, setIndex] = useState(-1);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const click = () => {
    setIndex((index + 1) % MESSAGES.length);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIndex(-1), 3000);
    window.dispatchEvent(new Event("guide:rain"));
  };

  return (
    <div className="guide" style={{ left: x, top: y, width: size, visibility: visible ? "visible" : "hidden", pointerEvents: visible ? "auto" : "none" }}>
      {index >= 0 && <div role="status" className="guide-bubble">{MESSAGES[index]}</div>}
      <button type="button" onClick={click} aria-label="Say something" className="guide-btn">
        <img src="/site-art/stickers/smiski-reading.png" alt="" draggable={false} />
      </button>
    </div>
  );
}
