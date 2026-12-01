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

  // 1. Scroll: the books leave to the left while the experiences panel comes in
  // from the right. Both run on the same scroll range.
  const panel = root.querySelector<HTMLElement>("[data-exp-panel]");
  if (reduceMotion) {
    root.classList.add("is-static");
  } else {
    if (track) {
      gsap.to(track, {
        x: () => -window.innerWidth * 1.1,
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
    }
    if (panel) {
      gsap.fromTo(
        panel,
        { xPercent: 100 },
        {
          xPercent: 0,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
          },
        }
      );
    }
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
