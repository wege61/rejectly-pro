/*
 * A posting on its way to becoming a job page. The pill hands the text over and goes to
 * /jobs/new at once; that page shows the job while the match runs. One request per posting,
 * however many times React mounts the page. Client-side navigation keeps this module in
 * memory; nothing here is stored.
 */

export type MatchResult = { reportId: string; fitScore?: number } | { waiting: true; jobId: string } | { error: string };

let posting: string | null = null;
let running: { text: string; promise: Promise<MatchResult> } | null = null;
/** What the job page can show while it loads a report it was just sent to. */
const previews = new Map<string, Preview>();
type Preview = { posting: string; resume: string | null; title?: string };

export function setPendingPosting(text: string) {
  posting = text;
}

export function pendingPosting(): string | null {
  return posting;
}

export function clearPendingPosting() {
  posting = null;
  running = null;
}

export function startMatch(text: string): Promise<MatchResult> {
  if (running?.text === text) return running.promise;
  const promise = fetch("/api/jobs/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) })
    .then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.waiting && data.jobId) return { waiting: true as const, jobId: data.jobId as string };
      if (res.ok && data.reportId) return { reportId: data.reportId as string, fitScore: data.fitScore as number | undefined };
      return { error: (data.error as string) || "We couldn't match that. Try again." };
    })
    .catch(() => ({ error: "We couldn't reach Rejectly. Check your connection and try again." }))
    .then((r: MatchResult) => {
      // a failed match can be tried again
      if ("error" in r && running?.promise === promise) running = null;
      return r;
    });
  running = { text, promise };
  return promise;
}

/** Keyed by the report or kept posting the page goes to next. */
export function rememberPreview(id: string, p: Preview) {
  previews.set(id, p);
}

export function previewFor(id: string) {
  return previews.get(id) ?? null;
}
