"use client";
import { create } from "zustand";
import { Node, Edge, applyNodeChanges, applyEdgeChanges } from "@xyflow/react";
import type { NodeChange, EdgeChange } from "@xyflow/react";
import type { ApiTag, ApiLink, LinkStatus } from "./types";
import {
  setToken as setApiToken,
  apiGetTags,
  apiGetLinks,
  apiCreateLink,
  apiUpdateLink,
  apiLogout,
  apiDeleteLink,
  apiCreateTag,
  apiUpdateTag,
  apiDeleteTag,
} from "./api";

const TAG_COLORS = ["#818cf8", "#f472b6", "#34d399", "#f0a030", "#38bdf8", "#fb923c", "#a78bfa"];

function getSavedPositions(): Record<string, { x: number; y: number }> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem("pocket-positions") ?? "{}"); }
  catch { return {}; }
}

function savePositions(pos: Record<string, { x: number; y: number }>) {
  if (typeof window === "undefined") return;
  localStorage.setItem("pocket-positions", JSON.stringify(pos));
}

function seededPos(seed: string): { x: number; y: number } {
  let h = 0;
  for (const c of seed) h = ((h << 5) - h + c.charCodeAt(0)) | 0;
  const angle = (Math.abs(h) % 628318) / 100000;
  const dist = 320 + (Math.abs(h) % 280);
  return { x: 600 + dist * Math.cos(angle), y: 350 + dist * Math.sin(angle) };
}

function buildGraph(apiTags: ApiTag[], apiLinks: ApiLink[]): { nodes: Node[]; edges: Edge[] } {
  const savedPos = getSavedPositions();
  const total = apiTags.length;

  const tagNodes: Node[] = apiTags.map((tag, i) => ({
    id: tag.id,
    type: "tag",
    position: savedPos[tag.id] ?? {
      x: 600 + 220 * Math.cos((i / Math.max(total, 1)) * 2 * Math.PI - Math.PI / 2),
      y: 350 + 220 * Math.sin((i / Math.max(total, 1)) * 2 * Math.PI - Math.PI / 2),
    },
    data: {
      name: tag.name,
      color: TAG_COLORS[i % TAG_COLORS.length],
      count: apiLinks.filter((l) => l.tags.some((t) => t.id === tag.id)).length,
    } as unknown as Record<string, unknown>,
  }));

  const linkNodes: Node[] = apiLinks.map((link) => ({
    id: link.id,
    type: "link",
    position: savedPos[link.id] ?? seededPos(link.id),
    data: {
      id: link.id,
      url: link.url,
      customName: link.customName,
      platform: link.platform,
      status: link.status,
      note: link.note,
      createdAt: new Date(link.createdAt).toLocaleDateString(),
      tags: link.tags.map((t) => ({ id: t.id, name: t.name })),
    } as unknown as Record<string, unknown>,
  }));

  const edges: Edge[] = apiLinks.flatMap((link) =>
    link.tags.map((tag) => ({
      id: `${link.id}-${tag.id}`,
      source: link.id,
      target: tag.id,
    }))
  );

  return { nodes: [...tagNodes, ...linkNodes], edges };
}

interface AppState {
  user: { id: string; email: string } | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  apiTags: ApiTag[];
  apiLinks: ApiLink[];
  nodes: Node[];
  edges: Edge[];
  selectedNode: Node | null;
  isAddModalOpen: boolean;
  filter: string | null;

  isEditModalOpen: boolean;
  editingLinkId: string | null;
  isTagModalOpen: boolean;
  editingTagId: string | null;

  setAuth: (user: { id: string; email: string }, token: string) => void;
  setTokenOnly: (token: string) => void;
  clearAuth: () => Promise<void>;
  loadData: () => Promise<void>;
  addLink: (data: { url: string; customName: string; platform: string; note?: string; tagNames: string[] }) => Promise<void>;
  updateStatus: (id: string, status: LinkStatus) => Promise<void>;
  setSelectedNode: (node: Node | null) => void;
  setAddModalOpen: (open: boolean) => void;
  setFilter: (tag: string | null) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;

