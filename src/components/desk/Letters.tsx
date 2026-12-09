"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Asks } from "@/lib/match/asks";
import type { SourcedLetter } from "@/lib/letters/sourced";
import { Shell } from "./Shell";
import { longDate } from "./Paper";
import { jobLabel } from "./jobData";
import { JobPage, prefetchJob } from "./JobPage";
import { readLetter, type LetterRow } from "./LetterView";
import { useDeskFit } from "./MatchingView";

/*
 * Letters: a folder. There is no list page: the newest letter lies open, and it works exactly
 * as it does on its job's page. Every other letter is its job's black band, sticking up above
 * the page like a folder tab. A red dot: that letter has a line the resume doesn't back.
 * A dashed tab: a tailored job with no letter yet; open it and the pill offers to write it.
 * On narrow screens the tabs are a row that scrolls, above the page.
 */

interface Item {
  reportId: string;
  company: string;
  role: string;
  letter: LetterRow | null;
  at: string;
}

function useLetters() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[] | null>(null);
  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    (async () => {
      const [{ data: reports }, { data: letters }] = await Promise.all([
        supabase
          .from("reports")
          .select("id, job_ids, created_at, asks:score_breakdown->asks")
          .eq("user_id", user.id)
          .not("generated_cv", "is", null)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("cover_letters")
          .select("id, report_id, content, tone, length, created_at, sourced:structured_content->sourced")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);
      const rows = reports || [];
      const jobIds = [...new Set(rows.map((r) => (r.job_ids as string[])?.[0]).filter(Boolean))];
      const { data: jobs } = jobIds.length ? await supabase.from("documents").select("id, title").in("id", jobIds) : { data: [] as { id: string; title: string }[] };
      const titleOf = new Map((jobs || []).map((j) => [j.id, j.title as string]));
      const letterOf = new Map<string, LetterRow>();
      (letters || []).forEach((l) => {
        if (l.report_id && !letterOf.has(l.report_id))
          letterOf.set(l.report_id, { id: l.id, content: l.content, tone: l.tone, length: l.length, created_at: l.created_at, sourced: (l.sourced as SourcedLetter | null) || null });
      });
      setItems(
        rows
          .map((r) => {
            const { company, role } = jobLabel(r.asks as Asks | null, titleOf.get((r.job_ids as string[])?.[0]) || "");
            const letter = letterOf.get(r.id) || null;
            return { reportId: r.id, company, role, letter, at: letter?.created_at || r.created_at };
          })
          // Letters newest first, then the jobs still waiting for one.
          .sort((a, b) => Number(!!b.letter) - Number(!!a.letter) || +new Date(b.at) - +new Date(a.at))
      );
    })();
  }, [user]);
  return { items, setItems };
}

export function Letters({ initial }: { initial?: string }) {
  const { user } = useAuth();
  const { items, setItems } = useLetters();
  const [openId, setOpenId] = useState<string | null>(initial || null);
  const item = items?.find((i) => i.reportId === openId) || items?.[0] || null;
  const current = item?.reportId ?? null;

  // the first tabs are read ahead, so opening one shows its letter at once
  useEffect(() => {
    if (user && items) items.slice(0, 6).forEach((i) => prefetchJob(user.id, i.reportId));
  }, [user, items]);

  const open = useCallback((id: string) => {
    setOpenId(id);
    const url = new URL(window.location.href);
    url.searchParams.set("r", id);
    window.history.replaceState(null, "", url.toString());
    document.getElementById("dk-desk")?.scrollTo({ top: 0 });
  }, []);

  const onLetter = useCallback(
    (row: LetterRow) =>
      setItems((list) => {
        const at = list?.find((i) => i.reportId === current);
        if (!list || !at || at.letter === row) return list;
        return list.map((i) => (i === at ? { ...i, letter: row } : i));
      }),
    [current, setItems]
  );

  const tabs = useCallback(
    (narrow: boolean) => (items && current ? <Tabs items={items} current={current} narrow={narrow} onOpen={open} onPeek={(id) => user && prefetchJob(user.id, id)} /> : null),
    [items, current, open, user]
  );
  const mode = useMemo(() => ({ tabs, onLetter }), [tabs, onLetter]);

  if (items && !items.length) return <NoLetters name={(user?.user_metadata?.name as string | undefined) || ""} />;
  if (!current) return <Shell current="letters">{null}</Shell>;
  return <JobPage key={current} id={current} letters={mode} />;
}

/* ---------- the tabs ---------- */

