// Type "larp" anywhere on the page and small stickers fall from the top of the
// window. Keys are read from the document, so no input is needed.

const WORD = "larp";
const STICKERS: string[] = [
  "/site-art/stickers/s-blueberries.png", "/site-art/stickers/s-cherries.png", "/site-art/stickers/s-gold-star.png",
  "/site-art/stickers/s-goldfish.png", "/site-art/stickers/s-lantern.png", "/site-art/stickers/s-olive.png",
  "/site-art/stickers/s-popsicle.png", "/site-art/stickers/s-strawberry.png", "/site-art/stickers/s-matcha.png",
  "/site-art/stickers/s-croissant.png",
];

let typed = "";

const rain = () => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  for (let i = 0; i < 28; i++) {
    const img = document.createElement("img");
    img.className = "larp-sticker";
    img.src = STICKERS[Math.floor(Math.random() * STICKERS.length)];
    img.alt = "";
    img.draggable = false;
    const size = 40 + Math.random() * 40;
    img.style.width = `${size}px`;
    img.style.left = `${Math.random() * 100}vw`;
    img.style.setProperty("--spin", `${Math.round(Math.random() * 720 - 360)}deg`);
    img.style.animationDuration = `${2.2 + Math.random() * 1.8}s`;
    img.style.animationDelay = `${Math.random() * 0.8}s`;
    img.addEventListener("animationend", () => img.remove());
    document.body.appendChild(img);
  }
};

window.addEventListener("guide:rain", rain);

document.addEventListener("keydown", (event) => {
  if (event.key.length !== 1 || event.ctrlKey || event.metaKey) return;
  typed = (typed + event.key.toLowerCase()).slice(-WORD.length);
  if (typed === WORD) {
    typed = "";
    rain();
  }
});

// Styles for the falling stickers: they fall from above the viewport.
const style = document.createElement("style");
style.textContent = `
  .larp-sticker {
    position: fixed;
    top: -90px;
    z-index: 9200;
    pointer-events: none;
    animation: larp-fall linear forwards;
  }
  @keyframes larp-fall {
    to {
      transform: translateY(115vh) rotate(var(--spin, 0deg));
    }
  }
`;
document.head.appendChild(style);
