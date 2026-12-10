import type { SupabaseClient } from "@supabase/supabase-js";
import { openai, AI_MODEL } from "@/lib/ai/client";
import { generateSystematicScoringPrompt } from "@/lib/ai/prompts";
import { ScoreBreakdown, normalizeScoreBreakdown } from "@/types/scoreBreakdown";

export class MatchError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/**
 * The free match: scores one resume against one or more postings and saves the report.
 * Shared by /api/analyze/free and /api/jobs/match.
 */
export async function runFreeAnalysis(supabase: SupabaseClient, userId: string, cvId: string, jobIds: string[]) {
  const { data: cvDoc, error: cvError } = await supabase
    .from("documents")
    .select("*")
    .eq("id", cvId)
    .eq("user_id", userId)
    .eq("type", "cv")
    .single();
  if (cvError || !cvDoc) throw new MatchError("CV not found", 404);

  const { data: jobDocs, error: jobError } = await supabase
    .from("documents")
    .select("*")
    .in("id", jobIds)
    .eq("user_id", userId)
    .eq("type", "job");
  if (jobError || !jobDocs || jobDocs.length === 0) throw new MatchError("Jobs not found", 404);

  const prompt = generateSystematicScoringPrompt(
    cvDoc.text,
    jobDocs.map((job) => job.text)
  );

  const completion = await openai.chat.completions.create({
    model: AI_MODEL,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.2, // Very low temperature for deterministic, consistent scoring
    max_completion_tokens: 4000, // Enough room for detailed breakdown without truncation
    response_format: { type: "json_object" },
  });

  const rawScoreBreakdown: ScoreBreakdown = JSON.parse(completion.choices[0].message.content || "{}");

  // Normalize the score breakdown to handle both v1 and v2 formats
  const scoreBreakdown = normalizeScoreBreakdown(rawScoreBreakdown);

  // Extract missing keywords from all components (supports both old and new formats)
  const missingKeywords: string[] = [];
  Object.values(scoreBreakdown.components).forEach((component) => {
    if (!component) return;
    if (component.missingItems) missingKeywords.push(...component.missingItems);
    if (component.missingSkills) {
      component.missingSkills.forEach((skill) => {
        if (skill.required) missingKeywords.push(skill.skill);
      });
    }
    if (component.requirementsNotMet) missingKeywords.push(...component.requirementsNotMet);
  });
  const uniqueMissingKeywords = [...new Set(missingKeywords)].slice(0, 10);

  const finalScore = scoreBreakdown.finalScore || scoreBreakdown.calculation?.finalScore || 0;

  // --- SANITY BOUNDS CHECK FOR ENTRY-LEVEL PROFILES ---
  const jobAnalysis = scoreBreakdown.jobAnalysis;
  const isEntryLevelJob = jobAnalysis?.requiredYears === 0 || jobAnalysis?.detectedLevel === "entry" || jobAnalysis?.detectedLevel === "junior";
  if (isEntryLevelJob) {
    const eduDetails = scoreBreakdown.components.educationCerts?.details;
    const edScore = typeof eduDetails === "object" ? eduDetails?.educationScore : 0;
    const isRelatedEdu = edScore !== undefined && edScore >= 4; // 6=exact, 4=related

    const hardSkillsDetails = scoreBreakdown.components.hardSkills?.details || scoreBreakdown.components.skillsMatch?.details;
    const skillsMatchRatio =
      typeof hardSkillsDetails === "object" && hardSkillsDetails?.requiredSkillsTotal && hardSkillsDetails.requiredSkillsTotal > 0
        ? (hardSkillsDetails.requiredSkillsMatched || 0) / hardSkillsDetails.requiredSkillsTotal
        : 0;

    if (isRelatedEdu && skillsMatchRatio >= 0.6 && finalScore < 55) {
      console.error("Anomaly detected: Entry-level score sanity bounds failed.", JSON.stringify(scoreBreakdown, null, 2));
      throw new Error("Anomaly detected: Score falls below entry-level sanity bounds.");
    }
  }

  const { data: report, error: reportError } = await supabase
    .from("reports")
    .insert({
      user_id: userId,
      cv_id: cvId,
      job_ids: jobIds,
      fit_score: Math.round(finalScore),
      summary_free: scoreBreakdown.summary || "",
      keywords: { missing: uniqueMissingKeywords },
      score_breakdown: scoreBreakdown,
      pro: false,
    })
    .select()
    .single();

  if (reportError) throw new Error(`Failed to save report: ${reportError.message}`);

  return { report, scoreBreakdown, missingKeywords: uniqueMissingKeywords };
}
