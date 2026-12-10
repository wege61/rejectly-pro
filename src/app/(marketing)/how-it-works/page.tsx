import { How, type CheckGroup } from "@/components/how-it-works/How";
import { BEFORE_TEXT } from "@/components/marketing/hero/parserLensRows";
import { calculateDeterministicScore } from "@/lib/ats/deterministicScoring";

/*
 * The checks, their groups and their points come from the real scorer, run once at build
 * time, so the page can't drift from what the scan does.
 */
function checkGroups(): CheckGroup[] {
  const r = calculateDeterministicScore(BEFORE_TEXT);
  return (Object.entries(r.categories) as [string, (typeof r.categories)[keyof typeof r.categories]][]).map(([key, c]) => ({
    key,
    points: c.maxPoints,
    checks: c.checks.map((ch) => ({ id: ch.id, name: ch.name, points: ch.points })),
  }));
}

export default function HowItWorksPage() {
  return <How groups={checkGroups()} />;
}
