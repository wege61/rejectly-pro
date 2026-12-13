"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { PRICING, ROUTES } from "@/lib/constants";
import { cheapest, money, PRICES, type PlanId } from "@/components/marketing/pricing/plans";
import { PRICING_QA } from "@/components/pricing/qa";
import { clamp, K, out, rough } from "../kit";
import { Foot, useKit } from "../Shell";
import { PricingRoot } from "./Pricing.styles";

/*
 * /pricing: a receipt that prints as you scroll, for 1 job, then 8, then 20, with the cheapest
 * way circled in pen and the dearer ways struck out. The pill sets any number.
 * Looking is free (scan, match, letters); a credit pays for one tailored resume.
 */

const MAX = 60;

interface Way {
  k: "single" | "mix" | "pro";
  label: string;
  cost: number;
  left?: number;
}

function ways(n: number): { list: Way[]; best: Way; plan: PlanId } {
  const single: Way = { k: "single", label: `${n} × 1 credit`, cost: n * PRICES.single };
  let m = { cost: Infinity, packs: 0, singles: 0 };
  for (let packs = 0; packs <= Math.ceil(n / PRICES.packCredits); packs++) {
    const s = Math.max(0, n - packs * PRICES.packCredits);
    const cost = packs * PRICES.pack + s * PRICES.single;
    if (cost < m.cost) m = { cost, packs, singles: s };
  }
  const label = [m.packs ? `${m.packs} × ${PRICES.packCredits} credits` : "", m.singles ? `${m.singles} × 1 credit` : ""].filter(Boolean).join(" + ");
  const mix: Way = { k: "mix", label, cost: m.cost, left: m.packs * PRICES.packCredits + m.singles - n };
  const pro: Way = { k: "pro", label: "Pro, one month", cost: PRICES.pro };
  const list = [single, mix, pro].filter((w, i, a) => a.findIndex((x) => x.label === w.label) === i);
  const rec = cheapest(n);
  const best = rec.plan === "pro" ? pro : m.packs ? mix : single;
  return { list, best, plan: rec.plan };
}

/** The first number of jobs a month at which Pro is the cheapest way. */
const PRO_FROM = (() => {
  for (let n = 1; n <= 200; n++) if (cheapest(n).plan === "pro") return n;
  return 0;
})();

const jobs = (n: number) => (n === 1 ? "job" : "jobs");

function receipt(n: number) {
  const { list, best } = ways(n);
  const mo = (w: Way) => (w.k === "pro" ? "/mo" : "");
  return (
    `<h4>Rejectly</h4><div class="d">Your receipt for ${n} ${jobs(n)}</div><hr>` +
    `<div class="ln free"><span>Free ATS scan, 19 checks</span><span>$0</span></div>` +
    `<div class="ln free"><span>Match ${n} ${jobs(n)}</span><span>$0</span></div>` +
    `<div class="ln free"><span>${n} cover ${n === 1 ? "letter" : "letters"}</span><span>$0</span></div><hr>` +
    `<div class="ln"><span>Tailored ${n === 1 ? "resume" : "resumes"} × ${n}</span><span></span></div>` +
    `<div class="k">Ways to pay</div>` +
    list.map((w) => `<div class="ln opt" data-o="${w.k}"><span>${w.label}</span><span>${money(w.cost)}${mo(w)}</span></div>`).join("") +
    `<hr><div class="ln tot"><span>Total</span><span>${money(best.cost)}${mo(best)}</span></div>` +
    `<div class="fine">Credits never expire. Unused packs refunded within 14 days. Pro cancels at the end of the month.</div>`
  );
}

