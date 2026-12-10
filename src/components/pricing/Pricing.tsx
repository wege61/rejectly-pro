"use client";

import Link from "next/link";
import { useState } from "react";
import styled from "styled-components";
import { useAuth } from "@/hooks/useAuth";
import { PRICING, ROUTES } from "@/lib/constants";
import { cheapest, money, PRICES, type PlanId } from "@/components/marketing/pricing/plans";
import { PublicFoot, PublicShell } from "@/components/public/Public";
import { PRICING_QA } from "./qa";

/*
 * /pricing: one receipt you print. One question, how many jobs you'll apply to, and the
 * receipt works out the cheapest way to pay for it, with the dearer ways struck out.
 * Looking is free (scan, match, letters); a credit pays for one fixed or tailored resume.
 */

const MAX = 60;

interface Way {
  key: string;
  label: string;
  cost: number;
  monthly?: boolean;
  left?: number;
}

function ways(n: number): { all: Way[]; best: Way; plan: PlanId } {
  const singles: Way = { key: "single", label: `${n} × 1 credit`, cost: n * PRICES.single };
  // the cheapest mix of packs and single credits, ignoring Pro
  let mix = { cost: Infinity, packs: 0, singles: 0 };
  for (let packs = 0; packs <= Math.ceil(n / PRICES.packCredits); packs++) {
    const s = Math.max(0, n - packs * PRICES.packCredits);
    const cost = packs * PRICES.pack + s * PRICES.single;
    if (cost < mix.cost) mix = { cost, packs, singles: s };
  }
  const mixLabel = [mix.packs ? `${mix.packs} × ${PRICES.packCredits} credits` : "", mix.singles ? `${mix.singles} × 1 credit` : ""].filter(Boolean).join(" + ");
  const packs: Way = { key: "mix", label: mixLabel, cost: mix.cost, left: mix.packs * PRICES.packCredits + mix.singles - n };
  const pro: Way = { key: "pro", label: "Pro, one month", cost: PRICES.pro, monthly: true };
  const all = [singles, packs, pro].filter((w, i, a) => a.findIndex((x) => x.label === w.label) === i);
  const rec = cheapest(n);
  const best = rec.plan === "pro" ? pro : mix.packs ? packs : singles;
  return { all, best, plan: rec.plan };
}

