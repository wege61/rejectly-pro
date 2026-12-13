/*
 * The public pages' shared motion: pinned scenes scrubbed by the scroll, layers that drift,
 * and pen and pencil marks drawn around text as it comes into view.
 *
 *   const k = new Kit(root)
 *   k.scene(el, len, fn)   a pinned moment `len` screens long; fn(p) with p in 0..1, smoothed
 *   k.each(fn)             every frame: fn(scrollY, viewportHeight)
 *   k.fit(fn)              on layout (start, fonts loaded, resize)
 *   k.mark(el, kind, o)    a hand-drawn mark inside `el`: circle, under, strike, tick or arrow
 *   [data-k=".2"]          drifts against the scroll; bigger k, more drift
 *   .rise                  rises in once, when it comes into view
 *
 * Everything is found inside `root`, so two pages never share state. stop() undoes it all.
 */

export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const K = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
export const io = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const out = (x: number) => 1 - Math.pow(1 - x, 3);
export const mix = (a: number, b: number, x: number) => a + (b - a) * x;

/* ---------- hand-drawn paths ---------- */
type Pt = [number, number];
function rnd(seed: number) {
  let a = seed * 9301 + 49297;
  return () => {
    a = (a * 1103515245 + 12345) % 2147483648;
    return a / 2147483648;
  };
}
function smooth(pts: Pt[]) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)},${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)},${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

export const rough = {
  /** A ring, the way a pen circles a word: not closed, it overshoots its start. */
  ellipse(cx: number, cy: number, rx: number, ry: number, seed = 3) {
    const r = rnd(seed), a0 = -2.2 + r() * 0.6, turn = Math.PI * 2 * (1.1 + r() * 0.08), n = 28, ph = r() * 6, pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, a = a0 + turn * f, w = 1 + 0.045 * Math.sin(a * 2 + ph) + f * 0.07;
      pts.push([cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w * (1 - f * 0.04)]);
    }
    return smooth(pts);
  },
  line(x1: number, y1: number, x2: number, y2: number, seed = 5, bow = 0.03) {
    const r = rnd(seed), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, b = bow * L * (r() > 0.5 ? 1 : -1);
    return smooth([[x1, y1], [x1 + dx * 0.33 + nx * b, y1 + dy * 0.33 + ny * b], [x1 + dx * 0.7 + nx * b * 0.7, y1 + dy * 0.7 + ny * b * 0.7], [x2, y2]]);
  },
  under(x1: number, x2: number, y: number, seed = 7) {
    const r = rnd(seed);
    return rough.line(x1 - 4, y + 1 + r() * 2, x2 + 6, y - 1 - r() * 2, seed, 0.02);
  },
  strike(x1: number, x2: number, y: number, seed = 11) {
    const r = rnd(seed);
    return rough.line(x1 - 6, y + 3 + r() * 2, x2 + 6, y - 3 - r() * 2, seed, 0.015);
  },
  arrow(x1: number, y1: number, x2: number, y2: number, seed = 1, bend = 0.18) {
    void seed;
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, b = bend * L;
    const cx = (x1 + x2) / 2 + nx * b, cy = (y1 + y2) / 2 + ny * b;
    const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    const tx = x2 - cx, ty = y2 - cy, tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl, h = 11, a1 = 0.5, a2 = -0.42;
    const h1 = [x2 - h * (ux * Math.cos(a1) - uy * Math.sin(a1)), y2 - h * (uy * Math.cos(a1) + ux * Math.sin(a1))];
    const h2 = [x2 - h * (ux * Math.cos(a2) - uy * Math.sin(a2)), y2 - h * (uy * Math.cos(a2) + ux * Math.sin(a2))];
    return `${d} M${h1[0].toFixed(1)} ${h1[1].toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${h2[0].toFixed(1)} ${h2[1].toFixed(1)}`;
  },
  tick(x: number, y: number, s: number) {
    return `M${x} ${y + s * 0.5} Q${x + s * 0.25} ${y + s * 0.72} ${x + s * 0.38} ${y + s} Q${x + s * 0.6} ${y + s * 0.3} ${x + s * 1.1} ${y - s * 0.15}`;
  },
};

export type MarkKind = "circle" | "under" | "strike" | "tick" | "arrow";
export interface MarkOpts {
  pad?: number;
  padY?: number;
  off?: number;
  /** pen (default), pencil, ok or blue */
  cls?: string;
  w?: number;
  /** drawn when the element's top reaches this share of the screen height (default .78) */
  at?: number;
  delay?: number;
  to?: Element | null;
  fx?: number;
  fy?: number;
  tx?: number;
  ty?: number;
  bend?: number;
  seed?: number;
  /** overrides the scroll: return 0..1 */
  when?: () => number;
}
interface Mark {
  el: HTMLElement;
  kind: MarkKind;
  o: MarkOpts;
  seed: number;
  svg?: SVGSVGElement;
  path?: SVGPathElement;
}
interface Scene {
  el: HTMLElement;
  len: number;
  fn: (p: number) => void;
  p: number;
  t: number;
  last: number;
}

const SVGNS = "http://www.w3.org/2000/svg";

export class Kit {
  private scenes: Scene[] = [];
  private hooks: ((y: number, vh: number) => void)[] = [];
  private fits: (() => void)[] = [];
  private marks: Mark[] = [];
  private drift: { el: HTMLElement; k: number; mid: number }[] = [];
  private rises: HTMLElement[] = [];
  private vh = 0;
  private raf = 0;
  private timer = 0;
  private live = false;
  private reduce = false;

