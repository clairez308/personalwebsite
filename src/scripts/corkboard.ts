// Corkboard: drag anything on the board, and "print" a polaroid per click.
// Each print develops from the film and lands on the board, on top of the rest.

const board = document.querySelector<HTMLElement>("[data-board]");

if (board) {
  const cork = board.querySelector<HTMLElement>("[data-cork]");
  const printed = board.querySelector<HTMLElement>("[data-printed]");
  const printBtn = board.querySelector<HTMLButtonElement>("[data-print]");
  const countEl = board.querySelector<HTMLElement>("[data-print-count]");

  if (cork) {
    let z = 10;

    // Drag: pointer down picks an item up and brings it to the front.
    const makeDraggable = (el: HTMLElement) => {
      el.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        el.setPointerCapture(event.pointerId);
        el.style.zIndex = String(++z);
        el.classList.add("is-dragging");
        const start = { x: event.clientX, y: event.clientY, left: el.offsetLeft, top: el.offsetTop };

        const move = (ev: PointerEvent) => {
          const left = Math.min(Math.max(0, start.left + ev.clientX - start.x), cork.clientWidth - el.offsetWidth);
          const top = Math.min(Math.max(0, start.top + ev.clientY - start.y), cork.clientHeight - el.offsetHeight);
          el.style.left = `${left}px`;
          el.style.top = `${top}px`;
        };
        const up = () => {
          el.classList.remove("is-dragging");
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerup", up);
          el.removeEventListener("pointercancel", up);
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
      });
    };

    cork.querySelectorAll<HTMLElement>("[data-drag]").forEach(makeDraggable);

    // Print: one polaroid per click, cycling through the photos.
    const sources: string[] = JSON.parse(printBtn?.dataset.sources ?? "[]");
    let printCount = 0;

    printBtn?.addEventListener("click", () => {
      if (!printed || sources.length === 0) return;
      const src = sources[printCount % sources.length];
      printCount++;

      const pin = document.createElement("figure");
      pin.className = "pin photo";
      pin.setAttribute("data-drag", "");
      // Land somewhere on the board, away from the film and the edges.
      const left = 30 + Math.random() * Math.max(10, cork.clientWidth - 280);
      const top = 40 + Math.random() * Math.max(10, cork.clientHeight - 320);
      const tilt = Math.round(Math.random() * 10 - 5);
      pin.style.left = `${left}px`;
      pin.style.top = `${top}px`;
      pin.style.setProperty("--r", `${tilt}deg`);
      pin.style.zIndex = String(++z);
      pin.innerHTML = `<span class="washi washi-pink" aria-hidden="true"></span><img src="${src}" alt="A printed photo" draggable="false" /><figcaption>just printed</figcaption>`;
      printed.appendChild(pin);
      makeDraggable(pin);

      if (countEl) countEl.textContent = `${printCount} printed`;
    });
  }
}
