"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import { MISTAKE_TAG } from "@/lib/roleExamples/copy";
import { plainCV } from "@/lib/roleExamples/plain";
import type { Mistake, RoleExample } from "@/lib/roleExamples/types";
import { storyCV, type RoleStory as Story } from "@/lib/roleExamples/stories";
import type { StoryScores } from "@/lib/roleExamples/stories/score";
import { PublicFoot, PublicShell } from "@/components/public/Public";
import { RoleStory } from "./RoleStory";

/*
 * /resume/[role]: a first-job resume guide built around one fictional new
 * grad's resume, fixed in three passes (RoleStory), then the common mistakes,
 * myths, the order of sections and the skills posts ask for. Every score on the
 * page comes from stories/score.ts.
 */

const Root = styled.div`
  color: var(--rj-ink);
  font-family: var(--rj-font);
  -webkit-font-smoothing: antialiased;

  .title { margin: 0; font-size: clamp(30px, 6.4vw, 48px); font-weight: 700; line-height: 1.05; letter-spacing: -0.045em; color: var(--rj-ink); text-wrap: balance; }
  .lede { margin: 14px 0 0; max-width: 36em; font-size: 17px; line-height: 1.55; color: var(--rj-ink-2); }
`;

const In = styled.div`
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 max(20px, env(safe-area-inset-right, 0px)) 72px max(20px, env(safe-area-inset-left, 0px));

  @media (min-width: 640px) { padding: 0 40px 96px; }
`;

const Sec = styled.section`
  margin-top: 96px;

  @media (min-width: 1000px) { margin-top: 128px; }
`;

const Cols = styled.div`
  margin-top: 32px;
  display: grid;
  gap: 14px;

  @media (min-width: 900px) { grid-template-columns: repeat(3, 1fr); gap: 16px; }

  > div { padding: 22px; border-radius: 22px; background: var(--rj-surface); box-shadow: 0 0 0 1px var(--rj-line); }
  h3 { margin: 0; font-size: 20px; letter-spacing: -0.025em; color: var(--rj-ink); }
  > div > p { margin: 6px 0 0; font-size: 14px; line-height: 1.5; color: var(--rj-ink-2); }
  ul { list-style: none; margin: 16px 0 0; padding: 0; }
  li { padding: 12px 0; display: grid; gap: 4px; border-top: 1px solid var(--rj-line); }
  li b { font-size: 15px; font-weight: 600; color: var(--rj-ink); }
  li span { font-size: 14px; line-height: 1.5; color: var(--rj-ink-2); }
  em { justify-self: start; margin-top: 2px; padding: 3px 7px; border-radius: 6px; font: 600 10px/1.2 var(--rj-font); font-style: normal; color: var(--rj-ink-2); box-shadow: inset 0 0 0 1.2px var(--rj-line); }
  em.check { color: #0d0e10; background: var(--rj-hl); box-shadow: none; }
  em.see { color: var(--rj-ink); background: color-mix(in srgb, var(--rj-ink) 7%, transparent); box-shadow: none; }
`;

const Myths = styled.div`
  margin-top: 32px;
  display: grid;
  gap: 14px;

  @media (min-width: 900px) { grid-template-columns: repeat(3, 1fr); gap: 16px; }

  article { padding: 22px; border-radius: 22px; display: grid; gap: 12px; align-content: start; background: var(--rj-surface); box-shadow: 0 0 0 1px var(--rj-line); }
  .belief { margin: 0; font-size: 18px; font-weight: 650; line-height: 1.35; letter-spacing: -0.02em; color: var(--rj-ink); }
  .belief::before { content: "“"; } .belief::after { content: "”"; }
  .truth { margin: 0; padding-top: 12px; border-top: 1px solid var(--rj-line); font-size: 15px; line-height: 1.55; color: var(--rj-ink-2); }
  .truth b { display: block; margin-bottom: 4px; font: 600 10px/1.4 var(--rj-font); color: var(--rj-ink-3); }
`;

const Order = styled.ol`
  margin: 32px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
  counter-reset: o;

  @media (min-width: 900px) { grid-template-columns: repeat(4, 1fr); gap: 14px; }

  li { padding: 20px; border-radius: 20px; background: var(--rj-surface); box-shadow: 0 0 0 1px var(--rj-line); counter-increment: o; }
  li::before { content: counter(o); font: 500 12px var(--rj-font); color: var(--rj-ink-3); }
  b { display: block; margin-top: 8px; font-size: 18px; letter-spacing: -0.02em; color: var(--rj-ink); }
  span { display: block; margin-top: 6px; font-size: 14px; line-height: 1.5; color: var(--rj-ink-2); }
`;