  openEditModal: (linkId: string) => void;
  closeEditModal: () => void;
  openTagModal: (tagId?: string) => void;
  closeTagModal: () => void;
  deleteLink: (id: string) => Promise<void>;
  updateLink: (id: string, data: Partial<{ url: string; customName: string; platform: string; status: string; note: string; tags: string[] }>) => Promise<void>;
  createTag: (name: string) => Promise<void>;
  updateTag: (id: string, name: string) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  apiTags: [],
  apiLinks: [],
  nodes: [],
  edges: [],
  selectedNode: null,
  isAddModalOpen: false,
  filter: null,
  isEditModalOpen: false,
  editingLinkId: null,
  isTagModalOpen: false,
  editingTagId: null,

  setAuth: (user, token) => {
    setApiToken(token);
    if (typeof window !== "undefined") {
      localStorage.setItem("pocket-user", JSON.stringify(user));
    }
    set({ user, isAuthenticated: true });
  },

  setTokenOnly: (token) => {
    setApiToken(token);
    let user = null;
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("pocket-user");
        user = stored ? JSON.parse(stored) : null;
      } catch { user = null; }
    }
    set({ isAuthenticated: true, ...(user ? { user } : {}) });
  },

  clearAuth: async () => {
    try { await apiLogout(); } catch { /* ignore */ } finally {
      if (typeof window !== "undefined") localStorage.removeItem("pocket-user");
      set({
        user: null, isAuthenticated: false,
        apiTags: [], apiLinks: [], nodes: [], edges: [],
        selectedNode: null, filter: null,
      });
    }
  },

  loadData: async () => {
    set({ isLoading: true });
    try {
      const [tags, links] = await Promise.all([apiGetTags(), apiGetLinks()]);
      const { nodes, edges } = buildGraph(tags, links);
      set({ apiTags: tags, apiLinks: links, nodes, edges });
    } finally {
      set({ isLoading: false });
    }
  },

  addLink: async ({ url, customName, platform, note, tagNames }) => {
    await apiCreateLink({ url, customName, platform, note: note || undefined, tags: tagNames });
    await get().loadData();
  },

  updateStatus: async (id, status) => {
    await apiUpdateLink(id, { status });
    const updatedLinks = get().apiLinks.map((l) => l.id === id ? { ...l, status } : l);
    const { nodes, edges } = buildGraph(get().apiTags, updatedLinks);
    set({ apiLinks: updatedLinks, nodes, edges });
    const updatedNode = nodes.find((n) => n.id === id);
    if (updatedNode && get().selectedNode?.id === id) {
      set({ selectedNode: updatedNode });
    }
  },

  setSelectedNode: (node) => set({ selectedNode: node }),
  setAddModalOpen: (open) => set({ isAddModalOpen: open }),
  setFilter: (tag) => set({ filter: tag }),

  onNodesChange: (changes) => {
    const newNodes = applyNodeChanges(changes, get().nodes);
    const posChanges = changes.filter(
      (c): c is NodeChange & { type: "position"; position: { x: number; y: number } } =>
        c.type === "position" && !!(c as { position?: unknown }).position
    );
    if (posChanges.length > 0) {
      const saved = getSavedPositions();
      for (const c of posChanges) saved[c.id] = c.position;
      savePositions(saved);
    }
    set({ nodes: newNodes });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  openEditModal: (linkId) => set({ isEditModalOpen: true, editingLinkId: linkId }),
  closeEditModal: () => set({ isEditModalOpen: false, editingLinkId: null }),
  openTagModal: (tagId) => set({ isTagModalOpen: true, editingTagId: tagId ?? null }),
  closeTagModal: () => set({ isTagModalOpen: false, editingTagId: null }),

  deleteLink: async (id) => {
    await apiDeleteLink(id);
    set({ selectedNode: null, isEditModalOpen: false, editingLinkId: null });
    await get().loadData();
  },

  updateLink: async (id, data) => {
    await apiUpdateLink(id, data);
    await get().loadData();
    const { nodes, selectedNode } = get();
    if (selectedNode?.id === id) {
      const updated = nodes.find((n) => n.id === id);
      if (updated) set({ selectedNode: updated });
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
    if (get().filter === id) get().setFilter(null);
    await apiDeleteTag(id);
    await get().loadData();
  },
}));
