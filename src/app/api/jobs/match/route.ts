import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isValidJobDescription } from "@/lib/ai/validator";
import { MatchError, runFreeAnalysis } from "@/lib/match/freeAnalysis";
import { buildAsks, postingHead } from "@/lib/match/asks";
import { FIXED_SUFFIX, resumeText } from "@/lib/match/resumeText";
import type { GeneratedCV } from "@/types/cv";

export const maxDuration = 120;

/*
 * The desk's one input: paste a posting, get the match.
 * Saves the posting, scores the resume against it (free), and breaks the posting into its
 * asks, in parallel. Returns the report id; the job page opens on it.
 * Without a resume the posting is kept and { waiting, jobId } comes back; posting { jobId }
 * again once there is a resume matches it. { cvId, replaces } matches with another resume.
 */

/** The resume to match: the fixed one from the optimizer if it is newer than the upload. */
async function currentResumeId(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<string | null> {
  const [{ data: doc }, { data: fixed }] = await Promise.all([
    supabase.from("documents").select("id, created_at").eq("user_id", userId).eq("type", "cv").not("title", "like", `%${FIXED_SUFFIX}`).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase
      .from("optimized_cvs")
      .select("id, text, contact_name, created_at")
      .eq("user_id", userId)
      .eq("source", "ats-optimizer")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (fixed && (!doc || new Date(fixed.created_at) > new Date(doc.created_at))) {
    let text = "";
    try {
      text = resumeText(JSON.parse(fixed.text) as GeneratedCV);
    } catch {
      text = "";
    }
    if (text.length > 100) {
      // The fixed resume becomes a document once, so reports can point at it.
      const { data: same } = await supabase.from("documents").select("id").eq("user_id", userId).eq("type", "cv").eq("text", text).limit(1).maybeSingle();
      if (same) return same.id;
      const { data: made } = await supabase
        .from("documents")
        .insert({ user_id: userId, type: "cv", title: `${fixed.contact_name || "Resume"}${FIXED_SUFFIX}`, text, lang: "en" })
        .select("id")
        .single();
      if (made) return made.id;
    }
  }
  return doc?.id ?? null;
}

/**
 * The resume a new match will use, as text, so the job page can show it while the match runs.
 * Reads only: the POST makes the fixed resume a document when it uses it.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [{ data: doc }, { data: fixed }] = await Promise.all([
    supabase.from("documents").select("text, created_at").eq("user_id", user.id).eq("type", "cv").not("title", "like", `%${FIXED_SUFFIX}`).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("optimized_cvs").select("text, created_at").eq("user_id", user.id).eq("source", "ats-optimizer").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (fixed && (!doc || new Date(fixed.created_at) > new Date(doc.created_at))) {
    try {
      const text = resumeText(JSON.parse(fixed.text) as GeneratedCV);
      if (text.length > 100) return NextResponse.json({ text });
    } catch {
      // fall back to the upload
    }
  }
  return NextResponse.json({ text: doc?.text ?? null });
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = (await request.json().catch(() => ({}))) as { text?: string; jobId?: string; cvId?: string; replaces?: string };

    // A posting kept earlier (pasted before there was a resume), or a new one.
    let jobId = body.jobId || null;
    let posting = "";
    if (jobId) {
      const { data: kept } = await supabase.from("documents").select("text").eq("id", jobId).eq("user_id", user.id).eq("type", "job").maybeSingle();
      if (!kept?.text) return NextResponse.json({ error: "We couldn't find that posting." }, { status: 404 });
      posting = kept.text;
    } else {
      const text = (body.text || "").trim();
      if (text.length < 120) {
        return NextResponse.json({ error: "That's too short to be a posting. Paste the whole thing." }, { status: 400 });
      }
      if (/^https?:\/\/\S+$/.test(text)) {
        return NextResponse.json({ error: "We can't open links yet. Paste the posting's text." }, { status: 400 });
      }
      posting = text.slice(0, 20000);
      if (!(await isValidJobDescription(posting))) {
        return NextResponse.json({ error: "That doesn't read like a job posting." }, { status: 400 });
      }
    }

    let cvId: string | null = null;
    if (body.cvId) {
      const { data: own } = await supabase.from("documents").select("id").eq("id", body.cvId).eq("user_id", user.id).eq("type", "cv").maybeSingle();
      if (!own) return NextResponse.json({ error: "We couldn't find that resume." }, { status: 404 });
      cvId = own.id;
    } else {
      cvId = await currentResumeId(supabase, user.id);
    }

    // No resume yet: keep the posting, so nothing pasted is lost. The resume comes next.
    if (!cvId) {
      if (!jobId) {
        const head = await postingHead(posting);
        const title = [head.role, head.company].filter(Boolean).join(" at ") || "Job posting";
        const { data: kept, error } = await supabase.from("documents").insert({ user_id: user.id, type: "job", title, text: posting, lang: "en" }).select("id").single();
        if (error || !kept) throw new Error(`Database error: ${error?.message}`);
        jobId = kept.id;
      }
      return NextResponse.json({ success: true, waiting: true, jobId });
    }

    const { data: cvDoc } = await supabase.from("documents").select("text").eq("id", cvId).eq("user_id", user.id).single();
    if (!cvDoc?.text) return NextResponse.json({ error: "We couldn't read that resume. Try adding it again." }, { status: 400 });

    if (!jobId) {
      const { data: job, error: jobError } = await supabase
        .from("documents")
        .insert({ user_id: user.id, type: "job", title: "Job posting", text: posting, lang: "en" })
        .select("id")
        .single();
      if (jobError || !job) throw new Error(`Database error: ${jobError?.message}`);
      jobId = job.id;
    }
    const matchedJob = jobId as string;

    const [asks, match] = await Promise.all([
      buildAsks(cvDoc.text, posting).catch((e) => {
        console.error("Asks failed:", e);
        return null;
      }),
      runFreeAnalysis(supabase, user.id, cvId, [matchedJob]),
    ]);

    if (asks) {
      const title = [asks.role, asks.company].filter(Boolean).join(" at ") || "Job posting";
      await Promise.all([
        supabase.from("documents").update({ title }).eq("id", matchedJob).eq("user_id", user.id),
        supabase
          .from("reports")
          .update({ score_breakdown: { ...match.scoreBreakdown, asks } })
          .eq("id", match.report.id)
          .eq("user_id", user.id),
      ]);
    }

    // Matched again with another resume: the old match goes, unless something was made from it.
    if (body.replaces && body.replaces !== match.report.id) {
      const { data: old } = await supabase.from("reports").select("id, job_ids, generated_cv").eq("id", body.replaces).eq("user_id", user.id).maybeSingle();
      const { count: letters } = await supabase.from("cover_letters").select("id", { count: "exact", head: true }).eq("report_id", body.replaces);
      if (old && !old.generated_cv && !letters && (old.job_ids as string[])?.[0] === matchedJob) {
        await supabase.from("reports").delete().eq("id", old.id).eq("user_id", user.id);
      }
    }

    return NextResponse.json({ success: true, reportId: match.report.id, fitScore: match.report.fit_score });
  } catch (error) {
    if (error instanceof MatchError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Job match error:", error);
    return NextResponse.json({ error: "We couldn't match that. Try again." }, { status: 500 });
  }
}
