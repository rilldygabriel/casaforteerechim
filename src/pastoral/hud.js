// Elementos vetoriais da ficha. Os anéis externos são decorativos.
const series = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const ring = (r, width, stroke, dash = "", opacity = 1, offset = 0) =>
  '<circle r="' +
  r +
  '" stroke-width="' +
  width +
  '" stroke="' +
  stroke +
  '" stroke-dasharray="' +
  (dash || "none") +
  '" stroke-dashoffset="' +
  offset +
  '" opacity="' +
  opacity +
  '"/>';
const ticks = (r, n, big, small, w, color) =>
  '<g stroke="' +
  color +
  '" stroke-width="' +
  w +
  '">' +
  series(
    n,
    (i) =>
      '<path transform="rotate(' +
      (360 * i) / n +
      ')" d="M0 -' +
      r +
      "v" +
      (i % 6 ? small : big) +
      '"/>',
  ) +
  "</g>";
const ice = "#5deaff",
  light = "#bafaFF",
  blue = "#2584ac",
  gold = "#ffc34e";
export const dial =
  '<svg viewBox="-210 -210 420 420" fill="none" class="dial" aria-hidden="true">' +
  '<g opacity=".55">' +
  ring(198, 0.65, blue, "96 25 2 5 2 5 53 27") +
  ticks(191, 144, 9, 3, 1, ice) +
  "</g>" +
  '<g class="orbit slow">' +
  ring(177, 1, blue) +
  ring(180, 3, ice, "68 26 5 6 5 16 188 50 40 105", 0.87) +
  series(
    4,
    (i) =>
      '<g transform="rotate(' +
      (i * 90 + 22) +
      ')"><path d="M-6 -196L0 -188L6 -196Z" fill="' +
      gold +
      '"/><path d="M-11 -200H11" stroke="' +
      gold +
      '"/></g>',
  ) +
  "</g>" +
  '<g class="orbit reverse">' +
  ring(171, 7, blue, "28 12 73 8 10 13 122 21", 0.55) +
  ring(171, 7, ice, "71 199 11 38 8 211", 0.95) +
  ring(162, 1.2, ice, "286 19 11 5", 0.7) +
  ticks(158, 108, 9, 5, 2.1, blue) +
  ring(155, 5, gold, "3 3 3 3 3 3 3 3 3 3 3 210") +
  "</g>" +
  '<g class="bezel">' +
  ring(146, 1.25, ice, "134 15 24 7 27 23") +
  ring(140, 6, ice, "52 12 5 16 105 67 14 23", 0.8) +
  ring(132, 1.5, light) +
  ring(127, 2, blue) +
  "</g>" +
  '<g stroke="' +
  ice +
  '">' +
  series(
    4,
    (i) =>
      '<g transform="rotate(' +
      90 * i +
      ')"><path d="M-15 -202H15 M-9 -168H9 M0 -205V-176"/><path d="M-5 -165L0 -159L5 -165" stroke-width="2"/></g>',
  ) +
  "</g></svg>";
export function gauge(n, total) {
  const value = Math.round((100 * n) / Math.max(1, total));
  return (
    '<svg viewBox="0 0 60 60" class="gauge" fill="none" aria-hidden="true"><circle stroke="currentColor" stroke-opacity=".17" stroke-width="3" cx="30" cy="30" r="26"/><circle pathLength="100" stroke-dasharray="' +
    value +
    ' 100" stroke-width="3" stroke="currentColor" transform="rotate(-90 30 30)" cx="30" cy="30" r="26"/><circle stroke="currentColor" opacity=".6" stroke-width="2" cx="30" cy="30" r="21" stroke-dasharray="1 3.12"/></svg>'
  );
}
export const traces =
  '<svg class="traces" viewBox="0 0 440 290" preserveAspectRatio="none" fill="none" aria-hidden="true">' +
  series(
    2,
    (i) =>
      '<g transform="' +
      (i ? "translate(440 0) scale(-1 1)" : "") +
      '"><path d="M0 44H48L87 83H132 M5 52H44L77 85 M0 252H51L88 215H124 M0 245H46L68 223M0 146H130" stroke="#3482a0" opacity=".58"/><path class="signal" d="M0 44H48L87 83H132 M0 252H51L88 215H124" stroke="#78edff" stroke-dasharray="22 132"/><circle r="3" cx="48" cy="44" fill="#76e9ff"/><circle r="2" cx="51" cy="252" fill="#ffc143"/><path d="M7 105v37m0 10v36m5-72v16m0 29v16" stroke="#57e5ff" stroke-width="3" stroke-dasharray="1 3"/></g>',
  ) +
  "</svg>";
export const prefers = matchMedia("(prefers-reduced-motion: reduce)");
export function motion() {
  return (
    !prefers.matches && !document.documentElement.classList.contains("still")
  );
}
export function animate(element, frames, duration = 370, delay = 0) {
  if (element && motion())
    return element.animate(frames, {
      duration,
      easing: "cubic-bezier(.16,.77,.26,1)",
      delay,
      fill: "backwards",
    });
}
export function enter() {
  document.querySelectorAll(".metric,.directory,.record").forEach((el, i) =>
    animate(
      el,
      [
        { opacity: 0.3, transform: "translateY(12px)" },
        { opacity: 1, transform: "none" },
      ],
      380,
      i * 45,
    ),
  );
}
export function confirmChoice(row, completed) {
  if (!row || !motion()) return;
  row
    .querySelectorAll(".lit,.yn .chosen")
    .forEach((el, i) =>
      animate(
        el,
        [
          { transform: "scale(.72)" },
          { transform: "scale(1.25)", offset: 0.45 },
          { transform: "scale(1)" },
        ],
        340,
        32 * i,
      ),
    );
  animate(
    row,
    [{ backgroundColor: "#ffbf4024" }, { backgroundColor: "transparent" }],
    650,
  );
  animate(document.querySelector(".progress .done:not(:has(~ .done))"), [
    { opacity: 0.25 },
    { opacity: 1 },
  ]);
  animate(
    document.querySelector(".bezel"),
    [
      { opacity: 0.7 },
      { opacity: 1, transform: "scale(1.06)" },
      { opacity: 1, transform: "scale(1)" },
    ],
    480,
  );
  if (completed)
    animate(
      document.querySelector(".dial"),
      [
        { transform: "rotate(-55deg) scale(.92)" },
        { transform: "rotate(0deg) scale(1)" },
      ],
      750,
    );
}