  constructor(private root: HTMLElement) {}

  scene(el: HTMLElement | null, len: number, fn: (p: number) => void) {
    if (el) this.scenes.push({ el, len, fn, p: 0, t: 0, last: -1 });
  }
  each(fn: (y: number, vh: number) => void) {
    this.hooks.push(fn);
  }
  fit(fn: () => void) {
    this.fits.push(fn);
    if (this.live) fn();
  }
  mark(el: Element | null, kind: MarkKind, o: MarkOpts = {}) {
    if (!el) return;
    const m: Mark = { el: el as HTMLElement, kind, o, seed: o.seed || this.marks.length * 7 + 3 };
    this.marks.push(m);
    if (this.live) this.layoutMark(m);
  }
  /** Removes the marks drawn inside `el` (when its content is replaced). */
  unmark(el: Element) {
    this.marks = this.marks.filter((m) => {
      if (m.el !== el && !el.contains(m.el)) return true;
      m.svg?.remove();
      return false;
    });
  }

  private layoutMark(m: Mark) {
    const { el, o } = m;
    if (!el.isConnected) return;
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    if (!m.svg || !m.svg.isConnected) {
      m.svg = document.createElementNS(SVGNS, "svg");
      m.svg.setAttribute("class", "mk");
      m.svg.setAttribute("aria-hidden", "true");
      el.appendChild(m.svg);
    }
    const w = el.offsetWidth, h = el.offsetHeight;
    let d = "";
    if (m.kind === "circle") d = rough.ellipse(w / 2, h / 2, w / 2 + (o.pad ?? 12), h / 2 + (o.padY ?? 8), m.seed);
    else if (m.kind === "under") d = rough.under(0, w, h + (o.off ?? 2), m.seed);
    else if (m.kind === "strike") d = rough.strike(0, w, h / 2 + (o.off ?? 0), m.seed);
    else if (m.kind === "tick") d = rough.tick(w + 10, 2, h * 0.8);
    else if (m.kind === "arrow" && o.to) {
      const r = el.getBoundingClientRect(), t = o.to.getBoundingClientRect();
      d = rough.arrow(o.fx ?? w + 6, o.fy ?? h / 2, t.left - r.left + (o.tx ?? -8), t.top - r.top + (o.ty ?? t.height / 2), m.seed, o.bend ?? 0.18);
    }
    m.svg.innerHTML = `<path class="${o.cls || "pen"}" stroke-width="${o.w || 2.4}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${d}"/>`;
    m.path = m.svg.firstChild as SVGPathElement;
  }

  layout = () => {
    this.vh = window.innerHeight;
    this.fits.forEach((f) => f());
    this.scenes.forEach((s) => {
      s.el.style.height = `${(s.len + 1) * this.vh}px`;
      s.last = -1;
    });
    this.drift = Array.from(this.root.querySelectorAll<HTMLElement>("[data-k]")).map((el) => {
      el.style.transform = "none";
      const r = el.getBoundingClientRect();
      return { el, k: Number(el.dataset.k), mid: r.top + window.scrollY + r.height / 2 };
    });
    this.rises = Array.from(this.root.querySelectorAll<HTMLElement>(".rise"));
    this.marks.forEach((m) => this.layoutMark(m));
  };

  private frame = () => {
    const y = window.scrollY, vh = this.vh;
    this.scenes.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      s.t = clamp(-r.top / (s.len * vh), 0, 1);
      s.p += (s.t - s.p) * (this.reduce ? 1 : 0.16);
      if (Math.abs(s.t - s.p) < 0.0003) s.p = s.t;
      if (s.p !== s.last && r.bottom > -vh && r.top < vh * 2) {
        s.fn(s.p);
        s.last = s.p;
      }
    });
    if (!this.reduce) this.drift.forEach((d) => {
      const c = (d.mid - y - vh / 2) / vh;
      d.el.style.transform = `translate3d(0,${(c * d.k * vh * 0.5).toFixed(1)}px,0)`;
    });
    this.rises.forEach((el) => {
      if (!el.classList.contains("in") && el.getBoundingClientRect().top < vh * 0.9) el.classList.add("in");
    });
    this.marks.forEach((m) => {
      if (!m.path) return;
      const r = m.el.getBoundingClientRect(), a = m.o.at ?? 0.78;
      let q = out(clamp((vh * a - r.top) / (vh * 0.22) - (m.o.delay || 0), 0, 1));
      if (m.o.when) q = m.o.when();
      if (this.reduce && !m.o.when) q = r.top < vh ? 1 : 0;
      m.path.style.strokeDashoffset = String(1 - q);
    });
    this.hooks.forEach((h) => h(y, vh));
    this.raf = requestAnimationFrame(this.frame);
  };

  start() {
    if (this.live) return;
    this.live = true;
    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.layout();
    window.addEventListener("resize", this.layout);
    document.fonts?.ready.then(() => this.live && this.layout());
    this.timer = window.setTimeout(() => this.live && this.layout(), 600);
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    this.live = false;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    window.removeEventListener("resize", this.layout);
    this.marks.forEach((m) => m.svg?.remove());
    this.scenes.forEach((s) => (s.el.style.height = ""));
    this.drift.forEach((d) => (d.el.style.transform = ""));
  }
}
