import type { ApiTag, ApiLink } from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

let _token: string | null = null;
export const setToken = (t: string | null) => { _token = t; };
export const getToken = () => _token;

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (_token) headers["Authorization"] = `Bearer ${_token}`;

  const res = await fetch(`${BASE}${path}`, { ...init, headers, credentials: "include" });
  if (res.status === 204) return undefined as T;

  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.code ?? "REQUEST_FAILED");
  return json.data as T;
}

export async function apiRefresh(): Promise<string | null> {
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const token = json.data?.accessToken as string | undefined;
    if (token) setToken(token);
    return token ?? null;
  } catch {
    return null;
  }
}

export async function apiLogin(email: string, password: string) {
  const data = await req<{ accessToken: string; user: { id: string; email: string } }>(
    "/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }
  );
  setToken(data.accessToken);
  return data;
}

export async function apiRegister(email: string, password: string) {
  const data = await req<{ accessToken: string; user: { id: string; email: string } }>(
    "/auth/register", { method: "POST", body: JSON.stringify({ email, password }) }
  );
  setToken(data.accessToken);
  return data;
}

export async function apiLogout() {
  await fetch(`${BASE}/auth/logout`, { method: "POST", credentials: "include" });
  setToken(null);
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
