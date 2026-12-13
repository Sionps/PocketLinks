import { createAuthClient } from "better-auth/client";
import type { ApiTag, ApiLink } from "./types";

// Same-origin by default, so the session cookie goes along.
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api";

// Talks to /api/auth on the current origin.
export const authClient = createAuthClient();

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  if (res.status === 204) return undefined as T;

  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.code ?? "REQUEST_FAILED");
  return json.data as T;
}

export const apiGetTags = () => req<ApiTag[]>("/tags");
export const apiGetLinks = () => req<ApiLink[]>("/links");

export const apiCreateLink = (body: {
  url: string;
  customName: string;
  platform?: string;
  note?: string;
  tags?: string[];
}) => req<ApiLink>("/links", { method: "POST", body: JSON.stringify(body) });

export const apiUpdateLink = (
  id: string,
  body: Partial<{ url: string; customName: string; platform: string; status: string; note: string; tags: string[] }>
) => req<ApiLink>(`/links/${id}`, { method: "PATCH", body: JSON.stringify(body) });

export const apiDeleteLink = (id: string) => req<void>(`/links/${id}`, { method: "DELETE" });

export const apiCreateTag = (name: string) =>
  req<ApiTag>("/tags", { method: "POST", body: JSON.stringify({ name }) });

export const apiUpdateTag = (id: string, name: string) =>
  req<ApiTag>(`/tags/${id}`, { method: "PATCH", body: JSON.stringify({ name }) });

export const apiDeleteTag = (id: string) =>
  req<void>(`/tags/${id}`, { method: "DELETE" });
