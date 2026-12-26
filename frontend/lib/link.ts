import type { ApiLink, LinkStatus, Platform } from "./types";

export const PLATFORMS: Record<Platform, { label: string; color: string }> = {
  WEB:       { label: "Web",       color: "#4ade80" },
  YOUTUBE:   { label: "YouTube",   color: "#f87171" },
  INSTAGRAM: { label: "Instagram", color: "#f472b6" },
  TIKTOK:    { label: "TikTok",    color: "#2dd4bf" },
  FACEBOOK:  { label: "Facebook",  color: "#60a5fa" },
  OTHER:     { label: "Other",     color: "#94a3b8" },
};

export const STATUSES: Record<LinkStatus, { label: string; color: string }> = {
  NEW:   { label: "New",   color: "#38bdf8" },
  USING: { label: "Using", color: "#4ade80" },
  USED:  { label: "Used",  color: "#8a93ad" },
};

const TAG_COLORS = ["#818cf8", "#f472b6", "#34d399", "#f0a030", "#38bdf8", "#fb923c", "#a78bfa"];
export const tagColor = (index: number) => TAG_COLORS[index % TAG_COLORS.length];

/** Accepts what people paste, with or without https://. Returns null unless it is a web address. */
export function parseUrl(raw: string): URL | null {
  const s = raw.trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return url.hostname.includes(".") ? url : null;
  } catch {
    return null;
  }
}

const HOSTS: [string, Platform][] = [
  ["youtube.com", "YOUTUBE"], ["youtu.be", "YOUTUBE"], ["instagram.com", "INSTAGRAM"],
  ["tiktok.com", "TIKTOK"], ["facebook.com", "FACEBOOK"], ["fb.watch", "FACEBOOK"],
];

export function detectPlatform(raw: string): Platform {
  const host = parseUrl(raw)?.hostname;
  return HOSTS.find(([h]) => host === h || host?.endsWith(`.${h}`))?.[1] ?? "WEB";
}

export const hostOf = (url: string) => parseUrl(url)?.hostname.replace(/^www\./, "") ?? url;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function matches(link: ApiLink, tagId: string | null, query: string): boolean {
  if (tagId && !link.tags.some((t) => t.id === tagId)) return false;
  const q = query.trim().toLowerCase();
  return !q || [link.customName, link.note, link.url, ...link.tags.map((t) => t.name)].join(" ").toLowerCase().includes(q);
}
