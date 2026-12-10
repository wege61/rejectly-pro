import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { analyzeRequestSchema, validateRequest } from "@/lib/validations";
import { MatchError, runFreeAnalysis } from "@/lib/match/freeAnalysis";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateRequest(analyzeRequestSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { cvId, jobIds } = validation.data;
    const { report, scoreBreakdown, missingKeywords } = await runFreeAnalysis(supabase, user.id, cvId, jobIds);

    return NextResponse.json({
      success: true,
      report: {
        id: report.id,
        fitScore: report.fit_score,
        summary: report.summary_free,
        missingKeywords,
        scoreBreakdown,
        createdAt: report.created_at,
      },
    });
  } catch (error) {
    if (error instanceof MatchError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Free analysis error:", error);
    return NextResponse.json({ error: "Failed to generate analysis. Please try again." }, { status: 500 });
  }
}
