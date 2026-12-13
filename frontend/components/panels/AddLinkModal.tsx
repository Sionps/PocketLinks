"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Loader2 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Platform } from "@/lib/types";
import { TagData } from "@/lib/types";

const PLATFORMS: Platform[] = ["WEB", "YOUTUBE", "INSTAGRAM", "TIKTOK", "FACEBOOK", "OTHER"];

export function AddLinkModal() {
  const { isAddModalOpen, setAddModalOpen, addLink, nodes } = useAppStore();
  const tagNodes = nodes.filter((n) => n.type === "tag");

  const [form, setForm] = useState({
    url: "", customName: "", platform: "WEB" as Platform,
    note: "", selectedTagIds: [] as string[], newTagsInput: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleTag = (tagId: string) => {
    setForm((f) => ({
      ...f,
      selectedTagIds: f.selectedTagIds.includes(tagId)
        ? f.selectedTagIds.filter((t) => t !== tagId)
        : [...f.selectedTagIds, tagId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.url || !form.customName) return;
    setLoading(true);
    setError(null);
    try {
      const selectedTagNames = form.selectedTagIds
        .map((id) => (tagNodes.find((n) => n.id === id)?.data as unknown as TagData)?.name)
        .filter(Boolean) as string[];

      const newTagNames = form.newTagsInput
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.length > 0);

      const tagNames = [...new Set([...selectedTagNames, ...newTagNames])];

      await addLink({
        url: form.url,
        customName: form.customName,
        platform: form.platform,
        note: form.note || undefined,
        tagNames,
      });
      setForm({ url: "", customName: "", platform: "WEB", note: "", selectedTagIds: [], newTagsInput: "" });
      setAddModalOpen(false);
    } catch {
      setError("Failed to save link. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "rgb(var(--fg) / calc(0.04 * var(--fg-k)))",
    border: "1px solid rgb(var(--fg) / calc(0.08 * var(--fg-k)))",
    borderRadius: 8,
    padding: "9px 12px",
    fontSize: 13,
    color: "var(--text)",
    fontFamily: "var(--font-dm-mono)",
    outline: "none",
    boxSizing: "border-box",
  };

  return (
    <AnimatePresence>
      {isAddModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAddModalOpen(false)}
            style={{
              position: "fixed", inset: 0,
              background: "rgb(0 0 0 / calc(0.6 * var(--shadow-k)))",
              backdropFilter: "blur(4px)",
              zIndex: 100,
            }}
          />
          <div style={{
            position: "fixed",
            top: "50%", left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 101,
          }}>
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            style={{
              width: 440,
              background: "rgb(var(--panel) / 0.98)",
              border: "1px solid rgb(var(--fg) / calc(0.1 * var(--fg-k)))",
              borderRadius: 14,
              backdropFilter: "blur(24px)",
              boxShadow: "0 24px 80px rgb(0 0 0 / calc(0.8 * var(--shadow-k)))",
              overflow: "hidden",
            }}
          >
            {/* Header */}
            <div style={{
              padding: "18px 20px 14px",
              borderBottom: "1px solid rgb(var(--fg) / calc(0.06 * var(--fg-k)))",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}>
              <h2 style={{
                fontFamily: "var(--font-fraunces)",
                fontSize: 18,
                color: "var(--text)",
                fontStyle: "italic",
                fontWeight: 500,
              }}>
                Save a link
              </h2>
              <button
                onClick={() => setAddModalOpen(false)}
                style={{ background: "rgb(var(--fg) / calc(0.06 * var(--fg-k)))", border: "none", borderRadius: 6, padding: "4px 8px", color: "rgb(var(--fg) / calc(0.4 * var(--fg-k)))", cursor: "pointer" }}
              >
                <X size={14} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
              <Field label="URL *">
                <input
                  style={inputStyle}
                  placeholder="https://..."
                  value={form.url}
                  onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                  required
                />
              </Field>

              <Field label="Name *">
                <input
                  style={inputStyle}
                  placeholder="What is this link about?"
                  value={form.customName}
                  onChange={(e) => setForm((f) => ({ ...f, customName: e.target.value }))}
                  required
                />
              </Field>

              <Field label="Platform">
                <select
                  style={{ ...inputStyle, cursor: "pointer" }}
                  value={form.platform}
                  onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value as Platform }))}
                >
                  {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>

              <Field label="Tags">
                {tagNodes.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {tagNodes.map((n) => {
                      const d = n.data as unknown as TagData;
                      const selected = form.selectedTagIds.includes(n.id);
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => toggleTag(n.id)}
                          style={{
                            fontSize: 11,
                            fontFamily: "var(--font-dm-mono)",
                            color: selected ? `color-mix(in srgb, ${d.color} var(--ink), #000)` : "rgb(var(--fg) / calc(0.35 * var(--fg-k)))",
                            background: selected ? `${d.color}15` : "rgb(var(--fg) / calc(0.04 * var(--fg-k)))",
                            border: `1px solid ${selected ? d.color + "55" : "rgb(var(--fg) / calc(0.08 * var(--fg-k)))"}`,
                            borderRadius: 4,
                            padding: "4px 9px",
                            cursor: "pointer",
                            transition: "all 0.12s ease",
                          }}
                        >
                          #{d.name}
                        </button>
                      );
                    })}
                  </div>
                )}
                <input
                  style={inputStyle}
                  placeholder="New tags: design, tools, ref..."
                  value={form.newTagsInput}
                  onChange={(e) => setForm((f) => ({ ...f, newTagsInput: e.target.value }))}
                />
                <span style={{ fontSize: 10, color: "rgb(var(--fg) / calc(0.2 * var(--fg-k)))", fontFamily: "var(--font-dm-mono)" }}>
                  Comma-separated. New tags created automatically.
                </span>
              </Field>

              <Field label="Note">
                <textarea
                  style={{ ...inputStyle, minHeight: 64, resize: "vertical" }}
                  placeholder="Optional note..."
                  value={form.note}
                  onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                />
              </Field>

              {error && (
                <div style={{ fontSize: 11, color: "var(--red)", fontFamily: "var(--font-dm-mono)", padding: "6px 10px", background: "rgb(var(--red-rgb) / 0.08)", borderRadius: 6, border: "1px solid rgb(var(--red-rgb) / 0.2)" }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: 4,
                  padding: "10px",
                  background: loading ? "rgb(var(--amber-rgb) / 0.08)" : "rgb(var(--amber-rgb) / 0.15)",
                  border: "1px solid rgb(var(--amber-rgb) / 0.35)",
                  borderRadius: 8,
                  color: "var(--amber)",
                  fontSize: 13,
                  fontFamily: "var(--font-syne)",
                  fontWeight: 600,
                  cursor: loading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  transition: "all 0.15s ease",
                }}
              >
                {loading ? <Loader2 size={14} style={{ animation: "spin 0.8s linear infinite" }} /> : <Plus size={14} />}
                {loading ? "Saving..." : "Add to Graph"}
              </button>
            </form>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 10, fontFamily: "var(--font-dm-mono)", color: "rgb(var(--fg) / calc(0.3 * var(--fg-k)))", letterSpacing: "0.1em", textTransform: "uppercase" }}>
        {label}
      </label>
      {children}
    </div>
  );
}
