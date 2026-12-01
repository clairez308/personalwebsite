import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { starPoints } from "../lib/star";

gsap.registerPlugin(ScrollTrigger);

// Hero: the block pins while you scroll. The white zoom star grows, and a
// star-shaped hole opens in the hero through a CSS mask, so the Projects
// section (which sits underneath) shows through as the star zooms in. The
// hole is the same star as the zoom star, so the two always line up.

const hero = document.getElementById("top");
const mask = hero?.querySelector<HTMLElement>("[data-hero-mask]");
const star = hero?.querySelector<HTMLElement>("[data-zoom-star]");

if (hero && mask && star) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    star.hidden = true;
  } else {
    // Mask: an opaque layer minus a star-shaped layer (mask-composite: exclude).
    const starSvg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><polygon points='${starPoints(50, 50, 48)}' fill='black'/></svg>`;
    const starUrl = `url("data:image/svg+xml;utf8,${encodeURIComponent(starSvg)}")`;
    mask.style.setProperty("mask-image", `linear-gradient(#000, #000), ${starUrl}`);
    mask.style.setProperty("-webkit-mask-image", `linear-gradient(#000, #000), ${starUrl}`);
    mask.style.setProperty("mask-repeat", "no-repeat");
    mask.style.setProperty("-webkit-mask-repeat", "no-repeat");
    mask.style.setProperty("mask-composite", "exclude");
    mask.style.setProperty("-webkit-mask-composite", "xor");

    // Geometry, in CSS px. Measured from layout (offsets ignore transforms).
    let cx = 0;
    let cy = 0;
    let size = 0;
    let finalScale = 1;

    const measure = () => {
      size = star.offsetWidth;
      cx = star.offsetLeft + size / 2;
      cy = star.offsetTop + star.offsetHeight / 2;
      // The star's visible radius is 0.48 of its box, and its inner points sit at 0.4 of that.
      // Scale until even the inner valleys clear the farthest viewport corner.
      const corners = [
        [0, 0],
        [window.innerWidth, 0],
        [0, window.innerHeight],
        [window.innerWidth, window.innerHeight],
      ];
      const far = Math.max(...corners.map(([x, y]) => Math.hypot(x - cx, y - cy)));
      finalScale = (far / (0.48 * size * 0.4)) * 1.1;
    };

    // Progress 0..1 drives the star's scale and the hole together.
    const update = (p: number) => {
      const k = Math.pow(finalScale, p);
      const hole = size * k;
      mask.style.setProperty("mask-size", `100% 100%, ${hole}px ${hole}px`);
      mask.style.setProperty("-webkit-mask-size", `100% 100%, ${hole}px ${hole}px`);
      const pos = `0 0, ${cx - hole / 2}px ${cy - hole / 2}px`;
      mask.style.setProperty("mask-position", pos);
      mask.style.setProperty("-webkit-mask-position", pos);
      // The white star fades out as it passes the viewport edge, leaving the window.
      const fade = Math.min(1, Math.max(0, (p - 0.03) / 0.3));
      gsap.set(star, { scale: k, opacity: 1 - fade });
      // Once the hole is open the hero is see-through: let clicks reach what's behind.
      hero.style.pointerEvents = p > 0.98 ? "none" : "";
    };

    measure();
    const state = { p: 0 };
    update(0);

    gsap.to(state, {
      p: 1,
      ease: "none",
      onUpdate: () => update(state.p),
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        end: () => `+=${window.innerHeight}`,
        pin: hero,
        pinSpacing: false,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: () => {
          measure();
          update(state.p);
        },
      },
    });

    // Parallax: photo, sparkles and copy move at three speeds while pinned.
    gsap.utils.toArray<HTMLElement>("[data-depth]", hero).forEach((layer) => {
      const depth = parseFloat(layer.dataset.depth ?? "0");
      gsap.to(layer, {
        y: () => -depth * 160,
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: () => `+=${window.innerHeight}`, scrub: true },
      });
    });
  }
}
