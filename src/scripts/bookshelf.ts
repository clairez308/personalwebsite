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
    const meTravel = window.innerWidth - me.offsetLeft - me.offsetWidth - 16;
    timeline = gsap
      .timeline({
        scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
      })
      .to(track, { x: -window.innerWidth * 1.1, ease: "none", duration: 1 }, 0)
      .fromTo(panel, { xPercent: 100 }, { xPercent: 0, ease: "none", duration: 1 }, 0)
      .fromTo(me, { x: 0 }, { x: meTravel, ease: "none", duration: 1 + overflow / vh }, 0)
      .to(expScroll, { y: -overflow, ease: "none", duration: overflow / vh }, 1);
  };

  if (reduceMotion) {
    root.classList.add("is-static");
  } else {
    build();
    window.addEventListener("resize", build);
    document.addEventListener("experiences:filter", build);
  }

  // Me: each click says the next thing.
  const meBtn = root.querySelector<HTMLButtonElement>("[data-me-btn]");
  const bubble = root.querySelector<HTMLElement>("[data-bubble]");
  if (meBtn && bubble) {
    const messages: string[] = JSON.parse(meBtn.dataset.messages ?? "[]");
    let index = 0;
    meBtn.addEventListener("click", () => {
      if (messages.length === 0) return;
      index = (index + 1) % messages.length;
      bubble.textContent = messages[index];
    });
  }

  // 2. Open and close.
  let openIndex: number | null = null;

  const open = (index: number) => {
    const tpl = document.getElementById(`book-${index}`) as HTMLTemplateElement | null;
    if (!overlay || !spread || !tpl) return;
    openIndex = index;
    spread.replaceChildren(tpl.content.cloneNode(true));
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("is-on"));
    track?.classList.add("has-open");
    books[index]?.classList.add("is-active");
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    closeBtn?.focus();
  };

  const close = () => {
    if (!overlay || openIndex === null) return;
    overlay.classList.remove("is-on");
    track?.classList.remove("has-open");
    books[openIndex]?.classList.remove("is-active");
    const returnTo = books[openIndex];
    openIndex = null;
    lenis?.start();
    document.documentElement.style.overflow = "";
    window.setTimeout(() => {
      if (openIndex === null) {
        overlay.hidden = true;
        spread?.replaceChildren();
      }
    }, 450);
    returnTo?.focus({ preventScroll: true });
  };

  books.forEach((btn, i) => btn.addEventListener("click", () => open(i)));
  closeBtn?.addEventListener("click", close);
  overlay?.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && openIndex !== null) close();
  });
}
