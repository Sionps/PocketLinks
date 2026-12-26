// Self-check for the layout and link helpers. Run: bun lib/check.ts
import { arrange, CARD, hubSize, place, type Positions } from "./layout";
import { detectPlatform, matches, parseUrl } from "./link";
import type { ApiLink, ApiTag } from "./types";

const assert = (ok: boolean, what: string) => { if (!ok) throw new Error(what); };
const tag = (id: string) => ({ id, name: id }) as ApiTag;
const link = (id: string, ...tags: ApiTag[]) =>
  ({ id, tags, url: "https://a.co", customName: id, note: null, platform: "WEB", status: "NEW" }) as unknown as ApiLink;

function overlaps(tags: ApiTag[], links: ApiLink[], pos: Positions) {
  const boxes = [
    ...tags.map((t) => ({ ...pos[t.id], w: hubSize(t.name), h: hubSize(t.name) })),
    ...links.map((l) => ({ ...pos[l.id], w: CARD.w, h: CARD.h })),
  ];
  return boxes.some((a, i) => boxes.slice(i + 1).some((b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y));
}

const [a, b, c] = ["ai-skill", "internship", "travel"].map(tag);
const links = [link("1", a, b), link("2", a), link("3", b), link("4")];
const first = place([a, b], links, {});
assert(!overlaps([a, b], links, first), "arrange overlaps");

const more = [...links, link("5", a), link("6", c), link("7"), link("8", c)];
const next = place([a, b, c], more, first);
assert(!overlaps([a, b, c], more, next), "place overlaps");
assert(links.every((l) => next[l.id] === first[l.id]), "place moved a saved node");
assert(Object.keys(arrange([], [])).length === 0, "empty graph");

assert(parseUrl("youtu.be/x")?.href === "https://youtu.be/x", "adds https");
for (const bad of ["", "abc", "two words.com", "javascript:alert(1)"]) assert(parseUrl(bad) === null, `accepted ${bad}`);
assert(detectPlatform("https://m.youtube.com/x") === "YOUTUBE", "subdomain");
assert(detectPlatform("notyoutube.com") === "WEB", "lookalike host");
assert(matches(links[0], b.id, "AI-") && !matches(links[1], b.id, ""), "filter");
console.log("ok");
