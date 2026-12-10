import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { openai, AI_MODEL } from "@/lib/ai/client";
import { generateCoverLetterPrompt } from "@/lib/ai/prompts";
import { resumeLines, writeLetter, type Length, type Tone } from "@/lib/letters/sourced";
import { jobLabel, stillMissing, type MissingSkill } from "@/components/desk/jobData";
import type { Asks } from "@/lib/match/asks";
import type { GeneratedCV } from "@/types/cv";

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get request body
    const {
      reportId,
      existingLetterId, // If provided, update existing letter instead of creating new
      tone = 'professional',
      length = 'medium',
      language = 'en',
      template = 'standard',
      customizationFields
    } = await request.json();

    if (!reportId) {
      return NextResponse.json(
        { error: "Report ID required" },
        { status: 400 }
      );
    }

    // Fetch report with CV and job data
    const { data: report, error: reportError } = await supabase
      .from("reports")
      .select("*, cv:documents!cv_id(*)")
      .eq("id", reportId)
      .eq("user_id", user.id)
      .single();

    if (reportError || !report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    // Check if report is premium
    if (!report.pro) {
      return NextResponse.json(
        { error: "Cover letters are only available for premium reports" },
        { status: 403 }
      );
    }

    // Fetch job documents
    const jobIds = report.job_ids as string[];
    const { data: jobDocs, error: jobError } = await supabase
      .from("documents")
      .select("*")
      .in("id", jobIds)
      .eq("user_id", user.id)
      .eq("type", "job");

    if (jobError || !jobDocs || jobDocs.length === 0) {
      return NextResponse.json({ error: "Jobs not found" }, { status: 404 });
    }

    // Use the first job for cover letter (or primary job if multiple)
    const primaryJob = jobDocs[0];

    // Extract candidate name from CV or generated CV
    let candidateName = "Candidate";
    if (report.generated_cv && report.generated_cv.contact && report.generated_cv.contact.name) {
      candidateName = report.generated_cv.contact.name;
    } else {
      // Try to extract from CV text (simple heuristic)
      const cvText = report.cv.text;
      const nameMatch = cvText.match(/^([A-Z][a-z]+ [A-Z][a-z]+)/m);
      if (nameMatch) {
        candidateName = nameMatch[1];
      }
    }

    // Extract company name from job posting
    let companyName = "Company";
    const companyMatch = primaryJob.text.match(/Company:\s*([^\n]+)/i) ||
                        primaryJob.text.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+is\s+(?:looking|seeking|hiring)/);
    if (companyMatch) {
      companyName = companyMatch[1].trim();
    }

    // English letters are written from the resume's own lines, each claim with its source.
    if (language === "en") {
      const breakdown = (report.score_breakdown || {}) as { asks?: Asks; components?: { hardSkills?: { missingSkills?: MissingSkill[] } } };
      const cv = (report.generated_cv as GeneratedCV | null) || null;
      const label = jobLabel(breakdown.asks, primaryJob.title || "");
      const gaps = cv ? stillMissing(breakdown.components?.hardSkills?.missingSkills, cv, breakdown.asks).slice(0, 3) : [];
      const { content, letter } = await writeLetter(resumeLines(cv, report.cv?.text || ""), primaryJob.text, {
        name: cv?.contact?.name || candidateName,
        company: label.company,
        role: label.role,
        tone: (["professional", "friendly", "formal"].includes(tone) ? tone : "professional") as Tone,
        length: (["short", "medium", "long"].includes(length) ? length : "medium") as Length,
        gaps,
      });
      const wordCount = letter.paragraphs.reduce((n, p) => n + p.text.split(/\s+/).length, 0);
      const row = { content, tone, length, language, template, structured_content: { sourced: letter, wordCount }, customization_fields: customizationFields || null };
      const saved = existingLetterId
        ? await supabase.from("cover_letters").update({ ...row, updated_at: new Date().toISOString() }).eq("id", existingLetterId).eq("user_id", user.id).select().single()
        : await supabase.from("cover_letters").insert({ ...row, user_id: user.id, report_id: reportId, job_id: primaryJob.id }).select().single();
      if (saved.error) console.error("Error saving cover letter:", saved.error);
      return NextResponse.json({
        success: true,
        coverLetter: { id: saved.data?.id, content, wordCount, keyHighlights: [], paragraphs: null, sourced: letter, tone, length, language, template },
      });
    }

    // Other languages: the earlier writer.
    const prompt = generateCoverLetterPrompt(
      report.cv.text,
      primaryJob.text,
      candidateName,
      companyName,
      primaryJob.title,
      tone as 'professional' | 'friendly' | 'formal',
      length as 'short' | 'medium' | 'long',
      language as 'en' | 'tr',
      template as 'standard' | 'story_driven' | 'technical_focus' | 'results_oriented' | 'career_change' | 'short_intro',
      customizationFields
    );

    const completion = await openai.chat.completions.create({
      model: AI_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.8,
      max_completion_tokens: 3000, // Increased for structured response
      response_format: { type: "json_object" },
    });

    let result;
    try {
      const content = completion.choices[0].message.content || "{}";
      result = JSON.parse(content);

      // Validate required fields
      if (!result.content || !result.wordCount) {
        throw new Error("Invalid AI response: missing required fields");
      }
    } catch (parseError) {
      console.error("JSON parse error:", parseError);
      console.error("Raw AI response:", completion.choices[0].message.content);

      // Fallback: try to extract at least the content
      const content = completion.choices[0].message.content || "";
      result = {
        content: content,
        wordCount: content.split(/\s+/).length,
        keyHighlights: [],
        paragraphs: null
      };
    }

    // Save or update cover letter in database
    let coverLetter;
    let saveError;

    if (existingLetterId) {
      // Update existing cover letter
      const { data, error } = await supabase
        .from("cover_letters")
        .update({
          content: result.content,
          tone,
          length,
          language,
          template,
          structured_content: result.paragraphs ? {
            paragraphs: result.paragraphs,
            keyHighlights: result.keyHighlights,
            wordCount: result.wordCount
          } : null,
          customization_fields: customizationFields || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingLetterId)
        .eq("user_id", user.id)
        .select()
        .single();

      coverLetter = data;
      saveError = error;
    } else {
      // Create new cover letter
      const { data, error } = await supabase
        .from("cover_letters")
        .insert({
          user_id: user.id,
          report_id: reportId,
          job_id: primaryJob.id,
          content: result.content,
          tone,
          length,
          language,
          template,
          structured_content: result.paragraphs ? {
            paragraphs: result.paragraphs,
            keyHighlights: result.keyHighlights,
            wordCount: result.wordCount
          } : null,
          customization_fields: customizationFields || null,
        })
        .select()
        .single();

      coverLetter = data;
      saveError = error;
    }

    if (saveError) {
      console.error("Error saving cover letter:", saveError);
      // Continue even if save fails - return the generated content
    }

    return NextResponse.json({
      success: true,
      coverLetter: {
        id: coverLetter?.id,
        content: result.content,
        wordCount: result.wordCount,
        keyHighlights: result.keyHighlights,
        paragraphs: result.paragraphs,
        tone,
        length,
        language,
        template,
      },
    });
  } catch (error) {
    console.error("Cover letter generation error:", error);

    return NextResponse.json(
      { error: "Failed to generate cover letter. Please try again." },
      { status: 500 }
    );
  }
}
