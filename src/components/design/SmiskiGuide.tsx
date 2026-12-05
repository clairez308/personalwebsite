// The Smiski sticker. Clicking it drops stickers from the top of the page
// (see scripts/larp.ts).

type Props = { x: number; y: number; size: number; visible: boolean };

export default function SmiskiGuide({ x, y, size, visible }: Props) {
  return (
    <div className="guide" style={{ left: x, top: y, width: size, visibility: visible ? "visible" : "hidden", pointerEvents: visible ? "auto" : "none" }}>
      <button type="button" onClick={() => window.dispatchEvent(new Event("guide:rain"))} aria-label="Drop some stickers" className="guide-btn">
        <img src="/site-art/stickers/smiski-reading.png" alt="" draggable={false} />
      </button>
    </div>
  );
}
