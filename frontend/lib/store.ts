"use client";
import { create } from "zustand";
import type { ApiTag, ApiLink, LinkStatus } from "./types";
import { arrange, place, type Positions } from "./layout";
import {
  authClient,
  apiGetTags,
  apiGetLinks,
  apiCreateLink,
  apiUpdateLink,
  apiDeleteLink,
  apiCreateTag,
  apiUpdateTag,
  apiDeleteTag,
} from "./api";

function getSavedPositions(): Positions {
  try { return JSON.parse(localStorage.getItem("pocket-positions") ?? "{}"); }
  catch { return {}; }
}

function savePositions(pos: Positions) {
  try { localStorage.setItem("pocket-positions", JSON.stringify({ ...getSavedPositions(), ...pos })); }
  catch { /* storage blocked: layout lasts until reload */ }
}

export type Dialog = { kind: "add"; url: string } | { kind: "edit"; link: ApiLink } | { kind: "tags" };

interface AppState {
  user: { id: string; email: string } | null;
  isAuthenticated: boolean;
  /** "ready" once data has loaded; later refreshes stay "ready". */
  status: "loading" | "ready" | "error";
  tags: ApiTag[];
  links: ApiLink[];
  positions: Positions;
  selectedId: string | null;
  /** The link saved last, highlighted until another is opened. */
  freshId: string | null;
  filter: string | null;
  query: string;
  dialog: Dialog | null;
  toast: string;

  setAuth: (user: { id: string; email: string }) => void;
  clearAuth: () => Promise<void>;
  loadData: () => Promise<void>;
  select: (id: string | null) => void;
  toggleFilter: (tagId: string) => void;
  setQuery: (query: string) => void;
  clearFilters: () => void;
  openDialog: (dialog: Dialog | null) => void;
  notify: (message: string) => void;
  moveNodes: (moved: Positions, done: boolean) => void;
  tidy: () => void;

  addLink: (data: Parameters<typeof apiCreateLink>[0]) => Promise<void>;
  updateLink: (id: string, data: Parameters<typeof apiUpdateLink>[1]) => Promise<void>;
  updateStatus: (id: string, status: LinkStatus) => Promise<void>;
  deleteLink: (id: string) => Promise<void>;
  createTag: (name: string) => Promise<void>;
  updateTag: (id: string, name: string) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;
}

const EMPTY = {
  status: "loading" as const, tags: [], links: [], positions: {},
  selectedId: null, freshId: null, filter: null, query: "", dialog: null, toast: "",
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  ...EMPTY,

  setAuth: (user) => set({ user, isAuthenticated: true }),

  clearAuth: async () => {
    try { await authClient.signOut(); } catch { /* ignore */ } finally {
      set({ user: null, isAuthenticated: false, ...EMPTY });
    }
  },

  loadData: async () => {
    try {
      const [tags, links] = await Promise.all([apiGetTags(), apiGetLinks()]);
      const positions = place(tags, links, getSavedPositions());
      savePositions(positions);
      set({ tags, links, positions, status: "ready" });
    } catch (err) {
      console.error("Loading links failed", err);
      // Keep what is already on screen; only a failed first load is an error page.
      if (get().status === "ready") get().notify("Couldn't refresh your links");
      else set({ status: "error" });
    }
  },

  select: (selectedId) => set({ selectedId, freshId: null }),
  toggleFilter: (id) => set({ filter: get().filter === id ? null : id }),
  setQuery: (query) => set({ query }),
  clearFilters: () => set({ filter: null, query: "" }),
  openDialog: (dialog) => set({ dialog }),

  notify: (toast) => {
    clearTimeout(toastTimer);
    set({ toast });
    toastTimer = setTimeout(() => set({ toast: "" }), 3000);
  },

  moveNodes: (moved, done) => {
    set({ positions: { ...get().positions, ...moved } });
    if (done) savePositions(moved);
  },

  tidy: () => {
    const positions = arrange(get().tags, get().links);
    savePositions(positions);
    set({ positions });
  },

  addLink: async (data) => {
    const { id } = await apiCreateLink(data);
    await get().loadData();
    set({ dialog: null, selectedId: null, freshId: id, filter: null, query: "" });
    get().notify("Link saved");
  },

  updateLink: async (id, data) => {
    await apiUpdateLink(id, data);
    await get().loadData();
    set({ dialog: null });
    get().notify("Changes saved");
  },

  updateStatus: async (id, status) => {
    try {
      await apiUpdateLink(id, { status });
      set({ links: get().links.map((l) => (l.id === id ? { ...l, status } : l)) });
    } catch {
      get().notify("Couldn't change the status. Try again.");
    }
  },

  deleteLink: async (id) => {
    try {
      await apiDeleteLink(id);
      set({ links: get().links.filter((l) => l.id !== id), selectedId: null });
      get().notify("Link deleted");
    } catch {
      get().notify("Couldn't delete the link. Try again.");
    }
  },

  createTag: async (name) => {
    await apiCreateTag(name);
    await get().loadData();
  },

  updateTag: async (id, name) => {
    await apiUpdateTag(id, name);
    await get().loadData();
  },

  deleteTag: async (id) => {
    await apiDeleteTag(id);
    if (get().filter === id) set({ filter: null });
    await get().loadData();
  },
}));
