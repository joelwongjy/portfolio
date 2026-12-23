import type { Ctx } from "../../core/types";

const CSS = `
#ui .lens{position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity .25s ease;display:grid;place-items:center}
#ui .lens.on{opacity:1}
#ui .lens i{display:block;aspect-ratio:4/3;height:min(82vh,64vw);border-radius:14px;box-shadow:0 0 0 1.5px #ffffffb0,0 0 0 200vmax #0a0b0e73}
#ui .lens b{position:absolute;inset:0;background:#fff;opacity:0}
#ui .lens.hit b{animation:hit .32s ease-out}
@keyframes hit{0%{opacity:.95}100%{opacity:0}}
#ui .prints{position:absolute;left:calc(24px + env(safe-area-inset-left));bottom:calc(24px + env(safe-area-inset-bottom));display:flex}
#ui .prints a{display:block;width:132px;padding:6px 6px 18px;margin-right:-96px;background:#f6f3ea;border-radius:2px;box-shadow:0 6px 22px #0007;transform:rotate(var(--r));transition:transform .25s ease,opacity .6s ease;animation:print .55s cubic-bezier(.2,.9,.3,1)}
#ui .prints a:hover,#ui .prints a:focus-visible{transform:rotate(0) translateY(-8px) scale(1.06);outline:none}
#ui .prints a.old{opacity:0;pointer-events:none}
#ui .prints a.whole{width:176px;padding:0;background:none}#ui .prints a.whole img{aspect-ratio:auto;border-radius:3px}
#ui .prints img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}
@keyframes print{0%{transform:translate(38vw,-34vh) scale(3.2) rotate(0);opacity:0}30%{opacity:1}100%{transform:rotate(var(--r))}}
#ui .snap{position:absolute;right:calc(24px + env(safe-area-inset-right));bottom:calc(98px + env(safe-area-inset-bottom));width:52px;height:52px;border:0;border-radius:26px;background:#15161a8c;box-shadow:0 0 0 1px #ffffff2e;color:#fff;display:none;place-items:center}
#ui .snap.on{display:grid}
@media (orientation:portrait){#ui .lens i{aspect-ratio:3/4;height:auto;width:86vw}#ui .prints img{aspect-ratio:3/4}#ui .prints a{width:92px}}
@media (prefers-reduced-motion:reduce){#ui .lens,#ui .prints a,#ui .lens.hit b{transition:none;animation:none}}
`;
export const camera = (ctx: Ctx, press: () => void, keep: (blob: Blob, name: string) => void) => {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);
  ctx.ui.insertAdjacentHTML("beforeend", `<div class="lens" aria-hidden="true"><i></i><b></b></div><div class="prints"></div><button class="snap" type="button" aria-label="Phone"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.500 18.600h3"/></svg></button>`);
  const lens = ctx.ui.querySelector<HTMLElement>(".lens")!, frame = lens.querySelector<HTMLElement>("i")!, prints = ctx.ui.querySelector<HTMLElement>(".prints")!, snap = ctx.ui.querySelector<HTMLButtonElement>(".snap")!;
  snap.addEventListener("click", press);
  let want = false, n = 0;
  const develop = () => {
    const { canvas } = ctx, box = frame.getBoundingClientRect(), k = canvas.width / innerWidth, [w, h] = [Math.round(box.width * k), Math.round(box.height * k)], sheet = document.createElement("canvas");
    Object.assign(sheet, { width: w, height: h });
    sheet.getContext("2d")!.drawImage(canvas, box.left * k, box.top * k, w, h, 0, 0, w, h);
    sheet.toBlob((blob) => { if (blob) add(blob); }, "image/jpeg", 0.93);
  };
  const add = (blob: Blob, wide = false) => {
    const a = document.createElement("a"), img = new Image();
    a.href = img.src = URL.createObjectURL(blob);
    a.download = `main-street-${++n}.jpg`;
    keep(blob, a.download);
    a.style.setProperty("--r", `${(((n * 37) % 11) - 5) * 0.9}deg`);
    a.setAttribute("aria-label", "Save this photo");
    a.classList.toggle("whole", wide);
    a.append(img);
    prints.append(a);
    const old = [...prints.children].slice(0, -4) as HTMLAnchorElement[];
    for (const o of old) { URL.revokeObjectURL(o.href); o.remove(); }
    setTimeout(() => a.classList.add("old"), 16000);
    setTimeout(() => { if (a.isConnected) { URL.revokeObjectURL(a.href); a.remove(); } }, 17000);
  };
  return {
    add,
    show(on: boolean) { lens.classList.toggle("on", on); },
    button(on: boolean) { snap.classList.toggle("on", on); },
    take() {
      want = true;
      setTimeout(() => { lens.classList.remove("hit"); void lens.offsetWidth; lens.classList.add("hit"); }, 60);
    },
    shown() { if (want) { want = false; develop(); } },
    get taken() { return n; },
  };
};
