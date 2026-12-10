# Rejectly redesign: to-do

Working list for the `redesign/hero` branch. Order matters: page design first,
content rewrite last. Check items off here as they ship.

## 1. Page design (in progress)

Every page is shown as an HTML simulation first, approved, then built.

- [x] Homepage (hero, why, try it, tools, proof, pricing, FAQ, guides, final CTA, footer)
- [x] `/ats-check`
- [x] Navbar
- [x] `/pricing`
- [x] `/blog` index
- [x] `/blog/[slug]` article page (reading bar with the yellow scan line, liquid-glass contents)
- [x] `/faq`
- [x] `/how-it-works`
- [x] `/cv-builder`: now the desk's page editor (`components/desk/Builder`, `pub` mode), opened on an
      original example (Maya Chen; the Gordon Freeman sample and photo are gone). Live grade from the
      19 checks, red pen per line, start empty, signup → auto-download
- [x] `/about`: origin letter, red-pen promises, code vs AI, anonymous team
- [x] `/contact`: letter form that really sends (/api/contact → hello@, Reply goes to the sender), topic hints, quick answers
- [x] `/resume/[role]` pages, rebuilt as first-job guides (`lib/roleExamples`, `components/resume-role`)
  - [x] Software Engineer (Daniel Park: 54 → 100)
  - [x] Data Analyst (Maya Chen: 63 → 100), Product Manager (Jordan Lee: 59 → 100),
        UX Designer (Amara Okafor: 41 → 100)
  - [x] Marketing (Priya Nair: 45 → 100), Project Manager (Marcus Johnson: 60 → 100),
        Sales Representative (Lucía Gómez: 45 → 100)
  - [x] Nurse (David Mensah: 42 → 100), Accountant (Omar Haddad: 54 → 100), Teacher
        (Jamal Wright: 41 → 100), Human Resources (Ryan Patel: 60 → 100), Business Analyst
        (Elena Petrova: 45 → 100)
  - [x] Old `RoleClient.tsx` and `lib/resumeRoles` removed
- [x] `/terms`, `/privacy`: rewritten with the owner (Bulbul Labs LLC, Wyoming law, no arbitration,
      liability cap, Pro fair use), "In short" summaries, shared `components/legal/LegalPage`
- [x] `/login`, `/signup`, `/forgot-password`, `/reset-password`: one pill (`components/desk/AuthDesk`),
      email then password, no name (read from the first resume). Context from ?redirect (builder
      draft, saved scan, pricing plan). Untested end to end: pricing → signup → Stripe checkout
      needs test keys. Sign up sends the welcome email.
- [x] 404 (red pen circles the missing part of the address) and error pages (torn page), `components/desk/Torn`
- [x] PDFs: the letter on the resume's letterhead, title/author set, `Name_Resume.pdf` /
      `Name_Cover_Letter_Company.pdf`, no photo (`components/desk/download.ts`)
- [x] Emails: white paper, receipt emails, welcome; FOMO cron and `/api/email/send` removed
- [ ] The app ("desk", `components/desk`), paper design:
  - [x] Jobs wallet (`/jobs`)
  - [x] Job page (`/jobs/[id]`), design B "one sheet": the resume is the screen, asks in the
        margin tied by pencil threads, missing asks on top in red, tailor in place, hold to
        compare, the letter is the sheet beneath. Tapping a yellow phrase opens the page onto
        the resume line it came from; an unbacked line opens onto the bare desk. Edit in place,
        "Download both". Degree, school, job title, employer and dates aren't marked.
  - [x] Matching: the summary is never proof (asks v3, `summaryOnly`)
  - [x] System font (SF) across the desk
  - [ ] Wait page (`/jobs/wait`) starts on the same sheet, so there's no layout jump after matching
  - [x] Letters page (`/cover-letters`), a folder of tabs
  - [x] Resumes page (`/cv`): the fixed resume with its story, hold for the original
  - [x] Account (`/account`, replaces Settings and Billing): the whole account is one receipt
  - [x] Builder (`/cv/builder`): write on the page
  - [ ] `/reports/[id]` redirect
  - [ ] Matching quality: the same posting can get different answers run to run (gpt-4o-mini);
        an ask answered only by a skills list is sometimes left unanswered
