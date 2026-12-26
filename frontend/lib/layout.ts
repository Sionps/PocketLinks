import type { ApiLink, ApiTag } from "./types";

export type Pos = { x: number; y: number };
export type Positions = Record<string, Pos>;
type Box = Pos & { w: number; h: number };

export const CARD = { w: 290, h: 176 };
const GAP = 20;

/** Diameter of a tag circle, wide enough for its name. */
export const hubSize = (name: string) => Math.min(150, Math.max(100, name.length * 9 + 38));

/** The tag a link is grouped under: the first of its tags in tag order. */
export const homeTag = (link: ApiLink, tags: ApiTag[]) => tags.find((t) => link.tags.some((lt) => lt.id === t.id));

/** One cluster per tag, links stacked to the right of it, clusters packed into columns. */
export function arrange(tags: ApiTag[], links: ApiLink[]): Positions {
  const groups: [ApiTag | undefined, ApiLink[]][] = tags.map((t) => [t, links.filter((l) => homeTag(l, tags) === t)]);
  const untagged = links.filter((l) => !homeTag(l, tags));
  if (untagged.length) groups.push([undefined, untagged]);

  const columns: number[] = Array(Math.max(2, Math.ceil(Math.sqrt(groups.length / 1.3)))).fill(0);
  const pos: Positions = {};
  for (const [tag, members] of groups) {
    const col = columns.indexOf(Math.min(...columns));
    const x = col * 620, y = columns[col];
    const height = Math.max(150, members.length * (CARD.h + GAP) - GAP);
    if (tag) {
      const d = hubSize(tag.name);
      pos[tag.id] = { x: x + 75 - d / 2, y: y + height / 2 - d / 2 };
    }
    members.forEach((l, i) => { pos[l.id] = { x: x + 240, y: y + i * (CARD.h + GAP) }; });
    columns[col] += height + 48;
  }
  return pos;
}

/** Keeps every saved position and finds free space for whatever has none yet. */
export function place(tags: ApiTag[], links: ApiLink[], saved: Positions): Positions {
  if (![...tags, ...links].some((n) => saved[n.id])) return arrange(tags, links);

  const pos: Positions = {};
  const boxes: Box[] = [];
  const add = (id: string, p: Pos, w: number, h: number) => { pos[id] = p; boxes.push({ ...p, w, h }); };
  for (const t of tags) if (saved[t.id]) add(t.id, saved[t.id], hubSize(t.name), hubSize(t.name));
  for (const l of links) if (saved[l.id]) add(l.id, saved[l.id], CARD.w, CARD.h);

  const left = Math.min(...boxes.map((b) => b.x));
  const below = () => Math.max(...boxes.map((b) => b.y + b.h)) + 60;
  for (const t of tags) if (!pos[t.id]) add(t.id, { x: left, y: below() }, hubSize(t.name), hubSize(t.name));
  for (const l of links) {
    if (pos[l.id]) continue;
    const home = homeTag(l, tags);
    const hub = home && pos[home.id];
    const p = hub
      ? { x: hub.x + hubSize(home.name) + 90, y: hub.y + hubSize(home.name) / 2 - CARD.h / 2 }
      : { x: left, y: below() };
    // Slide down until nothing is in the way.
    let hit: Box | undefined;
    while ((hit = boxes.find((b) => p.x < b.x + b.w + 12 && p.x + CARD.w + 12 > b.x && p.y < b.y + b.h + 12 && p.y + CARD.h + 12 > b.y)))
      p.y = hit.y + hit.h + GAP;
    add(l.id, p, CARD.w, CARD.h);
  }
  return pos;
}