const s = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function Pricing() {
  const { user } = useAuth();
  const [n, setN] = useState(8);
  const [printed, setPrinted] = useState(0);
  const { all, best, plan } = ways(n);

  const set = (v: number) => {
    setN(Math.max(1, Math.min(MAX, v)));
    setPrinted((p) => p + 1);
  };

  // Billing opens Stripe for the plan, after signing up if needed. One checkout is one item,
  // so a mix of a pack and single credits starts with the pack.
  const buyPlan: PlanId = plan;
  const billing = `${ROUTES.APP.BILLING}?plan=${buyPlan}`;
  const href = user ? billing : `${ROUTES.AUTH.SIGNUP}?redirect=${encodeURIComponent(billing)}`;
  const btn =
    buyPlan === "pro"
      ? `Go Pro · ${money(PRICES.pro)}/mo`
      : buyPlan === "starter"
        ? `Get ${PRICES.packCredits} credits · ${money(PRICES.pack)}`
        : `Buy 1 credit · ${money(PRICES.single)}`;

  const pill = (
    <div className="pb-pane">
      <span className="pb-tx pb-hide-p">
        <b>How many jobs?</b>
        <small>Each one is a tailored resume.</small>
      </span>
      <div className="pb-stp" role="group" aria-label="Jobs you'll apply to">
        <button type="button" aria-label="Fewer jobs" onClick={() => set(n - 1)} disabled={n <= 1}>
          −
        </button>
        <b aria-live="polite">
          {n}
          <small>{n === 1 ? "job" : "jobs"}</small>
        </b>
        <button type="button" aria-label="More jobs" onClick={() => set(n + 1)} disabled={n >= MAX}>
          +
        </button>
      </div>
      <Link className="pb-btn" href={href}>
        {btn}
      </Link>
    </div>
  );

  return (
    <PublicShell current="pricing" pill={pill}>
      <Root>
        <div className="pr-pg">
          <div className="pr-mg">
            <h1>
              Pay for the jobs you <em className="hl">apply</em> to.
            </h1>
            <p className="s">
              Looking is free: the scan, matching and letters. <b>You pay when you tailor a resume to send.</b> Tell us how many, and the
              receipt finds the cheapest way.
            </p>
            <div className="pr-big">
              <b>{money(best.cost)}</b>
              <span>
                {best.monthly ? "a month," : "once,"}
                <br />
                for {s(n, "job", "jobs")}
              </span>
            </div>
            <dl className="pr-qa">
              {PRICING_QA.map((x) => (
                <div key={x.q}>
                  <dt>{x.q}</dt>
                  <dd>{x.a}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="pr-rcw">
            <div className="rc print" key={printed} aria-label={`Receipt for ${s(n, "job", "jobs")}`}>
              <div className="rc-hd">
                <b>
                  Rejectly<i className="pb-dot" aria-hidden="true" />
                </b>
                <span>Your receipt for {s(n, "job", "jobs")}</span>
              </div>
              <div className="rc-lab">Free</div>
              <Row z label="ATS scan, 19 checks" price="$0" />
              <Row z label={`Match ${s(n, "job", "jobs")}`} price="$0" />
              <Row z label={s(n, "cover letter", "cover letters")} price="$0" />
              <hr />
              <div className="rc-lab">Tailor a resume for each</div>
              <Row label={n === 1 ? "Tailored resume" : "Tailored resumes"} price={`× ${n}`} />
              <hr />
              <div className="rc-lab">Cheapest way</div>
              {all.map((w) => (
                <Row key={w.key} pick={w === best} alt={w !== best} label={w.label} price={`${money(w.cost)}${w.monthly ? "/mo" : ""}`} />
              ))}
              {!!best.left && best.left > 0 && <p className="pr-note">{s(best.left, "credit", "credits")} left over. They never expire.</p>}
              {best.monthly && <p className="pr-note">{PRICING.PRO.runsPerPeriod} runs this month. Cancel any time.</p>}
              {best.key === "mix" && best.label.includes("+") && (
                <p className="pr-note">Start with the pack; buy single credits when you need them.</p>
              )}
              {best.key === "single" && n > 1 && <p className="pr-note">Buy one each time you apply.</p>}
              <hr />
              <div className="pr-tot">
                <span>Total</span>
                <b>
                  {money(best.cost)}
                  {best.monthly && <small>/mo</small>}
                </b>
              </div>
              <div className="rc-fine">
                Credits never expire.
                <br />
                Unused packs refunded within 14 days.
                <br />
                Pro cancels at the end of the month.
              </div>
            </div>
          </div>
        </div>
        <div className="pr-foot">
          <PublicFoot />
        </div>
      </Root>
    </PublicShell>
  );
}

function Row({ label, price, z, pick, alt }: { label: string; price: string; z?: boolean; pick?: boolean; alt?: boolean }) {
  return (
    <div className={`rc-r ${z ? "z" : ""} ${pick ? "pick" : ""} ${alt ? "alt" : ""}`}>
      <span>{label}</span>
      <em aria-hidden="true" />
      <b>{price}</b>
    </div>
  );
}

const Root = styled.div`
& .pr-pg { max-width: 1060px; margin: 0 auto; padding: 120px 40px 120px; display: grid; grid-template-columns: 400px 470px; justify-content: space-between; gap: 60px; align-items: start; }
& .pr-mg { position: sticky; top: 120px; }
& h1 { margin: 0; font: 700 60px/1.02 var(--ui); letter-spacing: -.045em; text-wrap: balance; }
& p.s { margin: 18px 0 0; font-size: 17.5px; line-height: 1.55; color: var(--ink-2); }
& p.s b { color: var(--ink); font-weight: 600; }
& .pr-big { margin-top: 40px; display: flex; align-items: baseline; gap: 14px; }
& .pr-big b { font: 700 96px/1 var(--print); letter-spacing: -.06em; }
& .pr-big span { font-size: 17px; line-height: 1.3; color: var(--ink-3); }
& .pr-qa { margin: 40px 0 0; display: grid; gap: 14px; }
& .pr-qa div { border-top: 1px solid var(--line); padding-top: 10px; font-size: 14.5px; line-height: 1.5; }
& .pr-qa dt { font-weight: 600; color: var(--ink); }
& .pr-qa dd { margin: 0; color: var(--ink-3); }
& .rc { padding: 36px 36px 50px; font-size: 14.5px; line-height: 1.8; transform: rotate(-.7deg); }
& .rc .rc-hd b { font-size: 18px; }
& .pr-note { margin: 2px 0 0; font: 400 13.5px/1.4 var(--ui); color: var(--ink-3); }
& .pr-tot { display: flex; justify-content: space-between; align-items: baseline; margin-top: 6px; }
& .pr-tot span { font: 700 16px var(--print); }
& .pr-tot b { font: 700 44px/1 var(--print); letter-spacing: -.04em; }
& .pr-tot small { font: 400 13px var(--print); color: #777; }
& .rc .rc-fine { margin-top: 14px; }
& .pr-foot { padding: 0 40px 200px; }

@media (max-width: 1000px) {
  & .pr-pg { grid-template-columns: minmax(0, 1fr); max-width: 640px; padding: 96px 22px 60px; gap: 16px; }
  & .pr-mg { display: contents; }
  & .pr-rcw { order: 1; margin-top: 14px; }
  & .pr-qa { order: 2; margin-top: 30px; }
  & h1 { font-size: 44px; }
  & .pr-big { margin-top: 24px; }
  & .pr-foot { padding: 0 22px 190px; }
}
@media (max-width: 560px) {
  & .pr-pg { padding: 96px 16px 50px; }
  & h1 { font-size: 38px; }
  & .pr-big b { font-size: 72px; }
  & .rc { padding: 28px 20px 44px; font-size: 13px; }
  & .pr-foot { padding: 0 16px 190px; }
}
`;
