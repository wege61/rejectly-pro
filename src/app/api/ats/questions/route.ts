import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { openai, AI_MODEL } from "@/lib/ai/client";

/*
 * The "blanks" on the page before a fix: up to two lines of the resume that would be
 * stronger with a number only the user knows. The answers go to /api/ats/optimize as
 * userProvidedMetrics, keyed by the line, so the rewrite never has to invent one.
 */

export interface Blank {
  /** The resume line, exactly as written. */
  line: string;
  /** Margin question, a few words. */
  question: string;
  /** Words that lead into the blank on the page, e.g. "for a team of". */
  before: string;
  /** Words after the blank, e.g. "records". */
  after: string;
  /** Hint shown inside the empty blank. */
  hint: string;
}

const prompt = (cvText: string) => `You help a student finish their resume. Find the 1 or 2 lines in it that describe work they did but have NO number at all, where one number they surely know would make the line much stronger (team size, how many records, customers, people, hours a week, events, reports). Skip any line that already has a digit, a %, $, or a time span. Skip headings, contact details, skills lists and education.

For each, return:
- "line": the line copied EXACTLY, character for character.
- "question": the question for the margin, max 6 words, friendly, e.g. "How many people? Only you know."
- "before": 1–4 words to append after the line that lead into the number, e.g. "for a team of" or "·". Must read naturally followed by the number.
- "after": 0–2 words after the number, e.g. "records", or "".
- "hint": a realistic example answer, digits only or a short number phrase, e.g. "8" or "12,000".

Never ask about something the line does not already say. If no line fits, return an empty list.

Respond with JSON only: {"blanks":[{"line":"","question":"","before":"","after":"","hint":""}]}

RESUME:
"""
${cvText.slice(0, 12000)}
"""`;

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { cvText } = (await request.json().catch(() => ({}))) as { cvText?: string };
  if (!cvText || cvText.trim().length < 20) {
    return NextResponse.json({ error: "cvText is required" }, { status: 400 });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: AI_MODEL,
      messages: [{ role: "user", content: prompt(cvText) }],
      temperature: 0.2,
      max_completion_tokens: 600,
      response_format: { type: "json_object" },
    });
    const raw = JSON.parse(completion.choices[0].message.content || "{}") as { blanks?: Partial<Blank>[] };
    const blanks: Blank[] = (raw.blanks ?? [])
      .filter((b): b is Blank => typeof b?.line === "string" && typeof b?.question === "string")
      .map((b) => ({
        line: b.line.trim(),
        question: b.question.trim(),
        before: (b.before ?? "").trim(),
        after: (b.after ?? "").trim(),
        hint: (b.hint ?? "").trim(),
      }))
      // Only lines that are really on the page, and none that already carry a number.
      .filter((b) => b.line.length > 0 && cvText.includes(b.line) && !/\d/.test(b.line))
      .slice(0, 2);
    return NextResponse.json({ blanks });
  } catch (error) {
    // The blanks are optional: without them the fix still runs.
    console.error("ATS questions error:", error);
    return NextResponse.json({ blanks: [] });
  }
}
