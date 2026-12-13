import { nameFromResume } from "@/lib/nameFromResume";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { calculateDeterministicScore } from "@/lib/ats/deterministicScoring";
import { resumeText } from "@/lib/match/resumeText";
import type { GeneratedCV } from "@/types/cv";

/*
 * Saves a resume written on the page.
 * - { cv }: a new resume. A document (type cv) holds its text, so it is matched and scored
 *   like an upload; its structure is kept in optimized_cvs (source "builder") next to it.
 * - { cv, id }: the same, for a resume built before (id is its document).
 * - { cv, fix }: your fixed resume, edited on the page: its optimized_cvs row is updated.
 * Also takes the old body ({ cvData, filename, id }) from the public builder.
 */

const BUILT = "builder://local";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const cv = (body?.cv ?? body?.cvData) as GeneratedCV | undefined;
  if (!cv || typeof cv !== "object" || !cv.contact) return NextResponse.json({ error: "There's no resume in that request." }, { status: 400 });
  const json = JSON.stringify(cv);
  if (json.length > 200_000) return NextResponse.json({ error: "That resume is too long to save." }, { status: 413 });

  const text = resumeText(cv);
  const score = calculateDeterministicScore(text).overallScore;
  const name = (cv.contact.name || "").trim() || "Resume";
  await nameFromResume(supabase, user, cv.contact.name);

  if (typeof body.fix === "string") {
    const { data, error } = await supabase
      .from("optimized_cvs")
      .update({ text: json, after_score: score, contact_name: name, updated_at: new Date().toISOString() })
      .eq("id", body.fix)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Your fixed resume wasn't found." }, { status: 404 });
    return NextResponse.json({ fix: data.id, score });
  }

  const title = typeof body.filename === "string" && body.filename ? body.filename : `${name} resume`;
  let docId: string | null = null;
  if (typeof body.id === "string") {
    const { data } = await supabase.from("documents").update({ text, title, updated_at: new Date().toISOString() }).eq("id", body.id).eq("user_id", user.id).eq("file_url", BUILT).select("id").maybeSingle();
    docId = data?.id ?? null;
  }
  if (!docId) {
    const { data, error } = await supabase.from("documents").insert({ user_id: user.id, type: "cv", title, text, file_url: BUILT, lang: cv.language || "en" }).select("id").single();
    if (error || !data) {
      console.error("Builder save failed:", error);
      return NextResponse.json({ error: "It didn't save. Try again." }, { status: 500 });
    }
    docId = data.id;
  }

  const row = { text: json, contact_name: name, after_score: score, title: `${name} (built)` };
  const { data: kept } = await supabase.from("optimized_cvs").select("id").eq("user_id", user.id).eq("source", "builder").eq("original_cv_id", docId).limit(1).maybeSingle();
  const { error: e2 } = kept
    ? await supabase.from("optimized_cvs").update(row).eq("id", kept.id)
    : await supabase.from("optimized_cvs").insert({ ...row, user_id: user.id, source: "builder", original_cv_id: docId, file_url: BUILT });
  if (e2) console.error("Builder structure save failed:", e2);

  return NextResponse.json({ document: { id: docId }, score });
}