const Chips = styled.div`
  margin-top: 28px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  span { height: 38px; padding: 0 14px; display: inline-flex; align-items: center; border-radius: 999px; font: 500 14.5px var(--rj-font); color: var(--rj-ink); background: var(--rj-surface); box-shadow: inset 0 0 0 1px var(--rj-line); }
`;

const Match = styled.div`
  margin-top: 20px;
  padding: 18px 20px;
  border-radius: 20px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--rj-surface);
  box-shadow: 0 0 0 1px var(--rj-line);

  p { margin: 0; max-width: 36em; font-size: 15px; line-height: 1.5; color: var(--rj-ink-2); }
  p b { color: var(--rj-ink); }
  a { height: 46px; padding: 0 20px; display: inline-flex; align-items: center; border-radius: 999px; font: 600 15px var(--rj-font); color: var(--rj-btn-ink); background: var(--rj-btn); text-decoration: none; }
  a:hover { color: var(--rj-btn-ink); }
  a:focus-visible { outline: 2px solid var(--rj-ink); outline-offset: 3px; }
`;

const End = styled.section`
  margin-top: 112px;
  padding: 40px 24px;
  border-radius: 28px;
  display: grid;
  gap: 18px;
  background: var(--rj-bridge);

  @media (min-width: 640px) { padding: 56px; }

  .title { margin: 0; color: var(--rj-bridge-ink); }
  .title mark { color: #0d0e10; }
  p { margin: 0; max-width: 34em; font-size: 16px; line-height: 1.55; color: var(--rj-bridge-ink-2); }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; }
  .go { height: 50px; padding: 0 22px; border: 0; border-radius: 999px; font: 600 16px var(--rj-font); color: #0d0e10; background: #f2f2ef; cursor: pointer; }
  .go:focus-visible, .ln:focus-visible { outline: 2px solid var(--rj-bridge-ink); outline-offset: 3px; }
  .ln { font: 600 15px var(--rj-font); color: var(--rj-bridge-ink); text-underline-offset: 4px; }
  .ln:hover { color: var(--rj-bridge-ink); }
`;

const Others = styled.nav`
  margin-top: 40px;

  p { margin: 0 0 12px; font: 500 11.5px var(--rj-font); color: var(--rj-ink-3); }
  div { display: flex; flex-wrap: wrap; gap: 8px; }
  a { height: 36px; padding: 0 14px; display: inline-flex; align-items: center; border-radius: 999px; font: 500 14px var(--rj-font); color: var(--rj-ink); text-decoration: none; background: color-mix(in srgb, var(--rj-ink) 5%, transparent); }
  a:hover { color: var(--rj-ink); background: color-mix(in srgb, var(--rj-ink) 9%, transparent); }
  a:focus-visible { outline: 2px solid var(--rj-ink); outline-offset: 2px; }
`;

function MistakeCol({ title, text, items }: { title: string; text: string; items: Mistake[] }) {
  return (
    <div>
      <h3>{title}</h3>
      <p>{text}</p>
      <ul>
        {items.map((m) => (
          <li key={m.title}><b>{m.title}</b><span>{m.text}</span><em className={m.tag}>{MISTAKE_TAG[m.tag]}</em></li>
        ))}
      </ul>
    </div>
  );
}

