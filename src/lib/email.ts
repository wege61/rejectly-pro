import { Resend } from 'resend';
import { PRICING } from './constants';

if (!process.env.RESEND_API_KEY) {
  console.warn('RESEND_API_KEY is missing. Emails will not be sent.');
}

export const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

/** The one inbox people can reach us at. Replies to any email we send land here. */
export const CONTACT_EMAIL = 'hello@rejectly.pro';

/*
 * Our emails look like the app: white paper, the word mark with its yellow dot, one black button,
 * and the tone of a short letter. No dark theme, no gradients, no emoji. Subjects say what
 * happened ("10 credits added"). Every email has a plain-text twin.
 */
const FROM = 'Rejectly <hello@rejectly.pro>';
const SITE = 'https://rejectly.pro';
const INK = '#0D0E10';
const UI = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const MONO = "'SF Mono', Menlo, Consolas, 'Courier New', monospace";

const esc = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const first = (name: string) => (name || '').trim().split(/\s+/)[0] || '';
const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const day = (d: Date) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

function paper(body: string, foot: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light only" />
  <title>Rejectly</title>
</head>
<body style="margin:0;padding:0;background:#F3F4F1;font-family:${UI};color:#222;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F4F1;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;box-shadow:0 1px 2px rgba(0,0,0,.06),0 12px 32px -18px rgba(0,0,0,.25);">
          <tr>
            <td style="padding:44px 48px 8px;">
              <span style="font:700 17px ${UI};letter-spacing:-.02em;color:${INK};">Rejectly</span><span style="display:inline-block;width:7px;height:7px;margin-left:2px;border-radius:50%;background:#FFE14D;"></span>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 48px 44px;font:15px/1.6 ${UI};color:#222;">
              ${body}
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
          <tr>
            <td style="padding:18px 48px 0;font:12.5px/1.6 ${UI};color:#8A8D93;">
              ${foot}<br>
              Rejectly &middot; <a href="${SITE}" style="color:#8A8D93;">rejectly.pro</a> &middot; <a href="${SITE}/privacy" style="color:#8A8D93;">Privacy</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

const p = (html: string) => `<p style="margin:0 0 16px;">${html}</p>`;

function button(text: string, url: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 26px;">
    <tr><td style="background:${INK};border-radius:999px;">
      <a href="${url}" target="_blank" style="display:inline-block;padding:13px 26px;font:600 15px ${UI};color:#FFFFFF;text-decoration:none;">${text}</a>
    </td></tr>
  </table>`;
}

/** The account page's receipt, typed: a heading line, rows, and a total. */
function receipt(head: string, rows: [string, string][], total: [string, string]) {
  const row = (l: string, r: string, bold = false) =>
    `<tr><td style="padding:6px 0;font:${bold ? 600 : 400} 14px ${MONO};color:${INK};white-space:nowrap;">${l}</td><td style="padding:6px 0;border-bottom:1px dotted #C9CBCF;width:100%;"></td><td style="padding:6px 0 6px 12px;font:${bold ? 600 : 400} 14px ${MONO};color:${INK};white-space:nowrap;text-align:right;">${r}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;padding:18px 20px;background:#FAFAF8;border:1px solid #ECEDEA;">
    <tr><td colspan="3" style="padding:0 0 8px;font:600 11.5px ${MONO};letter-spacing:.12em;color:#8A8D93;">${head}</td></tr>
    ${rows.map(([l, r]) => row(l, r)).join('')}
    <tr><td colspan="3" style="padding:6px 0 0;border-top:1.5px solid ${INK};"></td></tr>
    ${row(total[0], total[1], true)}
  </table>`;
}

async function send(to: string, subject: string, html: string, text: string) {
  if (!resend) return;
  const { error } = await resend.emails.send({ from: FROM, replyTo: CONTACT_EMAIL, to, subject, html, text });
  if (error) console.error(`Failed to send "${subject}":`, error);
}

// ─── Welcome ───────────────────────────────────────────────────
export const sendWelcomeEmail = async (email: string, name: string) => {
  const hi = first(name);
  const steps = [
    'Drop your resume. We show you what an ATS reads in it.',
    'Paste a job you want. We tie every ask in the posting to a line on your resume.',
    'See what’s missing before you apply, and fix it on the page.',
  ];
  const html = paper(
    p(`Hi ${hi ? esc(hi) : 'there'},`) +
      p('Your account is set up. Here’s the whole idea in three steps:') +
      `<ol style="margin:0 0 4px;padding-left:20px;">${steps.map((s) => `<li style="margin:0 0 8px;">${s}</li>`).join('')}</ol>` +
      button('Paste your first job', `${SITE}/jobs`) +
      p('The scan and matching are free. Questions? Just reply: this inbox is read by the two people who built Rejectly.') +
      `<p style="margin:0;">Ege and Alptekin</p>`,
    'You got this email because you made a Rejectly account. We only send emails about your account.'
  );
  const text = `Hi ${hi || 'there'},

Your account is set up. Here's the whole idea in three steps:

${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

Paste your first job: ${SITE}/jobs

The scan and matching are free. Questions? Just reply: this inbox is read by the two people who built Rejectly.

Ege and Alptekin`;
  await send(email, hi ? `Your desk is ready, ${hi}` : 'Your desk is ready', html, text);
};

// ─── Credits bought ────────────────────────────────────────────
export const sendCreditsPurchasedEmail = async (
  email: string,
  name: string,
  credits: number,
  opts: { amountCents: number; left: number; date?: Date }
) => {
  const hi = first(name);
  const when = day(opts.date || new Date()).toUpperCase();
  const pack = `${credits} ${credits === 1 ? 'credit' : 'credits'}`;
  const left = `${opts.left} ${opts.left === 1 ? 'credit' : 'credits'}`;
  const html = paper(
    p(`Hi ${hi ? esc(hi) : 'there'},`) +
      p('Thanks. Here’s your receipt.') +
      receipt(`BOUGHT &middot; ${when}`, [[pack, money(opts.amountCents)]], ['LEFT', left]) +
      p('Each credit tailors your resume to a job, or fixes the resume itself. Matching and letters are free. Credits never expire, and an untouched pack is refundable within 14 days: just reply to this email.') +
      button('Back to your jobs', `${SITE}/jobs`),
    'Rejectly is run by Bulbul Labs LLC. This is a receipt for a purchase on your account.'
  );
  const text = `Hi ${hi || 'there'},

Thanks. Here's your receipt.

BOUGHT · ${when}
${pack}  ${money(opts.amountCents)}
LEFT  ${left}

Each credit tailors your resume to a job, or fixes the resume itself. Matching and letters are free. Credits never expire, and an untouched pack is refundable within 14 days: just reply to this email.

Your jobs: ${SITE}/jobs`;
  await send(email, `${pack} added`, html, text);
};

// ─── Pro started ───────────────────────────────────────────────
export const sendSubscriptionPurchasedEmail = async (email: string, name: string, periodEnd: Date, amountCents?: number) => {
  const hi = first(name);
  const when = day(new Date()).toUpperCase();
  const runs = PRICING.PRO.runsPerPeriod;
  const html = paper(
    p(`Hi ${hi ? esc(hi) : 'there'},`) +
      p('Thanks. Pro is on. Here’s your receipt.') +
      receipt(`BOUGHT &middot; ${when}`, [['Pro, one month', money(amountCents ?? PRICING.PRO.price * 100)]], ['PAID THROUGH', day(periodEnd)]) +
      p(`That’s ${runs} runs a month, without credits: each one tailors your resume to a job, or fixes the resume itself. Cancel anytime from your account page; Pro stays on until the date above.`) +
      button('Back to your jobs', `${SITE}/jobs`),
    'Rejectly is run by Bulbul Labs LLC. This is a receipt for a purchase on your account.'
  );
  const text = `Hi ${hi || 'there'},

Thanks. Pro is on. Here's your receipt.

BOUGHT · ${when}
Pro, one month  ${money(amountCents ?? PRICING.PRO.price * 100)}
PAID THROUGH  ${day(periodEnd)}

That's ${runs} runs a month, without credits: each one tailors your resume to a job, or fixes the resume itself. Cancel anytime from your account page; Pro stays on until the date above.

Your jobs: ${SITE}/jobs`;
  await send(email, 'Pro is on', html, text);
};

// ─── Contact form ──────────────────────────────────────────────
const escapeHtml = esc;

/** Delivers a /contact message to our inbox; hitting Reply answers the sender. Throws if it can't be sent. */
export const sendContactMessage = async (from: string, topic: string, message: string) => {
  if (!resend) throw new Error('Email is not configured');
  const { error } = await resend.emails.send({
    from: 'Rejectly contact form <hello@rejectly.pro>',
    to: CONTACT_EMAIL,
    replyTo: from,
    subject: `[${topic}] Message from ${from}`,
    text: `From: ${from}\nAbout: ${topic}\n\n${message}`,
    html: `<p style="font:14px/1.5 sans-serif;color:#555">From: ${escapeHtml(from)}<br>About: ${escapeHtml(topic)}</p><p style="font:16px/1.6 sans-serif;white-space:pre-wrap">${escapeHtml(message)}</p>`,
  });
  if (error) throw new Error(error.message);
};
