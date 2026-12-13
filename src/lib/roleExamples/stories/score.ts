import { calculateDeterministicScore } from "@/lib/ats/deterministicScoring";
import type { RoleStory } from "./types";
import { docText, draftText, storyDoc } from "./doc";

/*
 * The grade at each step, from the page text by the same 19 checks as the free
 * scan, and which checks each pass fixed. Computed at build time.
 */

export interface StoryCheck {
  id: string;
  points: number;
}

export interface StoryScores {
  /** Draft, readable, searchable, worth reading. */
  g: number[];
  /** fixed[k]: the checks pass k fixed (k = 1, 2, 3; fixed[0] is empty). */
  fixed: StoryCheck[][];
  /** Checks the finished page still fails. */
  left: StoryCheck[];
}

function failing(text: string) {
  const r = calculateDeterministicScore(text);
  const checks = Object.values(r.categories).flatMap((c) => c.checks ?? []).filter((c) => !c.passed);
  return { score: r.overallScore, ids: checks.map((c) => ({ id: c.id, points: c.points })) };
}

export function storyScores(s: RoleStory): StoryScores {
  const texts = [draftText(s), ...([1, 2, 3] as const).map((k) => docText(storyDoc(s, k)))];
  const runs = texts.map(failing);
  const fixed = runs.map((r, k) => (k === 0 ? [] : runs[k - 1].ids.filter((c) => !r.ids.some((x) => x.id === c.id))));
  return { g: runs.map((r) => r.score), fixed, left: runs[3].ids };
}
