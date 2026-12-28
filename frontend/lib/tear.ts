const TEAR_MS = 750;
const TEETH = 14;

/** Points of a ragged line down the middle, from top to bottom. */
function tearLine(): string[] {
  return Array.from({ length: TEETH + 1 }, (_, i) => {
    const x = 50 + (i % 2 ? 1 : -1) * (1 + Math.random() * 1.5);
    return `${x.toFixed(1)}% ${((i / TEETH) * 100).toFixed(1)}%`;
  });
}

/** Tears a copy of the sheet in two and lets the halves fall. The page underneath can already change. */
export function tearInTwo(sheet: HTMLElement | null) {
  if (!sheet || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const box = sheet.getBoundingClientRect();
  const scrolled = sheet.querySelector(".cm-scroller")?.scrollTop ?? 0;
  const line = tearLine();

  for (const side of [-1, 1]) {
    const half = sheet.cloneNode(true) as HTMLElement;
    half.removeAttribute("data-sheet");
    half.inert = true;
    half.setAttribute("aria-hidden", "true");
    const outer = side < 0 ? ["0% 100%", "0% 0%"] : ["100% 100%", "100% 0%"];
    Object.assign(half.style, {
      position: "fixed",
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      margin: "0",
      zIndex: "50",
      pointerEvents: "none",
      clipPath: `polygon(${[...line, ...outer].join(", ")})`,
    });
    document.body.append(half);
    half.querySelector(".cm-scroller")?.scrollTo(0, scrolled);
    half.animate(
      [
        { transform: "none" },
        { transform: `translate(${side * 24}px, 0) rotate(${side * 2}deg)`, offset: 0.35 },
        { transform: `translate(${side * 90}px, 110vh) rotate(${side * 14}deg)` },
      ],
      { duration: TEAR_MS, easing: "cubic-bezier(0.5, 0, 0.75, 0.6)", fill: "forwards" },
    ).onfinish = () => half.remove();
  }
}
