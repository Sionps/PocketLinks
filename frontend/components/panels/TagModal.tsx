"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2 } from "lucide-react";
import { useAppStore } from "@/lib/store";

export function TagModal() {
  const {
    isTagModalOpen, closeTagModal,
    editingTagId, apiTags,
    createTag, updateTag, deleteTag,
  } = useAppStore();

  const existingTag = editingTagId ? apiTags.find((t) => t.id === editingTagId) ?? null : null;
  const isEditMode = editingTagId !== null;

  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Pre-fill name when modal opens/switches mode
  useEffect(() => {
    setName(existingTag?.name ?? "");
    setError(null);
    setShowDeleteConfirm(false);
    setIsDeleting(false);
  }, [editingTagId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      if (isEditMode && editingTagId) {
        await updateTag(editingTagId, trimmed);
      } else {
        await createTag(trimmed);
      }
      closeTagModal();
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "TAG_ALREADY_EXISTS") {
        setError(`Tag "${trimmed}" already exists.`);
      } else {
        setError("Failed to save tag. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!editingTagId) return;
    setIsDeleting(true);
    try {
      await deleteTag(editingTagId);
      closeTagModal();
    } catch {
      setError("Failed to delete tag.");
      setIsDeleting(false);
    }
  };

  if (!isTagModalOpen) return null;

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
      {isTagModalOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeTagModal}
            style={{
              position: "fixed", inset: 0,
              background: "rgb(0 0 0 / calc(0.6 * var(--shadow-k)))",
              backdropFilter: "blur(4px)",
              zIndex: 100,
            }}
          />
          {/* Modal */}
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
                width: 380,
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
                {isEditMode ? "Edit tag" : "New tag"}
              </h2>
              <button
                onClick={closeTagModal}
                style={{
                  background: "rgb(var(--fg) / calc(0.06 * var(--fg-k)))",
                  border: "none", borderRadius: 6,
                  padding: "4px 8px",
                  color: "rgb(var(--fg) / calc(0.4 * var(--fg-k)))",
                  cursor: "pointer",
                }}
              >
                <X size={14} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{
                  fontSize: 10, fontFamily: "var(--font-dm-mono)",
                  color: "rgb(var(--fg) / calc(0.3 * var(--fg-k)))", letterSpacing: "0.1em", textTransform: "uppercase",
                }}>
                  Tag name *
                </label>
                <input
                  style={inputStyle}
                  placeholder="e.g. design, tools, reference..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              {error && (
                <div style={{
                  fontSize: 11, color: "var(--red)", fontFamily: "var(--font-dm-mono)",
                  padding: "6px 10px", background: "rgb(var(--red-rgb) / 0.08)",
                  borderRadius: 6, border: "1px solid rgb(var(--red-rgb) / 0.2)",
                }}>
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} style={{
                padding: "10px",
                background: loading ? "rgb(var(--amber-rgb) / 0.08)" : "rgb(var(--amber-rgb) / 0.15)",
                border: "1px solid rgb(var(--amber-rgb) / 0.35)", borderRadius: 8,
                color: "var(--amber)", fontSize: 13, fontFamily: "var(--font-syne)",
                fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                gap: 6, transition: "all 0.15s ease",
              }}>
                {loading && <Loader2 size={14} style={{ animation: "spin 0.8s linear infinite" }} />}
                {loading ? "Saving..." : isEditMode ? "Save Changes" : "Create Tag"}
              </button>

              {/* Delete section — only in edit mode */}
              {isEditMode && (
                <div style={{ marginTop: 4 }}>
                  {!showDeleteConfirm ? (
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      style={{
                        width: "100%", padding: "8px",
                        background: "rgb(var(--red-rgb) / 0.06)",
                        border: "1px solid rgb(var(--red-rgb) / 0.2)",
                        borderRadius: 8, color: "var(--red)",
                        fontSize: 12, fontFamily: "var(--font-dm-mono)",
                        cursor: "pointer", transition: "all 0.15s ease",
                      }}
                    >
                      Delete tag
                    </button>
                  ) : (
                    <div style={{
                      padding: "10px 12px",
                      background: "rgb(var(--red-rgb) / 0.04)",
                      border: "1px solid rgb(var(--red-rgb) / 0.2)",
                      borderRadius: 8,
                      display: "flex", alignItems: "center", gap: 8,
                    }}>
                      <span style={{
                        fontSize: 11, fontFamily: "var(--font-dm-mono)",
                        color: "rgb(var(--red-rgb) / 0.7)", flex: 1,
                      }}>
                        Remove tag from all links?
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(false)}
                        style={{
                          background: "rgb(var(--fg) / calc(0.06 * var(--fg-k)))", border: "none",
                          borderRadius: 6, padding: "4px 10px",
                          color: "rgb(var(--fg) / calc(0.4 * var(--fg-k)))", fontSize: 11,
                          fontFamily: "var(--font-dm-mono)", cursor: "pointer",
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={handleDelete}
                        style={{
                          background: "rgb(var(--red-rgb) / 0.12)",
                          border: "1px solid rgb(var(--red-rgb) / 0.3)",
                          borderRadius: 6, padding: "4px 10px",
                          color: "var(--red)", fontSize: 11,
                          fontFamily: "var(--font-dm-mono)",
                          cursor: isDeleting ? "not-allowed" : "pointer",
                          opacity: isDeleting ? 0.6 : 1,
                        }}
                      >
                        {isDeleting ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </form>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
