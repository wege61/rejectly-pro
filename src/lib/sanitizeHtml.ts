/*
 * A small allowlist sanitizer for guide HTML, with no DOM and no dependencies. It replaced
 * isomorphic-dompurify on the server: that pulls in jsdom, which fails to load on Vercel's
 * runtime, so guide pages rendered on demand answered 500.
 *
 * How it stays safe: the input is walked tag by tag. An allowed tag is rebuilt from scratch
 * with only its allowed attributes; any other tag is dropped (script, style and the like with
 * everything inside them); every "<" or ">" outside a rebuilt tag is escaped. Links and images
 * keep only http(s), mailto, relative and #anchor addresses.
 */

const ATTRS: Record<string, readonly string[]> = {
  h1: ["id"], h2: ["id"], h3: ["id"], h4: ["id"], h5: ["id"], h6: ["id"],
  p: [], br: [], hr: [], div: [], span: [],
  strong: [], b: [], em: [], i: [], u: [], s: [], mark: [], sub: [], sup: [], small: [],
  ul: [], ol: ["start"], li: [],
  blockquote: [], code: [], pre: [],
  a: ["href", "title", "target", "rel"],
  img: ["src", "alt", "width", "height", "loading", "decoding"],
  figure: [], figcaption: [],
  table: [], caption: [], thead: [], tbody: [], tfoot: [], tr: [], th: ["colspan", "rowspan"], td: ["colspan", "rowspan"],
};
const VOID = new Set(["br", "hr", "img"]);
const URL_ATTR = new Set(["href", "src"]);

const DROP = /<(script|style|iframe|frame|frameset|object|embed|applet|template|noscript|noembed|svg|math|textarea|title|xmp|plaintext|select)\b[\s\S]*?(?:<\/\1\s*>|$)/gi;
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
const ATTR = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);?/gi, (_m, h: string) => String.fromCodePoint(parseInt(h, 16) || 0))
    .replace(/&#(\d+);?/g, (_m, d: string) => String.fromCodePoint(+d || 0))
    .replace(/&colon;/gi, ":")
    .replace(/&tab;|&newline;/gi, "");

/** http(s), mailto, protocol-relative, root-relative, relative and #anchors; never javascript:, data: and the like. */
function safeUrl(v: string) {
  const s = decode(v).replace(/[\u0000- \u007f-\u009f]/g, "");
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(s);
  return !scheme || /^(https?|mailto)$/i.test(scheme[1]);
}

const escText = (s: string) => s.replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s: string) => s.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function rebuild(closing: boolean, name: string, rawAttrs: string) {
  const tag = name.toLowerCase();
  const allowed = ATTRS[tag];
  if (!allowed) return "";
  if (closing) return VOID.has(tag) ? "" : `</${tag}>`;
  let out = `<${tag}`;
  const seen = new Set<string>();
  for (const m of rawAttrs.matchAll(ATTR)) {
    const key = m[1].toLowerCase();
    if (!allowed.includes(key) || seen.has(key)) continue;
    const val = m[2] ?? m[3] ?? m[4] ?? "";
    if (URL_ATTR.has(key) && !safeUrl(val)) continue;
    seen.add(key);
    out += ` ${key}="${escAttr(val)}"`;
  }
  if (tag === "a" && seen.has("target") && !seen.has("rel")) out += ' rel="noopener noreferrer"';
  return `${out}>`;
}

export function sanitizeHtml(input: string): string {
  const html = input.replace(/<!--[\s\S]*?(?:-->|$)/g, "").replace(DROP, "");
  let out = "";
  let last = 0;
  for (const m of html.matchAll(TAG)) {
    out += escText(html.slice(last, m.index));
    out += rebuild(m[1] === "/", m[2], m[3]);
    last = m.index! + m[0].length;
  }
  return out + escText(html.slice(last));
}
