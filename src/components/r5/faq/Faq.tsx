"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import { FAQ_TOPICS } from "@/components/faq/content";
import { Foot, PillText, Shell } from "../Shell";
import { Letter, letterCss, letterReady, Posted, sendLetter, EMAIL } from "../letter";

/*
 * /faq. The headline is the search field. The answers are big, the questions small; matching
 * words are marked. A question we have no answer for becomes a letter to us, already written.
 */

const Root = styled(Shell)`
${letterCss}
.top { padding: 20vh 0 0; }
.ask { position: relative; display: block; }
.ask input { display: block; width: 100%; padding: 0 0 14px; border: 0; border-bottom: 2px solid rgba(13,14,16,.12); border-radius: 0; outline: 0; background: none; font: 700 clamp(46px, 7vw, 108px)/1.05 var(--ui); letter-spacing: -.05em; color: var(--ink); caret-color: var(--hl-ink); -webkit-appearance: none; appearance: none; }
.ask input::-webkit-search-cancel-button { display: none; }
.ask input::placeholder { color: var(--ink); opacity: 1; }
.ask input:focus::placeholder { color: rgba(13,14,16,.22); }
.ask input:focus { border-color: var(--ink); }
.hint { margin-top: 16px; font-size: 16px; color: var(--ink-3); }

/* the answers are big; the questions are small */
.list { padding: 10vh 0 6vh; }
.grph { margin: 10vh 0 2vh; font: 600 16px var(--ui); color: var(--ink-3); }
.list > div:first-child .grph { margin-top: 0; }
.qa { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 40px; align-items: baseline; padding: 3.4vh 0; border-top: 1px solid rgba(13,14,16,.1); cursor: pointer; scroll-margin-top: 90px; }
.qa .a { font: 700 clamp(34px, 4.6vw, 68px)/1 var(--ui); letter-spacing: -.045em; }
.qa .a.red { color: var(--pen); }
.qa button { all: unset; display: block; font: 600 19px/1.35 var(--ui); cursor: pointer; }
.qa button:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
.qa .d { display: block; margin-top: 10px; font: 400 17px/1.55 var(--ui); color: var(--ink-2); max-height: 0; overflow: hidden; opacity: 0; transition: max-height .45s var(--ease), opacity .3s; }
.qa.open .d { max-height: 400px; opacity: 1; }
.qa mark { padding: 0 .08em; }
.none { padding: 4vh 0 8vh; display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); gap: 56px; align-items: start; }
.none h2 { margin: 0; font: 700 clamp(30px, 3.4vw, 48px)/1.05 var(--ui); letter-spacing: -.04em; }
.none p { margin: 14px 0 0; color: var(--ink-2); font-size: 18px; }
@media (max-width: 999px) {
  .qa { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .none { grid-template-columns: minmax(0, 1fr); gap: 26px; }
}
`;

const STOP = new Set("a an the i my me do does is it can how what will to of for on in and or you your be are".split(" "));
const dot = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty", "Twenty-one", "Twenty-two", "Twenty-three", "Twenty-four", "Twenty-five"];

function Hi({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "ig");
  return (
    <>
      {text.split(re).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))}
    </>
  );
}

