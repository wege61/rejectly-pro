"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCredits } from "@/contexts/CreditsContext";
import { deleteUserAccount, updatePassword, updateProfile } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { PRICING, ROUTES } from "@/lib/constants";
import { FIXED_SUFFIX } from "@/lib/match/resumeText";
import type { Asks } from "@/lib/match/asks";
import { Shell } from "./Shell";
import { jobLabel } from "./jobData";
import { useDeskFit } from "./MatchingView";

/*
 * Account: the whole account is one receipt. You at the top; what you bought; where every
 * credit went, and what was free; the total, what's left. Our promises are printed on it.
 * Below the dashed line, the stub: tear it off to delete the account. Buying happens in the
 * pill, the price always on the button.
 */

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const longDay = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const REFUND_DAYS = 14;
const USED_SHOWN = 8;

interface Payment {
  id: string;
  at: string;
  cents: number;
  credits: number | null;
  what: string;
}
interface Run {
  at: string;
  what: string;
}
interface Ledger {
  bought: Payment[];
  runs: Run[];
  matches: number;
  letters: number;
  resumes: number;
  jobs: number;
  sub: { end: string | null } | null;
}

function pack(cents: number, credits: number | null): { what: string; credits: number | null } {
  if (credits && credits > 0) return { what: `${credits} ${credits === 1 ? "credit" : "credits"}`, credits };
  if (cents === PRICING.SINGLE.priceInCents) return { what: "1 credit", credits: 1 };
  if (cents === PRICING.STARTER.priceInCents) return { what: "10 credits", credits: 10 };
  if (cents === PRICING.PRO.priceInCents) return { what: "Pro, a month", credits: null };
  if (cents === 0) return { what: "With a code", credits: null };
  return { what: "Payment", credits: null };
}

function useLedger(n: number) {
  const { user } = useAuth();
  const [data, setData] = useState<Ledger | null>(null);
  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    let live = true;
    (async () => {
      const [pay, tailored, fixed, reports, letters, cvs, jobs, sub] = await Promise.all([
        supabase.from("payments").select("id, created_at, amount_cents, credits_added, status").eq("user_id", user.id).eq("status", "success").order("created_at", { ascending: true }),
        supabase.from("reports").select("created_at, job_ids, asks:score_breakdown->asks").eq("user_id", user.id).eq("pro", true).order("created_at", { ascending: false }).limit(200),
        supabase.from("optimized_cvs").select("created_at").eq("user_id", user.id).eq("source", "ats-optimizer").order("created_at", { ascending: false }).limit(200),
        supabase.from("reports").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("cover_letters").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("documents").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("type", "cv").not("title", "like", `%${FIXED_SUFFIX}`),
        supabase.from("documents").select("id, title").eq("user_id", user.id).eq("type", "job").limit(500),
        supabase.from("subscriptions").select("status, current_period_end").eq("user_id", user.id).eq("status", "active").maybeSingle(),
      ]);
      const titleOf = new Map((jobs.data || []).map((j) => [j.id as string, j.title as string]));
      const runs: Run[] = [
        ...(tailored.data || []).map((r) => {
          const { company, role } = jobLabel(r.asks as Asks | null, titleOf.get((r.job_ids as string[])?.[0]) || "");
          return { at: r.created_at as string, what: `Tailored · ${company || role || "a job"}` };
        }),
        ...(fixed.data || []).map((f) => ({ at: f.created_at as string, what: "Fixed your resume" })),
      ].sort((a, b) => b.at.localeCompare(a.at));
      const bought = (pay.data || []).map((p) => {
        const k = pack(p.amount_cents ?? 0, p.credits_added);
        return { id: p.id, at: p.created_at, cents: p.amount_cents ?? 0, credits: k.credits, what: k.what };
      });
      const end = sub.data?.current_period_end ?? null;
      if (live)
        setData({
          bought,
          runs,
          matches: reports.count ?? 0,
          letters: letters.count ?? 0,
          resumes: cvs.count ?? 0,
          jobs: jobs.data?.length ?? 0,
          sub: sub.data && (!end || new Date(end) >= new Date()) ? { end } : null,
        });
    })();
    return () => {
      live = false;
    };
  }, [user, n]);
  return data;
}