- [x] Merged into `main` (2026-12-10, at the owners' request)

## 2. Decisions waiting

- [ ] Dual scoring: the ATS Optimizer still scores with AI (`useAI: true`); the free scan
      uses the 19 deterministic checks. Recommendation: deterministic everywhere.
- [ ] `/api/ats/parse` runs an AI "is this a resume?" check on every upload: 5–8 s and a
      small cost, no auth, no rate limit. Rate-limit it or drop it.
- [ ] Make the `cv-files` storage bucket private and serve files through signed URLs.
      **Do this before launch marketing**: files sit at `userId/timestamp-name` in a public bucket,
      and the Privacy Policy deliberately doesn't claim access control until this is fixed.
- [ ] The free-report follow-up email (`api/cron/fomo-email`) has no unsubscribe link. Add one
      (CAN-SPAM, GDPR). The Privacy Policy tells people to reply to stop it meanwhile.
- [ ] The follow-up cron runs once a day (`vercel.json`, 00:00) but only looks at reports made
      2–3 hours earlier, so it emails almost no one. Decide: fix the window or remove the email.
- [ ] Google Analytics loads for everyone with no consent banner. EU/UK visitors need consent
      for analytics cookies: add a banner, or switch to cookieless analytics.
- [ ] Upsell numbers on `reports/[id]` can't be verified: replace or remove.
- [ ] Main `.env.local` uses live Stripe keys: switch local development to test keys.
- [ ] Roll the Stripe test key that was shared in chat.
- [ ] Roll the OpenAI API key that was shared in chat, then update `OPENAI_API_KEY` on Vercel.
- [x] Pro fair use: 150 runs per billing period (`lib/credits` hasProRunsLeft, counted from
      Pro reports + ATS Optimizer results). No active subscribers when it shipped, so no notice
      was needed. Known gap: deleting reports frees runs.
- [ ] Try gpt-6-luna prompt by prompt (cover letter, interview prep first). A blanket
      switch broke `/api/analyze/free` before (2d5919c: long JSON hit the token limit,
      ~30 s per call). Measure accuracy, time and tokens on sample CVs before moving any.
- [ ] `AI_CONFIG.model` in `lib/constants.ts` (default gpt-5.4-mini) is unused; the real
      defaults live in `lib/ai/client.ts`. Remove it so nobody reads the wrong one.
- [ ] Contact form says "We couldn't send that": `/api/contact` answers 502 when the
      email can't go out. Locally `RESEND_API_KEY` is missing from `.env.local`; on a
      deployed preview check the env var and that Resend accepts `hello@rejectly.pro` as
      the sender. Send one test message after the fix.

- [x] Scorer bug: "Consistent date format" only accepted full month names, so every resume from
      our own builder ("Aug 2021") lost 6 points. Fixed in cfd5375; homepage demo after score 87 → 93.
- [ ] Scorer gap: "Quantified achievements" only counts %, $, "N+", "Nx" and "1,000"-style
      numbers; "120 students" or "9 seconds" don't count. Decide whether plain counts should.

- [x] Scorer gap: "Extractable skills" only knew tech and marketing terms. Added data and
      business analysis, PM, sales, design, healthcare, education, HR and finance terms.
- [ ] Scorer: `HARD_SKILLS` matches substrings, so short terms over-count ("go" in "good",
      "rest" in "restaurant", "sem" in "semester"). Switch to word-boundary matching, then
      re-check every score the site states (hero demo, how-it-works, role pages).

## 3. Content rewrite (last)

Do this after every page above is designed. Rules: no invented statistics, no
"bypass" / "beat the bots" framing, facts must match the product (19 checks, credits
never expire, untouched packs refunded within 14 days).

- [ ] "The Ultimate Guide to Bypassing ATS Bots for Your First Job (2026)": rewrite title
      and body, keep the URL
- [ ] "How to Beat ATS in 2026: The Complete Guide": remove the unsourced "reject 85% of
      resumes" claim and the "beat" framing
- [ ] "What is ATS? Understanding Why Your Resume Gets Rejected": "how to beat them"
- [ ] Posts with 2025 in the title: update or retitle ("How to Create the Perfect Resume
      in 2025", "Resume Keywords: The Ultimate Guide to Getting Past ATS in 2025",
      "How to Write a Cover Letter That Actually Gets You Hired in 2025")
- [ ] Three overlapping keyword guides (`resume-keywords-by-industry-ats`,
      `ats-resume-keywords-guide`, `resume-keywords-ultimate-guide-ats-2025`): merge into
      one, redirect the others
- [ ] Two cover letter guides: merge, redirect the other
- [ ] Put `ultimate-guide-bypassing-ats-first-job` back into "Keep reading" after its rewrite
      (`NOT_RECOMMENDED` in `app/(marketing)/blog/[slug]/page.tsx`)
- [ ] Off-topic posts (`how-to-get-paid-in-usd-abroad`,
      `best-countries-work-remotely-salary-cost`): keep, move, or unpublish
- [ ] Reading times stored in the database are inflated (the article page now computes them
      from word count; the stored column is unused and can be fixed or dropped)
- [ ] Re-check every post for numbers it can't source
- [ ] "How ATS Parses Your Resume": source or drop "98% of Fortune 500 companies"

## Night of 2026-12-09: simulations and brain audit
Report (Turkish) with all sims: https://claude.ai/artifact/RYqMSKJEfuccwnfDrJsuhP
Night 2 added public-page sims (home, how-it-works, about, pricing) and v2 of account, builder, auth/404.
All sims APPROVED 2026-12-09; copies in design/sims/. Build them next. Brain-audit fixes are parked.
- [ ] Change the live homepage hero "Get past the bot" (claims policy).
- [ ] About page: owners approve the founders' letter and signature.
- [ ] Ship how-it-works redesign only after the scan fixes (section detection, columns, plain numbers).
Sims awaiting the owners' verdict: match moment (no /jobs/wait), letters (folder tabs),
resumes (story + hold for original), account (credits as a receipt), builder (write on the
page), smalls (auth pill, 404, error, PDFs, emails).

Before ads:
- [ ] Fabricated testimonials in `reports/[id]/page.tsx:3077` (gone once /reports redirects)
- [ ] Redirect `/reports/[id]`→`/jobs/[id]`, `/reports`→`/jobs`, `/analyze`→`/jobs?paste=1`; fix links in `lib/email.ts`, OnboardingWizard, `cv/page.tsx`
- [ ] Builder sample is Gordon Freeman (Half-Life): replace in `components/cv-builder/store.ts`, delete `/gordon-freeman.png`
- [ ] `cv/page.tsx:1969` calls `generatePDF` without data: built CVs never download, toast says success
- [ ] Welcome email subject "get past the robot filter"; delete unused `sendReportReadyEmail` / `sendFreeReportFOMOEmail`
- [ ] Prose postings collapse to one ask: `asks.ts` dedupes by the posting line; dedupe by the ask quote, skip benefits in prose
- [ ] Match grade varies up to 28 points on the same input and contradicts the asks: compute it from the asks
- [ ] Free scan: sections found anywhere in the text (a cover letter scores 76); two-column tables pass single-column; plain counts ("24 students") not seen as numbers; skills matched as substrings ("good" = Go); "it" flagged as IT
Later:
- [ ] Skills-list answers as a third state ("listed, not shown"); looser education "related" match
- [ ] Entry-level anomaly check throws a 500 instead of retrying
- [ ] Delete `getPercentile` / `getPercentileMessage` (invented percentiles)
- [ ] Optimizer PDF photo off by default; PDF title/author metadata; resume filename without company
