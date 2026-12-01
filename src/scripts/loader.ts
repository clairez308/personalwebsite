import { gsap } from "gsap";
import { starPoints } from "../lib/star";

// Loading screen. A sticker trail follows the pointer, and a flip counter runs
// 0 to 100 in the bottom right. Each digit flips on its own clock, so the
// tens and ones never move in the same frame. The screen lifts once the page
// has loaded and a minimum run time has passed, with a hard cap so a slow asset
// can never hold the page. Runs once per session (sessionStorage, try/catch).

const SEEN_KEY = "bj-loader-seen";
const MIN_MS = 2000; // the counter runs at least this long
const MAX_MS = 4000; // and never longer than this
const MAX_TRAIL = 30; // stickers kept on the trail at once

const STICKERS = [
  "coke", "blueberries", "olive", "raspberry", "lighter", "cherries", "sardines-cab",
  "goldfish", "blackberry", "bow", "disco", "sun", "evil-eye", "bombay", "sardines-fish",
  "guest-check", "cherry-basket", "sunglasses", "figs", "heart", "paper", "strawberry",
  "pellegrino", "8ball", "balloon-dog", "bag", "ticket",
];

const el = document.getElementById("loader");
const trailEl = el?.querySelector<HTMLElement>(".loader-trail") ?? null;
const countEl = el?.querySelector<HTMLElement>("[data-count]") ?? null;