export function RolePage({ slug, example, story, scores, menu }: { slug: string; example: RoleExample; story: Story; scores: StoryScores; menu: { slug: string; label: string }[] }) {
  const router = useRouter();
  const name = story.name.split(" ")[0];
  const role = example.title.toLowerCase();
  const [step, setStep] = useState(0);
  const onStep = useCallback((k: number) => setStep(k), []);

  // Open the finished resume in the builder; the visitor edits from there.
  const edit = () => {
    // Don't silently replace a resume the visitor has been writing.
    let current: { contact?: { name?: string } } | null = null;
    try {
      current = JSON.parse(localStorage.getItem("rj-builder-public") || "null");
    } catch {
      current = null;
    }
    const theirs = current?.contact?.name?.trim() && current.contact.name !== "Maya Chen" && current.contact.name !== story.name;
    if (theirs && !window.confirm(`This replaces the resume in your builder (${current!.contact!.name}) with ${name}’s example. Continue?`)) return;
    localStorage.setItem("rj-builder-public", JSON.stringify(plainCV(storyCV(story))));
    router.push(ROUTES.PUBLIC.CV_BUILDER);
  };

  const g = scores.g[Math.min(step, 3)];
  const notes = ["Three passes ahead. Keep scrolling.", "Readable. Two passes to go.", "Searchable. One pass to go.", "Done. Same person, same experience."];
  const pill = (
    <div className="pb-pane">
      <span className="pb-tx">
        <b>{g} of 100</b>
        <small className="pb-hide-p">{step === 4 ? (g === 100 ? "100 means all 19 checks pass. It isn’t a chance of being hired." : `${g} of 100 on the 19 checks. It isn’t a chance of being hired.`) : notes[step]}</small>
      </span>
      <button type="button" className="pb-btn" onClick={edit}>Start from {name}’s resume</button>
    </div>
  );

  const mistakes = example.mistakes.read.length + example.mistakes.match.length + example.mistakes.reader.length;

  return (
    <PublicShell current="guides" pill={pill}>
      <RoleStory slug={slug} story={story} scores={scores} menu={menu} onStep={onStep} />
      <Root>
        <In>
          <Sec aria-labelledby="mistakes-title">
            <h2 className="title" id="mistakes-title">{mistakes === 12 ? "Twelve" : mistakes} common mistakes, and who they trip up.</h2>
            <p className="lede">Most of these won’t get a resume rejected on their own. They make it harder to read, harder to find, or easier to skip. Each one says whether our scan checks it, whether you can see it above, or whether it’s simply good practice.</p>
            <Cols>
              <MistakeCol title="Can’t be read" text="The ATS gets the text wrong or doesn’t get it at all." items={example.mistakes.read} />
              <MistakeCol title="Can’t be matched" text="The text is there, but searches and filters miss it." items={example.mistakes.match} />
              <MistakeCol title="Loses the reader" text="A person reads it next, usually in seconds." items={example.mistakes.reader} />
            </Cols>
          </Sec>

          <Sec aria-labelledby="myths-title">
            <h2 className="title" id="myths-title">Things that seem to help, and don’t.</h2>
            <p className="lede">Common advice, often repeated, that works against a first resume.</p>
            <Myths>
              {example.myths.map((m) => (
                <article key={m.belief}>
                  <p className="belief">{m.belief}</p>
                  <p className="truth"><b>What’s true</b>{m.truth}</p>
                </article>
              ))}
            </Myths>
          </Sec>

          <Sec aria-labelledby="order-title">
            <h2 className="title" id="order-title">How a first {role} resume is laid out.</h2>
            <Order>{example.order.map((o) => <li key={o.title}><b>{o.title}</b><span>{o.text}</span></li>)}</Order>
          </Sec>

          <Sec aria-labelledby="skills-title">
            <h2 className="title" id="skills-title">Skills you’ll often see in entry-level posts.</h2>
            <p className="lede">A starting point, not a checklist. Use the ones the post asks for and you’ve actually used.</p>
            <Chips>{example.skills.map((x) => <span key={x}>{x}</span>)}</Chips>
            <Match>
              <p><b>Every post asks for different words.</b> Paste one and see which of its keywords your resume has and which are missing. Free.</p>
              <Link href="/#demo">Try the job match</Link>
            </Match>
          </Sec>

          <End aria-labelledby="end-title">
            <h2 className="title" id="end-title">Start from {name}’s resume. Make it yours.</h2>
            <p>Open the example in the resume builder, replace the details with yours, and watch the score as you go. No account until you download.</p>
            <div className="acts">
              <button className="go" type="button" onClick={edit}>Edit this example</button>
              <Link className="ln" href={ROUTES.PUBLIC.ATS_CHECK}>Or scan the resume you have</Link>
            </div>
          </End>

          <Others aria-label="Other roles">
            <p>Other first-job resumes</p>
            <div>{menu.filter((o) => o.slug !== slug).map((o) => <Link key={o.slug} href={`/resume/${o.slug}`}>{o.label}</Link>)}</div>
          </Others>
        </In>
      </Root>
      <div style={{ padding: "0 20px 140px" }}><PublicFoot /></div>
    </PublicShell>
  );
}

export default RolePage;