function Tabs({ items, current, narrow, onOpen, onPeek }: { items: Item[]; current: string; narrow: boolean; onOpen: (id: string) => void; onPeek: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [menu, setMenu] = useState(false);
  const list = narrow ? items : items.filter((i) => i.reportId !== current);

  // wide: the tabs start after the open page's band, and only whole tabs show; the rest gather in "+N"
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row || narrow) return;
    const place = () => {
      const band = row.parentElement?.querySelector<HTMLElement>(".dk-band.dk-clip");
      row.style.left = `${40 + (band?.offsetWidth ?? 0) + 8}px`;
      const tabs = [...row.querySelectorAll<HTMLElement>(".dk-ftab[data-id]")];
      tabs.forEach((t) => (t.hidden = false));
      const room = row.clientWidth - 64;
      const out: string[] = [];
      tabs.forEach((t) => {
        if (out.length || t.offsetLeft + t.offsetWidth > room) {
          t.hidden = true;
          out.push(t.dataset.id!);
        }
      });
      setHidden((h) => (h.join() === out.join() ? h : out));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(row);
    document.fonts?.ready.then(place);
    return () => ro.disconnect();
  }, [narrow, list]);

  // narrow: the open letter's tab in view
  useEffect(() => {
    if (!narrow) return;
    ref.current?.querySelector<HTMLElement>(".dk-ftab.dk-on")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [narrow, current]);

  useEffect(() => {
    if (!menu) return;
    const down = (e: PointerEvent) => !(e.target as HTMLElement).closest(".dk-fmore, .dk-fmenu") && setMenu(false);
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [menu]);

  const tab = (i: Item) => {
    const reds = i.letter ? readLetter(i.letter).reds : 0;
    const label = i.company || i.role || "Job posting";
    return (
      <button
        key={i.reportId}
        type="button"
        data-id={i.reportId}
        className={`dk-ftab ${i.letter ? "" : "dk-none"} ${i.reportId === current ? "dk-on" : ""}`}
        aria-current={i.reportId === current ? "page" : undefined}
        aria-label={`${label}${i.letter ? "" : ", no letter yet"}${reds ? `, ${reds === 1 ? "a line isn't" : `${reds} lines aren't`} on your resume` : ""}`}
        onPointerEnter={() => onPeek(i.reportId)}
        onFocus={() => onPeek(i.reportId)}
        onClick={() => {
          setMenu(false);
          onOpen(i.reportId);
        }}
      >
        {reds > 0 && <i className="dk-rd" aria-hidden="true" />}
        {label}
      </button>
    );
  };

  return (
    <nav className={`dk-ftabs ${narrow ? "dk-frow" : ""}`} ref={ref} aria-label="Your letters">
      {list.map(tab)}
      {!narrow && hidden.length > 0 && (
        <button type="button" className="dk-ftab dk-fmore" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
          +{hidden.length}
        </button>
      )}
      {menu && (
        <div className="dk-fmenu" role="menu">
          {items
            .filter((i) => hidden.includes(i.reportId))
            .map((i) => (
              <button
                key={i.reportId}
                type="button"
                role="menuitem"
                onPointerEnter={() => onPeek(i.reportId)}
                onClick={() => {
                  setMenu(false);
                  onOpen(i.reportId);
                }}
              >
                <b>{i.company || i.role || "Job posting"}</b>
                <small>{i.letter ? (i.company && i.role ? i.role : "Letter") : "No letter yet"}</small>
              </button>
            ))}
        </div>
      )}
    </nav>
  );
}

/* ---------- no letters at all: your own letterhead, waiting ---------- */

function NoLetters({ name }: { name: string }) {
  const { narrow, pz } = useDeskFit();
  return (
    <Shell
      current="letters"
      narrow={narrow}
      className="dk-jobdesk dk-onejob dk-inletters"
      pill={
        <div className="dk-pill">
          <div className="dk-pane">
            <span className="dk-tx">
              <b>Letters come after a tailored resume.</b>
              <small className="dk-hideP">Tailor one on any job. Its letter is free.</small>
            </span>
            <Link className="dk-btn" href="/jobs">
              Open Jobs
            </Link>
          </div>
        </div>
      }
    >
      <div className={`dk-one ${narrow ? "dk-n" : ""}`}>
        <aside className="dk-marg">
          <div className="dk-verdict">
            <h2>No letters yet.</h2>
            <p className="dk-vsub">Each one is written for one job, from your resume&apos;s own lines. It comes after a tailored resume.</p>
          </div>
        </aside>
        <div className="dk-stk">
          <div className="dk-zoom" style={narrow ? undefined : { zoom: pz }}>
            <div className="dk-band dk-clip dk-ghost">
              <b>Your next job</b>
            </div>
            <div className="dk-front">
              <article className="dk-page dk-lpage dk-lskel dk-dashpage" aria-label="Your next letter, not written yet">
                <div className="dk-doc dk-letter">
                  {name && (
                    <div className="dk-from">
                      <b>{name}</b>
                    </div>
                  )}
                  <div className="dk-date">{longDate(new Date().toISOString())}</div>
                  <p>Dear hiring team,</p>
                  {[
                    [100, 94, 62],
                    [100, 97, 100, 48],
                    [100, 92, 71],
                    [58],
                  ].map((ws, i) => (
                    <div className="dk-lns" key={i}>
                      {ws.map((w, j) => (
                        <i key={j} style={{ width: `${w}%` }} />
                      ))}
                    </div>
                  ))}
                  <p className="dk-sig">
                    Sincerely,
                    <br />
                    {name}
                  </p>
                </div>
              </article>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