if (el && trailEl && countEl) {
  let seen = false;
  try {
    seen = sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {}

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  let done = false;
  const timers: number[] = [];

  const finish = () => {
    if (done) return;
    done = true;
    timers.forEach((t) => window.clearTimeout(t));
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
    document.documentElement.classList.remove("is-loading");

    const hideLoader = () => {
      el.hidden = true;
      trailEl.replaceChildren();
    };

    // Repeat visits in this tab skip the star, and so do reduced-motion visitors.
    if (reduceMotion || seen) {
      gsap.to(el, { autoAlpha: 0, duration: 0.2, onComplete: hideLoader });
      return;
    }

    // The loader ends with a purple star that inflates and fills the screen. The
    // hero behind it is the same pink, so the star hands over to the hero.
    const burst = document.createElement("div");
    burst.className = "star-burst";
    burst.setAttribute("aria-hidden", "true");
    burst.innerHTML = `<svg viewBox="0 0 100 100"><polygon points="${starPoints(50, 50, 48)}" fill="#5b187d" stroke="#2b2420" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
    document.body.appendChild(burst);
    const size = 240;
    const far = Math.hypot(window.innerWidth / 2, window.innerHeight / 2);
    const fillScale = (far / (0.48 * size * 0.4)) * 1.15;
    gsap.set(burst, { xPercent: -50, yPercent: -50, scale: 0 });
    gsap
      .timeline({
        onComplete: () => {
          burst.remove();
          hideLoader();
        },
      })
      .to(burst, { scale: 1, duration: 0.45, ease: "back.out(1.6)" })
      .to(el, { autoAlpha: 0, duration: 0.3, ease: "none" }, "<+0.2")
      .to(burst, { scale: fillScale, duration: 0.9, ease: "power3.in" }, "+=0.15");
  };

  if (seen) {
    finish();
  } else {
    document.documentElement.classList.add("is-loading");
    runCounter();
    if (finePointer && !reduceMotion) setupTrail();
  }

  // --- Flip counter -------------------------------------------------------

  type Digit = {
    value: string;
    el: HTMLElement;
    top: HTMLElement;
    bottom: HTMLElement;
    flapTop: HTMLElement;
    flapBottom: HTMLElement;
    tl?: gsap.core.Timeline;
  };

  const digits: Digit[] = [];

  // Three slots (000 to 100), built once.
  for (let i = 0; i < 3; i++) {
    const d = document.createElement("div");
    d.className = "flip-digit";
    d.innerHTML = `
      <div class="fd-half fd-top"><span class="fd-glyph">0</span></div>
      <div class="fd-half fd-bottom"><span class="fd-glyph">0</span></div>
      <div class="fd-flap fd-flap-top"><span class="fd-glyph">0</span></div>
      <div class="fd-flap fd-flap-bottom"><span class="fd-glyph">0</span></div>
    `;
    countEl.appendChild(d);
    const q = (sel: string) => d.querySelector<HTMLElement>(sel)!;
    digits.push({
      value: "0",
      el: d,
      top: q(".fd-top"),
      bottom: q(".fd-bottom"),
      flapTop: q(".fd-flap-top"),
      flapBottom: q(".fd-flap-bottom"),
    });
  }

  const setGlyphs = (node: HTMLElement, text: string) => {
    const span = node.querySelector<HTMLElement>(".fd-glyph");
    if (span) span.textContent = text;
  };

  const setAll = (d: Digit, top: string, bottom: string, flapTop: string, flapBottom: string) => {
    setGlyphs(d.top, top);
    setGlyphs(d.bottom, bottom);
    setGlyphs(d.flapTop, flapTop);
    setGlyphs(d.flapBottom, flapBottom);
  };

  // Flip one digit. The old top flap folds upward and away, the new bottom
  // rises into place behind it. `delay` staggers the digits against each other.
  const flip = (d: Digit, next: string, delay: number) => {
    const prev = d.value;
    d.value = next;
    d.tl?.kill();
    d.el.classList.remove("is-flipping");

    if (reduceMotion) {
      setAll(d, next, next, next, next);
      return;
    }

    // Until the flip starts, the card still shows the previous digit.
    setAll(d, prev, prev, prev, next);

    const tl = gsap.timeline({
      delay,
      onStart: () => {
        setGlyphs(d.top, next);
        d.el.classList.add("is-flipping");
      },
      onComplete: () => {
        setGlyphs(d.bottom, next);
        d.el.classList.remove("is-flipping");
      },
    });
    tl.fromTo(d.flapTop, { rotateX: 0 }, { rotateX: 90, duration: 0.3, ease: "power2.in" })
      .fromTo(d.flapBottom, { rotateX: -90 }, { rotateX: 0, duration: 0.34, ease: "power2.out" }, ">-0.04");
    d.tl = tl;
  };

  const showValue = (v: number) => {
    const str = String(v).padStart(3, "0");
    digits.forEach((d, i) => {
      const ch = str[i];
      if (ch === d.value) return;
      // Ones lead, tens follow, hundreds last, so they never land together.
      const stagger = (digits.length - 1 - i) * 0.085;
      flip(d, ch, stagger);
    });
  };

  const rand = (min: number, max: number) => min + Math.random() * (max - min);

  // The counter climbs in uneven steps, like real loading, and holds at 92
  // until the page is ready.
  function runCounter() {
    const start = performance.now();
    let value = 0;
    let loaded = document.readyState === "complete";
    window.addEventListener("load", () => {
      loaded = true;
    });

    const step = () => {
      if (done) return;
      const elapsed = performance.now() - start;
      const ready = (loaded && elapsed >= MIN_MS) || elapsed >= MAX_MS;

      if (ready) {
        value = Math.min(100, value + Math.round(rand(4, 9)));
        showValue(value);
        if (value >= 100) {
          timers.push(window.setTimeout(finish, 420));
          return;
        }
        timers.push(window.setTimeout(step, rand(45, 85)));
        return;
      }

      // Hold just under 100 until ready.
      if (value < 92) {
        value = Math.min(92, value + Math.round(rand(1, 4)));
        showValue(value);
      }
      timers.push(window.setTimeout(step, rand(70, 200)));
    };

    timers.push(window.setTimeout(step, 120));
  }

  // --- Sticker trail ------------------------------------------------------

  function setupTrail() {
    const el0 = el as HTMLElement;
    const trailEls: HTMLImageElement[] = [];
    let deck: string[] = [];
    let lastPicked = "";

    // Warm the cache so the first stickers don't pop in late.
    STICKERS.forEach((name) => {
      const pre = new Image();
      pre.src = `/assets/loader/stickers/${name}.png`;
    });

    const nextSticker = () => {
      if (deck.length === 0) {
        deck = [...STICKERS].sort(() => Math.random() - 0.5);
      }
      let name = deck.pop() as string;
      if (name === lastPicked && deck.length) {
        deck.unshift(name);
        name = deck.pop() as string;
      }
      lastPicked = name;
      return name;
    };

    let last: { x: number; y: number } | null = null;

    el0.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const p = { x: event.clientX, y: event.clientY };
      // Spacing scales with the viewport, so the trail reads the same on laptops and large screens.
      const gap = Math.max(56, Math.min(window.innerWidth, window.innerHeight) * 0.07);
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < gap) return;
      last = p;
      spawn(p.x, p.y);
    });

    function spawn(x: number, y: number) {
      const img = document.createElement("img");
      img.className = "trail-sticker";
      img.alt = "";
      img.draggable = false;
      img.src = `/assets/loader/stickers/${nextSticker()}.png`;
      trailEl!.appendChild(img);

      const rotation = rand(-22, 22);
      gsap.set(img, { x, y, xPercent: -50, yPercent: -50, rotation, scale: 0.35, opacity: 0 });
      gsap.to(img, { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(2.2)" });

      trailEls.push(img);
      if (trailEls.length > MAX_TRAIL) {
        const old = trailEls.shift() as HTMLImageElement;
        gsap.to(old, {
          opacity: 0,
          scale: 0.8,
          duration: 0.4,
          ease: "power1.in",
          onComplete: () => old.remove(),
        });
      }
    }
  }
}
