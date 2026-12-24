/** One quiet line at the foot of the picture. No points, no praise: only what is owed. */
export const caption = (ui: HTMLElement) => {
  const p = document.createElement("p"), style = document.createElement("style"); let n = 0, off: ReturnType<typeof setTimeout> | undefined;
  style.textContent = ".owed{position:absolute;right:var(--right);bottom:var(--foot);font-weight:600;opacity:0;transform:translateY(5px);transition:opacity .45s ease,transform .45s ease;font-variant-numeric:tabular-nums}.owed.on{opacity:1;transform:none}@media (max-width:640px){.owed{font-size:14px}}";
  p.className = "owed"; p.setAttribute("role", "status"); document.head.append(style); ui.append(p);
  return {
    get count() { return n; },
    owe() { n++; clearTimeout(off); const say = () => { p.textContent = n === 1 ? "1 apology owed" : `${n} apologies owed`; p.classList.add("on"); }; off = setTimeout(() => { say(); off = setTimeout(() => p.classList.remove("on"), 5200); }, 650); },
    reset() { n = 0; clearTimeout(off); p.classList.remove("on"); },
  };
};
