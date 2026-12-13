"use client";

import { css } from "styled-components";
import type { ContactTopic } from "@/lib/contact";

/*
 * A letter to us, and the envelope it goes into, addressed by hand. Shared by Questions and
 * Contact. The letter goes to hello@ through /api/contact, with Reply going back to the sender.
 */

export const EMAIL = "hello@rejectly.pro";
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

/** Ready to send: an email to write back to, and a letter of at least ten characters. */
export const letterReady = (body: string, email: string) => isEmail(email) && body.trim().length >= 10;

/** What the letter is about, for the subject line: billing words go to billing, broken things to bugs. */
export function topicOf(body: string): ContactTopic {
  const t = body.toLowerCase();
  if (/refund|charge|billing|invoice|paid|payment|subscription|cancel/.test(t)) return "billing";
  if (/broke|broken|error|bug|crash|doesn.t work|not working|stuck|fail/.test(t)) return "bug";
  if (/idea|suggest|would be nice|feature|wish/.test(t)) return "idea";
  return "question";
}

/** Sends it. Resolves to null when it went, or the reason it didn't. */
export async function sendLetter(body: string, email: string): Promise<string | null> {
  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), topic: topicOf(body), message: body.trim(), website: "" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return data.error || `We couldn't send that. Please email ${EMAIL} directly.`;
    return null;
  } catch {
    return `We couldn't send that. Please email ${EMAIL} directly.`;
  }
}

export function Letter({
  body,
  email,
  onBody,
  onEmail,
}: {
  body: string;
  email: string;
  onBody: (v: string) => void;
  onEmail: (v: string) => void;
}) {
  return (
    <article className="ltr">
      <div className="to">
        To {EMAIL}
        <br />A person reads every one.
      </div>
      <div className="dear">Dear Rejectly,</div>
      <textarea className="lbody" rows={4} aria-label="Your letter" value={body} onChange={(e) => onBody(e.target.value)} maxLength={5000} />
      <label className="sig">
        <span>From</span>
        <input
          type="email"
          placeholder="your email, so we can write back"
          aria-label="Your email"
          autoComplete="email"
          value={email}
          onChange={(e) => onEmail(e.target.value)}
        />
      </label>
    </article>
  );
}

/** The letter in its envelope, addressed by hand, and where we'll write back. */
export function Posted({ body, email }: { body: string; email: string }) {
  return (
    <div className="posted">
      <div className="env" aria-hidden="true">
        <div className="bk" />
        <div className="lt">
          Dear Rejectly,
          <br />
          <br />
          {body.split("\n").map((l, i) => (
            <span key={i}>
              {l}
              <br />
            </span>
          ))}
        </div>
        <div className="fr" />
        <div className="fl" />
        <div className="ad">
          Rejectly
          <br />
          {EMAIL}
        </div>
      </div>
      <div className="sent" role="status">
        <h2 className="h3">Sent.</h2>
        <p>
          We’ll write back to <b>{email.trim()}</b>.
        </p>
      </div>
    </div>
  );
}

export const letterCss = css`
.ltr { position: relative; background: #fff; box-shadow: var(--sheet-sh); padding: 52px 60px 46px; font: 400 18px/1.7 var(--ui); color: #1d1f22; }
.ltr .dear { font-size: 21px; margin-bottom: 8px; }
.ltr textarea { display: block; width: 100%; min-height: 160px; padding: 0; border: 0; outline: 0; resize: none; font: inherit; line-height: 34px; color: inherit; background: repeating-linear-gradient(transparent 0 33px, #E6E7EA 33px 34px); field-sizing: content; }
.ltr .sig { margin-top: 24px; display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: end; font-size: 16px; }
.ltr .sig span { color: var(--ink-3); }
.ltr .sig input { border: 0; border-bottom: 1.5px solid #D3D4D8; border-radius: 0; padding: 4px 0; font: inherit; outline: 0; background: none; }
.ltr .sig input:focus { border-color: var(--ink); }
.ltr .to { position: absolute; right: 60px; top: 30px; font-size: 13px; color: var(--ink-3); text-align: right; }
.env { position: relative; width: min(620px, 92vw); aspect-ratio: 620 / 340; margin: 120px auto 0; }
.env .bk { position: absolute; inset: 0; background: #F2EEE6; box-shadow: var(--sheet-sh); }
.env .lt { position: absolute; z-index: 1; left: 5%; right: 5%; top: -44%; height: 88%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.08); padding: 4% 5%; font: 400 15px/1.6 var(--ui); color: #333; overflow: hidden; animation: l-slip 1s .2s cubic-bezier(.6,0,.3,1) forwards; }
@keyframes l-slip { to { transform: translateY(50%); } }
.env .fr { position: absolute; inset: 0; z-index: 2; background: linear-gradient(to top right, transparent calc(50% - 1px), rgba(0,0,0,.07) 50%, transparent calc(50% + 1px)) left / 50.1% 100% no-repeat, linear-gradient(to top left, transparent calc(50% - 1px), rgba(0,0,0,.07) 50%, transparent calc(50% + 1px)) right / 50.1% 100% no-repeat, #EDE7DC; box-shadow: var(--sheet-sh); }
.env .fl { position: absolute; left: 0; right: 0; top: 0; height: 56%; z-index: 3; background: linear-gradient(to bottom right, #E7E0D3 50%, transparent 50.2%) left / 50.1% 100% no-repeat, linear-gradient(to bottom left, #E7E0D3 50%, transparent 50.2%) right / 50.1% 100% no-repeat; transform-origin: top; transform: rotateX(180deg); animation: l-close .5s 1.1s ease forwards; }
@keyframes l-close { to { transform: rotateX(0); } }
.env .ad { position: absolute; z-index: 4; left: 50%; top: 58%; transform: translateX(-50%) rotate(-2deg); font: 400 clamp(19px, 2.6vw, 26px)/1.25 var(--hand); color: #2A2C31; white-space: nowrap; opacity: 0; animation: l-in .5s 1.5s forwards; }
@keyframes l-in { to { opacity: 1; } }
.posted { grid-column: 1 / -1; }
.sent { margin-top: 56px; text-align: center; }
.sent p { margin: 12px auto 0; max-width: 460px; color: var(--ink-3); }
.sent p b { color: var(--ink); }
.lerr { margin-top: 14px; color: var(--pen); font-size: 15px; }
@media (max-width: 999px) {
  .ltr { padding: 32px 22px 30px; font-size: 16.5px; }
  .ltr .to { position: static; text-align: left; margin-bottom: 18px; }
  .env .lt { font-size: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .env .lt, .env .fl, .env .ad { animation-duration: 1ms; animation-delay: 0s; }
}
`;
