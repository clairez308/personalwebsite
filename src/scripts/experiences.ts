// Experiences: the Featured / All tabs filter the grid. Featured is the default.
// The card flip is CSS (hover, or a tap toggles aria-pressed).

const panel = document.querySelector<HTMLElement>("[data-exp-panel]");

if (panel) {
  const tabs = Array.from(panel.querySelectorAll<HTMLButtonElement>("[data-filter]"));
  const cells = Array.from(panel.querySelectorAll<HTMLElement>("[data-featured]"));

  const apply = (filter: string) => {
    tabs.forEach((tab) => {
      const on = tab.dataset.filter === filter;
      tab.classList.toggle("is-on", on);
      tab.setAttribute("aria-selected", String(on));
    });
    cells.forEach((cell) => {
      cell.hidden = filter === "featured" && cell.dataset.featured !== "true";
    });
    // The shelf needs to know the list is taller or shorter now.
    document.dispatchEvent(new Event("experiences:filter"));
  };

  tabs.forEach((tab) => tab.addEventListener("click", () => apply(tab.dataset.filter ?? "featured")));
  apply("featured");
}
