import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lenis } from "../lib/scroll";

// Bookshelf: the shelf slides off to the right as you scroll, and a click
// opens a book. The other books fade, and the open spread shows the cover on
// the left and the notes, on a ripped page, on the right.

gsap.registerPlugin(ScrollTrigger);

const root = document.querySelector<HTMLElement>("[data-bookshelf]");

if (root) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const track = root.querySelector<HTMLElement>("[data-track]");
  const overlay = document.querySelector<HTMLElement>("[data-open]");
  const spread = overlay?.querySelector<HTMLElement>("[data-spread]");
  const closeBtn = overlay?.querySelector<HTMLButtonElement>("[data-close]");
  const books = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-book]"));

  // 1. Scroll: the shelf leaves to the left and the experiences panel comes in
  // from the right. Then the list inside the panel scrolls up, so every card can
  // be read. The sticker of me rides across the screen the whole way.
  const panel = root.querySelector<HTMLElement>("[data-exp-panel]");
  const expScroll = root.querySelector<HTMLElement>("[data-exp-scroll]");
  const pinEl = root.querySelector<HTMLElement>(".shelf-pin");
  const me = root.querySelector<HTMLElement>("[data-me]");
  let timeline: gsap.core.Timeline | null = null;

  const build = () => {
    timeline?.kill();
    timeline = null;
    if (reduceMotion || !track || !panel || !expScroll || !pinEl || !me) return;
    const vh = window.innerHeight;
    // How far the list is taller than the panel: this much extra scroll.
    const overflow = Math.max(0, expScroll.offsetHeight - pinEl.clientHeight);
    root.style.height = `${2 * vh + overflow}px`;
    // The sticker climbs from the bottom right to the top right.
    // Clear of the nav bar at the top.
    const meTravelY = 84 - me.offsetTop;
    timeline = gsap
      .timeline({
        scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
      })
      .to(track, { x: -window.innerWidth * 1.1, ease: "none", duration: 1 }, 0)
      .fromTo(panel, { xPercent: 100 }, { xPercent: 0, ease: "none", duration: 1 }, 0)
      .fromTo(me, { y: 0 }, { y: meTravelY, ease: "none", duration: 1 }, 0)
      .to(expScroll, { y: -overflow, ease: "none", duration: overflow / vh }, 1);
  };

  if (reduceMotion) {
    root.classList.add("is-static");
  } else {
    build();
    window.addEventListener("resize", build);
    document.addEventListener("experiences:filter", build);
  }

  // Me: each click says the next thing, and the bubble only stays for three seconds.
  const meBtn = root.querySelector<HTMLButtonElement>("[data-me-btn]");
  const bubble = root.querySelector<HTMLElement>("[data-bubble]");
  if (meBtn && bubble) {
    const messages: string[] = JSON.parse(meBtn.dataset.messages ?? "[]");
    let index = -1;
    let hideTimer = 0;
    meBtn.addEventListener("click", () => {
      if (messages.length === 0) return;
      index = (index + 1) % messages.length;
      bubble.textContent = messages[index];
      bubble.classList.add("is-on");
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => bubble.classList.remove("is-on"), 3000);
    });
  }

}