type Pane = "" | "pay" | "refund" | "del";

export function Account() {
  const { user } = useAuth();
  const { credits, refreshCredits } = useCredits();
  const { narrow } = useDeskFit();
  const [n, setN] = useState(0);
  const ledger = useLedger(n);
  const [pane, setPane] = useState<Pane>("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [added, setAdded] = useState<"" | "waiting" | "done" | "cancelled">("");
  const [edit, setEdit] = useState<"" | "name" | "pw">("");
  const [name, setName] = useState("");
  const [pw, setPw] = useState({ now: "", next: "" });
  const [said, setSaid] = useState("");
  const pillRef = useRef<HTMLDivElement>(null);

  const myName = (user?.user_metadata?.name as string) || "";
  const provider = (user?.app_metadata?.provider as string) || "email";
  const pro = credits.hasSubscription;
  const left = credits.credits;

  /* Stripe checkout: the price is on the button; the page goes to Stripe and comes back here */
  const checkout = useCallback(async (plan: (typeof PRICING)[keyof typeof PRICING]) => {
    const mode = plan.type === "subscription" ? "subscription" : "payment";
    setBusy(plan.id);
    setError("");
    track("begin_checkout", { price_id: plan.priceId, mode });
    try {
      const back = `${window.location.origin}${ROUTES.APP.ACCOUNT}`;
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId: plan.priceId, mode, successUrl: `${back}?payment=success`, cancelUrl: `${back}?payment=cancelled` }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) throw new Error(body.error || "The payment page didn't open.");
      window.location.href = body.url;
    } catch (e) {
      setBusy("");
      setError(e instanceof Error ? e.message : "The payment page didn't open.");
    }
  }, []);

  const portal = useCallback(async () => {
    setBusy("portal");
    setError("");
    const res = await fetch("/api/stripe/portal", { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.url) {
      setBusy("");
      return setError(body.error || "Stripe didn't open. Try again.");
    }
    window.location.href = body.url;
  }, []);

  /* back from Stripe, or sent here from pricing with a plan */
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const q = new URLSearchParams(window.location.search);
    const plan = q.get("plan");
    const payment = q.get("payment");
    if (plan || payment) window.history.replaceState({}, "", ROUTES.APP.ACCOUNT);
    if (payment === "cancelled") setAdded("cancelled");
    if (payment === "success") {
      setAdded("waiting");
      // The webhook can take a few seconds: look again until the receipt has the new line.
      let tries = 0;
      const t = setInterval(() => {
        tries++;
        refreshCredits();
        setN((x) => x + 1);
        if (tries >= 6) clearInterval(t);
      }, 2000);
      refreshCredits();
      return () => clearInterval(t);
    }
    const target = plan === "single" ? PRICING.SINGLE : plan === "starter" ? PRICING.STARTER : plan === "pro" ? PRICING.PRO : null;
    if (target) checkout(target);
  }, [checkout, refreshCredits]);
  const fresh = ledger?.bought.length ? ledger.bought[ledger.bought.length - 1] : null;
  const recent = (p: Payment | null) => !!p && Date.now() - new Date(p.at).getTime() < 30 * 60e3;
  const isNew = (p: Payment) => (added === "waiting" || added === "done") && fresh?.id === p.id && recent(p);
  const freshId = fresh?.id;
  useEffect(() => {
    if (added === "waiting" && freshId && fresh && Date.now() - new Date(fresh.at).getTime() < 30 * 60e3) setAdded("done");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [added, freshId]);

  useEffect(() => {
    if (pane !== "pay") return;
    const down = (e: PointerEvent) => !pillRef.current?.contains(e.target as Node) && setPane("");
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPane("");
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [pane]);

  /* you */
  const saveName = async () => {
    const v = name.trim();
    if (!v) return setError("Your name can't be empty.");
    setBusy("name");
    try {
      await updateProfile(v);
      setEdit("");
      setSaid("Name changed.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your name didn't save.");
    }
    setBusy("");
  };
  const savePw = async () => {
    if (!pw.now || pw.next.length < 8) return setError(pw.now ? "The new one needs 8 or more characters." : "Type your current password first.");
    setBusy("pw");
    try {
      await updatePassword(pw.now, pw.next);
      setEdit("");
      setPw({ now: "", next: "" });
      setSaid("Password changed.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "It didn't change.");
    }
    setBusy("");
  };
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(""), 3200);
    return () => clearTimeout(t);
  }, [said]);

  const download = async () => {
    if (!user) return;
    setBusy("data");
    const supabase = createClient();
    const [documents, reports, letters, fixes] = await Promise.all([
      supabase.from("documents").select("type, title, text, created_at").eq("user_id", user.id),
      supabase.from("reports").select("created_at, fit_score, optimized_score, generated_cv, score_breakdown").eq("user_id", user.id),
      supabase.from("cover_letters").select("created_at, content, structured_content").eq("user_id", user.id),
      supabase.from("optimized_cvs").select("created_at, before_score, after_score, text").eq("user_id", user.id),
    ]);
    const all = {
      account: { name: myName, email: user.email, since: user.created_at },
      credits: { left, bought: ledger?.bought.map((p) => ({ date: p.at, what: p.what, paid: money(p.cents) })) ?? [] },
      resumes_and_jobs: documents.data ?? [],
      matches: reports.data ?? [],
      fixed_resumes: (fixes.data ?? []).map((f) => ({ ...f, text: (() => { try { return JSON.parse(f.text); } catch { return f.text; } })() })),
      letters: letters.data ?? [],
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `rejectly-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setBusy("");
    setSaid("Downloaded.");
  };

  const remove = async () => {
    setBusy("del");
    try {
      track("account_deleted", {});
      await deleteUserAccount();
    } catch (e) {
      setBusy("");
      setError(e instanceof Error ? e.message : "Your account wasn't deleted. Try again.");
    }
  };

  if (!ledger || !user) return <Shell current={null}>{null}</Shell>;

  /* ---------- the receipt ---------- */
  const knownBought = ledger.bought.reduce((s, p) => s + (p.credits ?? 0), 0);
  const used = ledger.runs.length;
  const diff = pro ? 0 : left - (knownBought - used);
  const lastPaid = [...ledger.bought].reverse().find((p) => p.cents > 0 && p.credits);
  const refundBy = lastPaid ? new Date(new Date(lastPaid.at).getTime() + REFUND_DAYS * 864e5) : null;
  const canRefund = !pro && left > 0 && !!refundBy && refundBy > new Date();
  const periodEnd = ledger.sub?.end ?? null;
  const since = periodEnd ? new Date(new Date(periodEnd).setMonth(new Date(periodEnd).getMonth() - 1)) : null;
  const thisMonth = since ? ledger.runs.filter((r) => new Date(r.at) >= since).length : 0;
  const runsLeft = Math.max(0, PRICING.PRO.runsPerPeriod - thisMonth);
  const Row = ({ d, what, v, cls = "" }: { d: string; what: ReactNode; v: ReactNode; cls?: string }) => (
    <div className={`dk-rr ${cls}`}>
      <span>{d}</span>
      <span className="dk-rd2">{what}</span>
      <b>{v}</b>
    </div>
  );
  const plural = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

  const receipt = (
    <div className={`dk-rcpt ${added === "done" ? "dk-print" : ""}`}>
      <div className="dk-rhd">
        <b>
          Rejectly<i />
        </b>
        <span>ACCOUNT · since {longDay(user.created_at)}</span>
      </div>
      <div className="dk-cust">
        {edit === "name" ? (
          <form
            className="dk-rform"
            onSubmit={(e) => {
              e.preventDefault();
              saveName();
            }}
          >
            <label className="dk-rr">
              <span>NAME</span>
              <input className="dk-blank" autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" autoComplete="name" />
            </label>
            <div className="dk-ract">
              <button className="dk-ed dk-mute" type="button" onClick={() => setEdit("")}>
                cancel
              </button>
              <button className="dk-ed" type="submit" disabled={busy === "name"}>
                {busy === "name" ? "saving…" : "save"}
              </button>
            </div>
          </form>
        ) : (
          <div className="dk-rr">
            <span>NAME</span>
            <span className="dk-v">{myName || "—"}</span>
            <button
              className="dk-ed"
              type="button"
              onClick={() => {
                setName(myName);
                setEdit("name");
                setError("");
              }}
            >
              edit
            </button>
          </div>
        )}
        <div className="dk-rr">
          <span>EMAIL</span>
          <span className="dk-v">{user.email}</span>
        </div>
        {provider === "email" ? (
          edit === "pw" ? (
            <form
              className="dk-rform"
              onSubmit={(e) => {
                e.preventDefault();
                savePw();
              }}
            >
              <div className="dk-rr">
                <span>PASSWORD</span>
                <span className="dk-v" />
              </div>
              <div className="dk-pwbox">
                <input className="dk-blank" type="password" autoFocus placeholder="current password" aria-label="Current password" autoComplete="current-password" value={pw.now} onChange={(e) => setPw({ ...pw, now: e.target.value })} />
                <input className="dk-blank" type="password" placeholder="new, 8 or more characters" aria-label="New password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
                <div className="dk-ract">
                  <button className="dk-ed dk-mute" type="button" onClick={() => setEdit("")}>
                    cancel
                  </button>
                  <button className="dk-ed" type="submit" disabled={busy === "pw"}>
                    {busy === "pw" ? "changing…" : "change it"}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="dk-rr">
              <span>PASSWORD</span>
              <span className="dk-v">••••••••</span>
              <button
                className="dk-ed"
                type="button"
                onClick={() => {
                  setEdit("pw");
                  setError("");
                }}
              >
                change
              </button>
            </div>
          )
        ) : (
          <div className="dk-rr">
            <span>SIGN-IN</span>
            <span className="dk-v">With {provider === "google" ? "Google" : provider}</span>
          </div>
        )}
      </div>
      <hr />
      {pro ? (
        <>
          <div className="dk-rpro">
            <b>PRO · ${PRICING.PRO.price} / month</b>
            {periodEnd ? `Paid through ${longDay(periodEnd)}` : "Active"}
          </div>
          {since && (
            <>
              <div className="dk-rlab">THIS MONTH</div>
              <div className="dk-meter">
                <i style={{ width: `${Math.min(100, (thisMonth / PRICING.PRO.runsPerPeriod) * 100)}%` }} />
              </div>
              <Row d="" what="Runs used" v={`${thisMonth} / ${PRICING.PRO.runsPerPeriod}`} />
            </>
          )}
          {ledger.runs.length > 0 && (
            <>
              <hr />
              <div className="dk-rlab">LATEST</div>
              {ledger.runs.slice(0, 3).map((r, i) => (
                <Row key={i} d={day(r.at)} what={r.what} v="run" />
              ))}
            </>
          )}
          <hr />
          <div className="dk-tot">
            <span>LEFT</span>
            <span>
              <span className="dk-n">{runsLeft}</span> <small>runs</small>
            </span>
          </div>
          <div className="dk-fine">
            Cancel any time; Pro runs until the date above.{" "}
            <button type="button" className="dk-ed" onClick={portal}>
              Invoices and card, in Stripe ›
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="dk-rlab">BOUGHT</div>
          {ledger.bought.length ? (
            ledger.bought.map((p) => <Row key={p.id} d={day(p.at)} what={p.what} v={money(p.cents)} cls={isNew(p) ? "dk-new" : ""} />)
          ) : (
            <Row d="" what="Nothing yet" v="$0.00" cls="dk-free" />
          )}
          {diff > 0 && <Row d="" what={ledger.bought.some((p) => p.what === "With a code") ? "Credits from codes and gifts" : "Credits we gave you"} v={`+${diff}`} cls="dk-free" />}
          <hr />
          <div className="dk-rlab">USED</div>
          {ledger.runs.slice(0, USED_SHOWN).map((r, i) => (
            <Row key={i} d={day(r.at)} what={r.what} v="−1" />
          ))}
          {used > USED_SHOWN && <Row d="" what={`${plural(used - USED_SHOWN, "earlier run")}`} v={`−${used - USED_SHOWN}`} />}
          {diff < 0 && <Row d="" what="Other runs" v={`−${-diff}`} />}
          {ledger.matches + ledger.letters > 0 ? (
            <Row d="" what={`${plural(ledger.matches, "match", "matches")}, ${plural(ledger.letters, "letter")}`} v="$0" cls="dk-free" />
          ) : (
            !used && diff >= 0 && <Row d="" what="Nothing yet" v="0" cls="dk-free" />
          )}
          <hr />
          <div className="dk-tot">
            <span>LEFT</span>
            <span>
              <span className="dk-n">{left}</span> <small>{left === 1 ? "credit" : "credits"}</small>
            </span>
          </div>
          <div className="dk-fine">
            Credits never expire.
            <br />
            {canRefund ? (
              <>
                Unused credits are refundable until {longDay(refundBy!.toISOString())}.{" "}
                <button type="button" className="dk-ed" onClick={() => setPane("refund")}>
                  Ask for a refund
                </button>
              </>
            ) : (
              `Unused credits are refundable for ${REFUND_DAYS} days after you buy them.`
            )}
          </div>
        </>
      )}
      <hr />
      <div className="dk-rdata">
        <span>
          <span className="dk-mutec">YOUR DATA</span>
          <br />
          {plural(ledger.resumes, "resume")} · {plural(ledger.jobs, "job")} · {plural(ledger.letters, "letter")}
        </span>
        <button className="dk-ed" type="button" onClick={download} disabled={busy === "data"}>
          {busy === "data" ? "packing…" : "download all"}
        </button>
      </div>
      <div className="dk-fine">
        How we handle your resume: <Link href={ROUTES.PUBLIC.PRIVACY}>Privacy</Link>
      </div>
      <div className={`dk-stub ${pane === "del" ? "dk-tear" : ""}`}>
        <button type="button" onClick={() => setPane("del")}>
          Delete my account
        </button>
        <small>Tear here. Everything above goes with it.</small>
      </div>
    </div>
  );

  /* ---------- the pill ---------- */
  const plans = [PRICING.SINGLE, PRICING.STARTER, PRICING.PRO];
  const blurb: Record<string, string> = {
    single: "One fix or one tailored resume.",
    starter: `A job search. ${Math.round(PRICING.STARTER.priceInCents / PRICING.STARTER.credits)}¢ each.`,
    pro: `${PRICING.PRO.runsPerPeriod} runs a month. Cancel any time.`,
  };
  const pill = (() => {
    if (pane === "pay")
      return (
        <div className="dk-pane dk-plans">
          {plans.map((p) => (
            <button key={p.id} type="button" className={`dk-plan ${p.id === "starter" ? "dk-best" : ""}`} disabled={!!busy} onClick={() => checkout(p)}>
              <b>{p.id === "single" ? "1 credit" : p.id === "starter" ? `${p.credits} credits` : "Pro"}</b>
              <small>{busy === p.id ? "Opening Stripe…" : blurb[p.id]}</small>
              <span className="dk-p">{p.type === "subscription" ? `$${p.price} / month` : `$${p.price}`}</span>
            </button>
          ))}
        </div>
      );
    if (pane === "del") {
      const things = [ledger.resumes && (ledger.resumes === 1 ? "your resume" : `your ${ledger.resumes} resumes`), ledger.jobs && plural(ledger.jobs, "job"), ledger.letters && plural(ledger.letters, "letter"), !pro && left > 0 && `${plural(left, "credit")} you haven't used`].filter(Boolean) as string[];
      const list = things.length > 1 ? `${things.slice(0, -1).join(", ")} and ${things[things.length - 1]}` : things[0];
      const goes = `${list ? `${list[0].toUpperCase()}${list.slice(1)} go with it.` : ""}${pro ? " Cancel Pro in Stripe first." : ""}`;
      return (
        <div className="dk-pane dk-wrap">
          <span className="dk-tx">
            <b className="dk-err">Delete your account?</b>
            <small>{goes} This can&apos;t be undone.</small>
          </span>
          <button type="button" className="dk-btn dk-two" onClick={() => setPane("")} disabled={busy === "del"}>
            Cancel
          </button>
          <button type="button" className="dk-btn dk-danger" onClick={remove} disabled={busy === "del"}>
            {busy === "del" ? "Deleting…" : "Delete all"}
          </button>
        </div>
      );
    }
    if (pane === "refund")
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>Refund your unused credits?</b>
            <small>It goes back to your card. Write to us and we&apos;ll do it.</small>
          </span>
          <button type="button" className="dk-btn dk-two dk-hideP" onClick={() => setPane("")}>
            Cancel
          </button>
          <Link className="dk-btn" href={`${ROUTES.PUBLIC.CONTACT}?topic=billing`}>
            Write to us
          </Link>
        </div>
      );
    const tx = (b: ReactNode, s: ReactNode, err = false) => (
      <span className="dk-tx">
        <b className={err ? "dk-err" : ""}>{b}</b>
        <small className={err ? "" : "dk-hideP"}>{s}</small>
      </span>
    );
    let text: ReactNode;
    let act: ReactNode;
    if (error) text = tx(error, "Nothing was charged.", true);
    else if (said) text = tx(said, "It's on the receipt.");
    else if (added === "waiting") text = tx(<span className="dk-dots">Printing your receipt</span>, "Stripe is telling us. A few seconds.");
    else if (added === "done" && fresh) text = tx(fresh.credits ? `${plural(fresh.credits, "credit")} added.` : pro ? "You're on Pro." : "Payment received.", pro ? `${runsLeft} runs this month.` : `${left} left. They never expire.`);
    else if (added === "cancelled") text = tx("Nothing was charged.", "You left the payment page.");
    else if (pro) text = tx(periodEnd ? `Pro, paid through ${day(periodEnd)}.` : "You're on Pro.", "Invoices, card and cancelling are in Stripe.");
    else if (left > 0) text = tx(`${plural(left, "credit")} left.`, `Need more? From $${PRICING.SINGLE.price}. No subscription needed.`);
    else text = tx(ledger.bought.length || used ? "No credits left." : "No credits yet.", `From $${PRICING.SINGLE.price}. No subscription needed.`);
    if (pro)
      act = (
        <button type="button" className="dk-btn" onClick={portal} disabled={busy === "portal"}>
          {busy === "portal" ? "Opening…" : "Manage Pro"}
        </button>
      );
    else if (added === "done")
      act = (
        <Link className="dk-btn" href={ROUTES.APP.JOBS}>
          Back to your jobs
        </Link>
      );
    else
      act = (
        <button
          type="button"
          className="dk-btn"
          onClick={() => {
            setError("");
            setAdded("");
            setPane("pay");
          }}
        >
          Buy credits
        </button>
      );
    return (
      <div className="dk-pane" aria-live="polite">
        {text}
        {act}
      </div>
    );
  })();

  return (
    <Shell current={null} narrow={narrow} className="dk-account" pill={<div className={`dk-pill ${pane === "pay" ? "dk-pay" : ""}`} ref={pillRef}>{pill}</div>}>
      <div className={`dk-acc ${narrow ? "dk-n" : ""}`}>
        <div className="dk-aside">
          <h1>{pro ? `Pro, ${runsLeft} runs left this month.` : left > 0 ? `${plural(left, "credit")} left. They never expire.` : ledger.bought.length || used ? "No credits left." : "No credits yet."}</h1>
          <p className="dk-alede">{pro ? (periodEnd ? `Paid through ${longDay(periodEnd)}. Cancel any time.` : "Cancel any time.") : "Each one fixes or tailors a resume. Matching and letters are free."}</p>
          <p className="dk-alede">Your account is this receipt: you, what you bought, where every credit went.</p>
        </div>
        {receipt}
      </div>
    </Shell>
  );
}
