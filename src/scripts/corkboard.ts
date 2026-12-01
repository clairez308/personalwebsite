import { gsap } from "gsap";

// Corkboard and photo booth.
// - Print: one photo per click. It slides out of the slot and falls to the tray.
// - Drag a photo out of the tray and drop it on the board to pin it there.
//   Dropped anywhere else, it goes back to the tray.
// - Anything already on the board can be dragged around.

const board = document.querySelector<HTMLElement>("[data-board]");

if (board) {
  const cork = board.querySelector<HTMLElement>("[data-cork]");
  const printed = board.querySelector<HTMLElement>("[data-printed]");
  const windowEl = board.querySelector<HTMLElement>("[data-booth-window]");
  const printBtn = board.querySelector<HTMLButtonElement>("[data-print]");
  const countEl = board.querySelector<HTMLElement>("[data-print-count]");

  if (cork && printed && windowEl) {
    let z = 10;
    let printCount = 0;
    let busy = false;

    // Drop test: is the pointer over the corkboard?
    const overCork = (x: number, y: number) => {
      const r = cork.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };

    // Drag anything. Items in the booth leave it on pick-up and are pinned to the
    // board when dropped there; otherwise they go back to the tray.
    const makeDraggable = (el: HTMLElement) => {
      el.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        el.setPointerCapture(event.pointerId);
        el.style.zIndex = String(++z);
        el.classList.add("is-dragging");

        const fromBooth = el.parentElement === windowEl;
        const home = { parent: el.parentElement, left: el.style.left, top: el.style.top };
        const rect = el.getBoundingClientRect();
        const grab = { x: event.clientX - rect.left, y: event.clientY - rect.top };

        if (fromBooth) {
          // Lift it out of the booth so it can be dragged over the page.
          document.body.appendChild(el);
          el.style.position = "fixed";
          el.style.left = `${rect.left}px`;
          el.style.top = `${rect.top}px`;
          el.style.margin = "0";
          el.style.transform = "none";
          el.style.zIndex = "9500";
        }

        const move = (ev: PointerEvent) => {
          if (el.style.position === "fixed") {
            el.style.left = `${ev.clientX - grab.x}px`;
            el.style.top = `${ev.clientY - grab.y}px`;
          } else {
            const left = Math.min(Math.max(0, el.offsetLeft + ev.movementX), cork.clientWidth - el.offsetWidth);
            const top = Math.min(Math.max(0, el.offsetTop + ev.movementY), cork.clientHeight - el.offsetHeight);
            el.style.left = `${left}px`;
            el.style.top = `${top}px`;
          }
        };

        const up = (ev: PointerEvent) => {
          el.classList.remove("is-dragging");
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerup", up);
          el.removeEventListener("pointercancel", up);

          if (fromBooth) {
            if (overCork(ev.clientX, ev.clientY)) {
              // Pinned: place it on the board where it was dropped.
              const c = cork.getBoundingClientRect();
              el.style.position = "";
              el.style.margin = "";
              el.style.transform = "";
              el.style.left = `${ev.clientX - c.left - grab.x}px`;
              el.style.top = `${ev.clientY - c.top - grab.y}px`;
              el.style.zIndex = String(++z);
              el.classList.add("pin", "pinned-from-booth");
              el.removeAttribute("data-landed");
              cork.appendChild(el);
            } else {
              // Not on the board: back into the tray.
              el.style.position = "";
              el.style.margin = "";
              el.style.transform = "";
              el.style.left = home.left;
              el.style.top = home.top;
              el.style.zIndex = "";
              home.parent?.appendChild(el);
            }
          }
        };

        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
      });
    };

    cork.querySelectorAll<HTMLElement>("[data-drag]").forEach(makeDraggable);

    // Print: one photo per click. It falls from the slot to the bottom of the tray.
    const sources: string[] = JSON.parse(printBtn?.dataset.sources ?? "[]");

    printBtn?.addEventListener("click", () => {
      if (busy || sources.length === 0) return;
      busy = true;
      printBtn.disabled = true;

      const src = sources[printCount % sources.length];
      printCount++;

      const photo = document.createElement("div");
      photo.className = "strip-photo";
      photo.setAttribute("data-drag", "");
      photo.setAttribute("data-landed", "");
      photo.innerHTML = `<img src="${src}" alt="A photo I printed" draggable="false" />`;
      windowEl.appendChild(photo);
      makeDraggable(photo);

      // Start hidden above the window, slide down to the tray with a little tilt.
      const tilt = Math.round(Math.random() * 6 - 3);
      const landX = Math.round(Math.random() * 16 - 8);
      const photoH = 250; // fixed in CSS, so it is known before the photo has loaded
      const trayY = windowEl.clientHeight - photoH - 14;
      gsap.set(photo, { y: -photoH - 10, rotation: 0, x: landX });
      gsap.to(photo, {
        y: trayY,
        rotation: tilt,
        duration: 1.3,
        ease: "power2.in",
        onComplete: () => {
          // A little settle on landing, then the next print is allowed.
          gsap.fromTo(photo, { y: trayY - 6 }, { y: trayY, duration: 0.3, ease: "bounce.out" });
          busy = false;
          printBtn.disabled = false;
        },
      });
      photo.style.zIndex = String(++z);

      if (countEl) countEl.textContent = `${printCount} printed`;
    });
  }
}