export function Faq() {
  const all = useMemo(() => FAQ_TOPICS.flatMap((t) => t.items.map((x) => ({ ...x, topic: t.key, group: t.title }))), []);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("");
  const [body, setBody] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");

  // a link to one answer (/faq#refunds) opens it; ?q= fills the question
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("q");
    if (p) setQ(p);
    const h = window.location.hash.slice(1);
    if (h && all.some((x) => x.id === h)) {
      setOpen(h);
      setTimeout(() => document.getElementById(h)?.scrollIntoView({ block: "center" }), 300);
    }
  }, [all]);

  const words = q.trim().toLowerCase().split(/[^a-z0-9’']+/).filter((w) => w.length > 2 && !STOP.has(w));
  const hits = all.filter((x) => {
    if (!words.length) return true;
    const t = `${x.question} ${x.answer}`.toLowerCase();
    const n = words.filter((w) => t.includes(w)).length;
    return n === words.length || (words.length > 2 && n >= words.length - 1);
  });
  const none = words.length > 0 && hits.length === 0;
  const shownOpen = words.length && hits.length === 1 ? hits[0].id : open;

  // the unanswered question is the letter's first line, until you change the letter yourself
  const [own, setOwn] = useState(false);
  const letter = own ? body : q.trim();

  const send = async () => {
    if (!letterReady(letter, email) || sending) return;
    setSending(true);
    setErr("");
    const e = await sendLetter(letter, email);
    setSending(false);
    if (e) return setErr(e);
    setBody(letter);
    setSent(true);
  };

  const ready = letterReady(letter, email);
  const pill = sent ? (
    <>
      <PillText k="sent" b="Sent." s="While you wait: see what an ATS reads in your resume." />
      <Link className="btn" href={ROUTES.PUBLIC.ATS_CHECK}>
        Scan free
      </Link>
    </>
  ) : none ? (
    <>
      <PillText k={`l${ready}`} b={`To ${EMAIL}`} s={err || (ready ? "Ready when you are." : "Add your email to send it.")} />
      <button className="btn" type="button" disabled={!ready || sending} onClick={send}>
        {sending ? "Sending…" : "Send"}
      </button>
    </>
  ) : (
    <>
      <PillText k="q" b={`${all.length} answers`} s="Can’t find yours? Ask it above." />
      <button
        className="btn two"
        type="button"
        onClick={() => {
          window.scrollTo({ top: 0, behavior: "smooth" });
          document.querySelector<HTMLInputElement>(".ask input")?.focus({ preventScroll: true });
        }}
      >
        Write to us
      </button>
    </>
  );

  let last = "";
  return (
    <Root current="" pill={pill}>
      <section className="top wrap">
        <h1 className="sr">Questions</h1>
        <label className="ask">
          <input
            type="search"
            placeholder="Ask us anything."
            autoComplete="off"
            aria-label="Ask a question"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen("");
              setSent(false);
            }}
          />
        </label>
        <div className="hint" aria-live="polite">
          {!words.length
            ? `${COUNT[all.length] ?? all.length} answers below. If yours isn’t one of them, it becomes a letter to us.`
            : none
              ? "No answer for that yet."
              : `${hits.length} ${hits.length === 1 ? "answer" : "answers"}. Not it? Keep typing.`}
        </div>
      </section>

      {!none && (
        <section className="list wrap">
          {hits.map((x) => {
            const head = !words.length && x.group !== last;
            last = x.group;
            return (
              <div key={x.id}>
                {head && <h2 className="grph">{x.group}</h2>}
                <div className={`qa ${shownOpen === x.id ? "open" : ""}`} id={x.id} onClick={() => setOpen(open === x.id ? "" : x.id)}>
                  <span className={`a ${x.topic === "ai" && x.short === "No" ? "red" : ""}`}>{dot(x.short)}</span>
                  <span>
                    <button type="button" aria-expanded={shownOpen === x.id} onClick={(e) => { e.stopPropagation(); setOpen(open === x.id ? "" : x.id); }}>
                      <Hi text={x.question} words={words} />
                    </button>
                    <span className="d">
                      <Hi text={x.answer} words={words} />
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {none && (
        <section className="none wrap">
          {sent ? (
            <Posted body={body} email={email} />
          ) : (
            <>
              <div>
                <h2>We don’t have an answer for that.</h2>
                <p>So it’s a letter now. Add your email and send it. A person reads every one.</p>
                {err && <p className="lerr" role="alert">{err}</p>}
              </div>
              <Letter body={letter} email={email} onBody={(v) => { setOwn(true); setBody(v); }} onEmail={setEmail} />
            </>
          )}
        </section>
      )}
      <Foot />
    </Root>
  );
}
