// Cursor trail: small flowers are stamped along the pointer, in the palette of
// the site, and fade away. Desktop with a fine pointer only, and off for
// reduced motion. The loader keeps its own sticker trail.

const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (fine && !reduceMotion) {
  const colours = ["#f08a3c", "#2f5fd0", "#8e2b2b", "#e2483d", "#f2b8c6", "#f5d867", "#9aa67a"];
  const petals = [0, 72, 144, 216, 288]
    .map((deg) => {
      const r = (deg * Math.PI) / 180;
      return `<circle cx="${(Math.cos(r) * 5).toFixed(2)}" cy="${(Math.sin(r) * 5).toFixed(2)}" r="3.1"/>`;
    })
    .join("");

  let last = { x: -100, y: -100 };
  let count = 0;

  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    if (Math.hypot(dx, dy) < 26) return;
    last = { x: event.clientX, y: event.clientY };
    if (count > 60) return; // hard cap on live stamps

    const colour = colours[Math.floor(Math.random() * colours.length)];
    const size = 16 + Math.random() * 12;
    const flower = document.createElement("span");
    flower.className = "flower-stamp";
    flower.setAttribute("aria-hidden", "true");
    flower.style.left = `${event.clientX}px`;
    flower.style.top = `${event.clientY}px`;
    flower.style.width = `${size}px`;
    flower.style.height = `${size}px`;
    flower.style.setProperty("--spin", `${Math.round(Math.random() * 90 - 45)}deg`);
    flower.innerHTML = `<svg viewBox="-9 -9 18 18" width="100%" height="100%"><g fill="${colour}">${petals}</g><circle r="2" fill="#2b2420"/></svg>`;
    document.body.appendChild(flower);
    count++;
    flower.addEventListener("animationend", () => {
      flower.remove();
      count--;
    });
  });
}
