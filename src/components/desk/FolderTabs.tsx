"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/*
 * Tabs sticking up above the open page, like a folder's. Wide: they start after the page's own
 * band, the open one is the band itself, and only whole tabs show; the rest gather in "+N".
 * Narrow: a row that scrolls above the page, the open one black.
 */

export interface FolderTab {
  id: string;
  label: string;
  /** For the "+N" menu: a second line. */
  sub?: string;
  /** "none": nothing made yet (dashed). "mine": yours, not a job's (paper). */
  kind?: "none" | "mine";
  /** A red dot: something on it isn't right. */
  dot?: boolean;
  score?: number | null;
  pass?: boolean;
  aria?: string;
}

export function FolderTabs({
  tabs,
  current,
  narrow,
  onOpen,
  onPeek,
  label,
  after,
}: {
  tabs: FolderTab[];
  current: string;
  narrow: boolean;
  onOpen: (id: string) => void;
  onPeek?: (id: string) => void;
  label: string;
  /** Always shown, after the tabs (a "+ New"). */
  after?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [menu, setMenu] = useState(false);
  const list = narrow ? tabs : tabs.filter((t) => t.id !== current);

  useLayoutEffect(() => {
    const row = ref.current;
    if (!row || narrow) return;
    const place = () => {
      const band = row.parentElement?.querySelector<HTMLElement>(".dk-band.dk-clip");
      row.style.left = `${40 + (band?.offsetWidth ?? 0) + 8}px`;
      const els = [...row.querySelectorAll<HTMLElement>(".dk-ftab[data-id]")];
      els.forEach((t) => (t.hidden = false));
      const tail = [...row.querySelectorAll<HTMLElement>(".dk-ftail")].reduce((w, e) => w + e.offsetWidth + 6, 0);
      const room = row.clientWidth - 8 - tail - (tail ? 0 : 56);
      const out: string[] = [];
      els.forEach((t) => {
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

  const open = (id: string) => {
    setMenu(false);
    onOpen(id);
  };

  return (
    <nav className={`dk-ftabs ${narrow ? "dk-frow" : ""}`} ref={ref} aria-label={label}>
      {list.map((t) => (
        <button
          key={t.id}
          type="button"
          data-id={t.id}
          className={`dk-ftab ${t.kind === "none" ? "dk-none" : t.kind === "mine" ? "dk-own" : ""} ${t.id === current ? "dk-on" : ""}`}
          aria-current={t.id === current ? "page" : undefined}
          aria-label={t.aria}
          onPointerEnter={() => onPeek?.(t.id)}
          onFocus={() => onPeek?.(t.id)}
          onClick={() => open(t.id)}
        >
          {t.dot && <i className="dk-rd" aria-hidden="true" />}
          {t.label}
          {t.score != null && <em className={t.pass ? "dk-ok" : ""}>{t.score}</em>}
        </button>
      ))}
      {!narrow && hidden.length > 0 && (
        <button type="button" className="dk-ftab dk-fmore dk-ftail" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
          +{hidden.length}
        </button>
      )}
      {after}
      {menu && (
        <div className="dk-fmenu" role="menu">
          {tabs
            .filter((t) => hidden.includes(t.id))
            .map((t) => (
              <button key={t.id} type="button" role="menuitem" onPointerEnter={() => onPeek?.(t.id)} onClick={() => open(t.id)}>
                <b>
                  {t.label}
                  {t.score != null && <em className={t.pass ? "dk-ok" : ""}>{t.score}</em>}
                </b>
                {t.sub && <small>{t.sub}</small>}
              </button>
            ))}
        </div>
      )}
    </nav>
  );
}
