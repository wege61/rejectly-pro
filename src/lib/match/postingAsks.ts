/* Pure text reading, safe for the browser: no model, no server imports. */

const SKIP_GROUP = /benefit|perk|salary|compensation|pay range|about (us|the company|the team)|who we are|how to apply|equal (opportunity|employment)|eeo|accommodation|why (join|work)/i;
const LIST_ITEM = /^\s*(?:[•●▪◦‣*·–—-]|\d{1,2}[.)])\s+(.+)$/;

/**
 * The posting's own list items, under their own headings, read straight from its text:
 * every duty and requirement, word for word. The model never picks or rewrites them.
 */
export function postingAsks(posting: string): { group: string; ask: string }[] {
  const out: { group: string; ask: string }[] = [];
  let group = "";
  const lines = posting.split(/\r?\n/);
  lines.forEach((line, i) => {
    const t = line.trim();
    if (!t) return;
    const item = t.match(LIST_ITEM);
    if (item) {
      const ask = item[1].trim();
      if (!SKIP_GROUP.test(group) && ask.length > 6 && ask.length < 260) out.push({ group, ask });
      return;
    }
    // A short line with no full stop, followed by a list item, is a heading.
    const next = lines.slice(i + 1).find((l) => l.trim());
    if (t.length <= 60 && !/[.!?]$/.test(t) && next && LIST_ITEM.test(next.trim())) group = t.replace(/:$/, "");
  });
  return out;
}
