import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkLetter, resumeLines, type LetterSource, type SourcedLetter } from "@/lib/letters/sourced";
import type { GeneratedCV } from "@/types/cv";

export const maxDuration = 120;

/*
 * The candidate edited their letter. Save it, keep every source whose words are still there,
 * and read the new words against the resume: anything it doesn't back comes back in red pen.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = (await request.json().catch(() => ({}))) as { paragraphs?: unknown };
    const paragraphs = Array.isArray(body.paragraphs)
      ? body.paragraphs.filter((p): p is string => typeof p === "string").map((p) => p.replace(/\s+\n/g, "\n").trim()).filter(Boolean).slice(0, 20)
      : [];
    if (!paragraphs.length) return NextResponse.json({ error: "The letter is empty." }, { status: 400 });
    if (paragraphs.join(" ").length > 8000) return NextResponse.json({ error: "That's too long for a letter." }, { status: 400 });

    const { data: letter } = await supabase
      .from("cover_letters")
      .select("id, report_id, structured_content")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!letter?.report_id) return NextResponse.json({ error: "We couldn't find that letter." }, { status: 404 });

    const { data: report } = await supabase.from("reports").select("generated_cv, cv:documents!cv_id(text)").eq("id", letter.report_id).eq("user_id", user.id).maybeSingle();
    if (!report) return NextResponse.json({ error: "We couldn't find the resume behind it." }, { status: 404 });
    const cv = (report.generated_cv as GeneratedCV | null) || null;
    const lines = resumeLines(cv, (report.cv as unknown as { text?: string } | null)?.text || "");

    const before = ((letter.structured_content || {}) as { sourced?: SourcedLetter }).sourced;
    const old: LetterSource[] = (before?.paragraphs || []).flatMap((p) => p.sources);
    const flagged = await checkLetter(lines, paragraphs);

    const sourced: SourcedLetter = {
      version: 2,
      gaps: before?.gaps || [],
      paragraphs: paragraphs.map((text, i) => {
        const lower = text.toLowerCase();
        const sources = old.filter((s) => lower.includes(s.phrase.toLowerCase()));
        const unsupported = flagged.filter((f) => f.p === i).map(({ phrase, why }) => ({ phrase, why }));
        return { text, sources, ...(unsupported.length ? { unsupported } : {}) };
      }),
    };
    const content = paragraphs.join("\n\n");
    const wordCount = content.split(/\s+/).length;
    const { error } = await supabase
      .from("cover_letters")
      .update({ content, structured_content: { ...((letter.structured_content as object) || {}), sourced, wordCount }, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw new Error(error.message);

    return NextResponse.json({ success: true, content, sourced });
  } catch (error) {
    console.error("Letter check error:", error);
    return NextResponse.json({ error: "We couldn't read it back. Try again." }, { status: 500 });
  }
}