export function Pricing() {
  const { user } = useAuth();
  const [n, setN] = useState(1);
  const [step, setStep] = useState<(d: number) => void>(() => () => {});
  const { best, plan } = ways(n);

  const ref = useKit((kit, root) => {
    const $ = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
    const rcpt = $("rcpt"), note = $("note"), rw = $("rw");
    let N = 1, manual = false;

    function render(v: number) {
      N = v;
      setN(v);
      const { best: b } = ways(v);
      rcpt.innerHTML = receipt(v);
      // the pen: a ring on the cheapest way, a line through the others
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "mk");
      svg.setAttribute("aria-hidden", "true");
      rcpt.appendChild(svg);
      let d = "";
      rcpt.querySelectorAll<HTMLElement>(".opt").forEach((row, i) => {
        const y = row.offsetTop + row.offsetHeight / 2, w = row.offsetWidth, x0 = row.offsetLeft;
        if (row.dataset.o === b.k) d += `<path class="pen" stroke-width="2.4" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${rough.ellipse(x0 + w / 2, y, w / 2 + 12, row.offsetHeight / 2 + 4, v + i)}"/>`;
        else d += `<path class="pen" stroke-width="2" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${rough.strike(x0, x0 + w, y, v * 3 + i)}"/>`;
      });
      svg.innerHTML = d;
      const bestRow = rcpt.querySelector<HTMLElement>(`[data-o="${b.k}"]`)!;
      note.innerHTML =
        b.k === "pro"
          ? `<b>Pro wins here.</b>From ${PRO_FROM} jobs a month, it’s cheaper.`
          : (b.left ?? 0) > 0
            ? `<b>${b.left} left over.</b>They never expire.`
            : v === 1
              ? "<b>Just one.</b>No pack needed."
              : "<b>The cheapest way.</b>";
      note.style.left = "-206px";
      note.style.top = `${bestRow.offsetTop + 4}px`;
    }
    function draw(q: number) {
      rcpt.querySelectorAll<SVGPathElement>("svg.mk path").forEach((p, i) => (p.style.strokeDashoffset = String(1 - out(clamp(q * 1.6 - i * 0.2, 0, 1)))));
      note.style.opacity = String(K(q, 0.55, 0.8));
    }
    setStep(() => (dd: number) => {
      manual = true;
      render(Math.max(1, Math.min(MAX, N + dd)));
      rcpt.style.setProperty("--show", "100%");
      draw(1);
    });

    // scroll: 1 job, then 8, then 20; each new receipt prints from the slot and the pen marks it
    let lastStep = -1;
    kit.scene($("rc"), 3, (p) => {
      const st = p < 0.34 ? 0 : p < 0.67 ? 1 : 2, seg = [p / 0.34, (p - 0.34) / 0.33, (p - 0.67) / 0.33][st];
      if (st !== lastStep) {
        lastStep = st;
        manual = false;
        render([1, 8, 20][st]);
      }
      if (manual) return;
      rcpt.style.setProperty("--show", `${out(K(seg, 0, 0.45)) * 100}%`);
      draw(K(seg, 0.4, 0.85));
    });
    kit.fit(() => {
      const narrow = window.innerWidth < 1000;
      rw.style.transform = narrow ? `scale(${Math.min(1, (window.innerHeight - 330) / 560, (window.innerWidth - 44) / 460)})` : "none";
    });
    render(1);
  });

  // Billing opens Stripe for the plan, after signing up if needed. One checkout is one item,
  // so a mix of a pack and single credits starts with the pack.
  const billing = `${ROUTES.APP.BILLING}?plan=${plan}`;
  const href = user ? billing : `${ROUTES.AUTH.SIGNUP}?redirect=${encodeURIComponent(billing)}`;
  const btn =
    plan === "pro" ? `Go Pro · ${money(PRICES.pro)}/mo` : plan === "starter" ? `Buy · ${money(PRICES.pack)}` : `Buy · ${money(PRICES.single)}`;

  const pill = (
    <>
      <span className="tx">
        <b>How many jobs?</b>
        <small>Each one is a tailored resume.</small>
      </span>
      <span className="stp" role="group" aria-label="Jobs you'll apply to">
        <button type="button" aria-label="Fewer jobs" onClick={() => step(-1)} disabled={n <= 1}>
          −
        </button>
        <b aria-live="polite">
          {n}
          <small>{jobs(n)}</small>
        </b>
        <button type="button" aria-label="More jobs" onClick={() => step(1)} disabled={n >= MAX}>
          +
        </button>
      </span>
      <Link className="btn" href={href}>
        {btn}
      </Link>
    </>
  );

  return (
    <PricingRoot current="pricing" rootRef={ref} pill={pill}>
      <section className="top wrap">
        <h1 className="h1">Pay for the jobs you apply to.</h1>
        <p className="lede">
          Looking is free: the scan, matching and letters. You pay when you tailor a resume to send. Scroll, or tell the pill how many jobs, and the receipt
          finds the cheapest way.
        </p>
      </section>

      <section className="scene rc" id="rc">
        <div className="stick">
          <div className="stage">
            <div>
              <div className="cnt">
                <b>
                  {n} {jobs(n)}
                </b>
                , tailored and sent
              </div>
              <div className="big">
                {money(best.cost)}
                <small>{best.k === "pro" ? `a month, for ${n} jobs` : `once, for ${n} ${jobs(n)}`}</small>
              </div>
            </div>
            <div className="rw" id="rw">
              <div className="slot" />
              <div className="rcpt" id="rcpt" aria-label={`Receipt for ${n} ${jobs(n)}`} />
              <div className="note" id="note" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      <section className="qs wrap">
        <div data-k=".06">
          <p>{PRICING_QA[0].q}</p>
          <b>Never.</b>
          <span>Use them next month or next year.</span>
        </div>
        <div data-k=".14">
          <p>{PRICING_QA[1].q}</p>
          <b>Untouched packs.</b>
          <span>A pack you haven’t used any credits from, within 14 days of buying it.</span>
        </div>
        <div data-k=".22">
          <p>{PRICING_QA[2].q}</p>
          <b>Not for the scan.</b>
          <span>19 checks, free, no card.</span>
        </div>
      </section>
      <p className="sr">
        Pro is {money(PRICES.pro)} a month for {PRICING.PRO.runsPerPeriod} runs.
      </p>

      <Foot />
    </PricingRoot>
  );
}
