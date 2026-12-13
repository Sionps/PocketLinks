"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ExternalLink, Tag, Clock, FileText, Pencil, Trash2 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { LinkData, LinkStatus } from "@/lib/types";

const STATUS_OPTIONS: { value: LinkStatus; label: string; color: string }[] = [
  { value: "NEW",   label: "New",   color: "#38bdf8" },
  { value: "USING", label: "Using", color: "#4ade80" },
  { value: "USED",  label: "Used",  color: "#6b7280" },
];

export function NodeDetailPanel() {
  const { selectedNode, setSelectedNode, updateStatus, openEditModal, deleteLink } = useAppStore();
  const data = selectedNode?.type === "link" ? selectedNode.data as unknown as LinkData : undefined;

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setShowDeleteConfirm(false);
    setIsDeleting(false);
  }, [selectedNode?.id]);

  const statusColor = data ? STATUS_OPTIONS.find((s) => s.value === data.status)?.color ?? "#6b7280" : "#6b7280";

  return (
    <AnimatePresence>
      {selectedNode && data && (
        <motion.div
          initial={{ x: 340, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 340, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          style={{
            position: "fixed",
            top: 64, right: 0, bottom: 0,
            width: 320,
            background: "rgb(var(--panel) / 0.96)",
            borderLeft: "1px solid rgb(var(--fg) / calc(0.08 * var(--fg-k)))",
            backdropFilter: "blur(24px)",
            zIndex: 50,
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
          }}
        >
          {/* Header */}
          <div style={{
            padding: "20px 20px 16px",
            borderBottom: "1px solid rgb(var(--fg) / calc(0.06 * var(--fg-k)))",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
          }}>
            <h2 style={{
              fontFamily: "var(--font-fraunces)",
              fontSize: 18,
              fontWeight: 500,
              color: "var(--text)",
              lineHeight: 1.3,
              fontStyle: "italic",
            }}>
              {data.customName}
            </h2>
            <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
              {/* Pencil - Edit */}
              <button
                onClick={() => openEditModal(data.id)}
                title="Edit link"
                style={{
                  background: "rgb(var(--fg) / calc(0.06 * var(--fg-k)))",
                  border: "none", borderRadius: 6,
                  padding: "4px 8px",
                  color: "rgb(var(--fg) / calc(0.4 * var(--fg-k)))",
                  cursor: "pointer",
                }}
              >
                <Pencil size={14} />
              </button>

              {/* Trash - Delete */}
              <button
                onClick={() => setShowDeleteConfirm(true)}
                title="Delete link"
                style={{
                  background: "rgb(var(--fg) / calc(0.06 * var(--fg-k)))",
                  border: "none", borderRadius: 6,
                  padding: "4px 8px",
                  color: "rgb(var(--fg) / calc(0.4 * var(--fg-k)))",
                  cursor: "pointer",
                }}
              >
                <Trash2 size={14} />
              </button>

              {/* X - Close */}
              <button
                onClick={() => setSelectedNode(null)}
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
          </div>

          {showDeleteConfirm && (
            <div style={{
              padding: "10px 20px",
              borderBottom: "1px solid rgb(var(--fg) / calc(0.06 * var(--fg-k)))",
              background: "rgb(var(--red-rgb) / 0.04)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}>
              <span style={{
                fontSize: 11,
                fontFamily: "var(--font-dm-mono)",
                color: "rgb(var(--red-rgb) / 0.7)",
                flex: 1,
              }}>
                Delete this link? This can&#39;t be undone.
              </span>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                style={{
                  background: "rgb(var(--fg) / calc(0.06 * var(--fg-k)))",
                  border: "none", borderRadius: 6,
                  padding: "4px 10px",
                  color: "rgb(var(--fg) / calc(0.4 * var(--fg-k)))",
                  fontSize: 11,
                  fontFamily: "var(--font-dm-mono)",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                disabled={isDeleting}
                onClick={async () => {
                  setIsDeleting(true);
                  try {
                    await deleteLink(data.id);
                  } catch {
                    setIsDeleting(false);
                    setShowDeleteConfirm(false);
                  }
                }}
                style={{
                  background: "rgb(var(--red-rgb) / 0.12)",
                  border: "1px solid rgb(var(--red-rgb) / 0.3)",
                  borderRadius: 6,
                  padding: "4px 10px",
                  color: "var(--red)",
                  fontSize: 11,
                  fontFamily: "var(--font-dm-mono)",
                  cursor: isDeleting ? "not-allowed" : "pointer",
                  opacity: isDeleting ? 0.6 : 1,
                }}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          )}

          {/* Body */}
          <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
            {/* URL */}
            <div>
              <Label icon={<ExternalLink size={12} />} text="URL" />
              <a
                href={data.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: 11,
                  fontFamily: "var(--font-dm-mono)",
                  color: "#818cf8",
                  wordBreak: "break-all",
                  lineHeight: 1.6,
                  textDecoration: "none",
                  display: "block",
                  marginTop: 6,
                  padding: "8px 10px",
                  background: "rgba(129,140,248,0.06)",
                  border: "1px solid rgba(129,140,248,0.15)",
                  borderRadius: 6,
                }}
              >
                {data.url}
              </a>
            </div>

            {/* Status */}
            <div>
              <Label icon={<Clock size={12} />} text="Status" />
              <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
                {STATUS_OPTIONS.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => updateStatus(data.id, s.value)}
                    style={{
                      flex: 1,
                      padding: "6px 4px",
                      borderRadius: 6,
                      border: `1px solid ${data.status === s.value ? s.color + "55" : "rgb(var(--fg) / calc(0.07 * var(--fg-k)))"}`,
                      background: data.status === s.value ? `${s.color}18` : "rgb(var(--fg) / calc(0.03 * var(--fg-k)))",
                      color: data.status === s.value ? `color-mix(in srgb, ${s.color} var(--ink), #000)` : "rgb(var(--fg) / calc(0.3 * var(--fg-k)))",
                      fontSize: 10,
                      fontFamily: "var(--font-dm-mono)",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                    }}
                  >
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: data.status === s.value ? s.color : "rgb(var(--fg) / calc(0.15 * var(--fg-k)))", flexShrink: 0 }} />
                    {s.label}
                  </button>
                ))}
              </div>
              <div style={{ marginTop: 6, fontSize: 10, fontFamily: "var(--font-dm-mono)", color: "rgb(var(--fg) / calc(0.2 * var(--fg-k)))" }}>
                Saved {data.createdAt}
              </div>
            </div>

            {/* Tags */}
            {data.tags.length > 0 && (
              <div>
                <Label icon={<Tag size={12} />} text="Tags" />
                <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {data.tags.map((t) => (
                    <span
                      key={t.id}
                      style={{
                        fontSize: 11,
                        fontFamily: "var(--font-dm-mono)",
                        color: "var(--amber)",
                        background: "rgb(var(--amber-rgb) / 0.10)",
                        border: "1px solid rgb(var(--amber-rgb) / 0.25)",
                        borderRadius: 4,
                        padding: "3px 8px",
                      }}
                    >
                      #{t.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Note */}
            {data.note && (
              <div>
                <Label icon={<FileText size={12} />} text="Note" />
                <p style={{
                  marginTop: 6,
                  fontSize: 12,
                  color: "rgb(var(--fg) / calc(0.5 * var(--fg-k)))",
                  lineHeight: 1.6,
                  padding: "8px 10px",
                  background: "rgb(var(--fg) / calc(0.03 * var(--fg-k)))",
                  borderRadius: 6,
                  border: "1px solid rgb(var(--fg) / calc(0.06 * var(--fg-k)))",
                }}>
                  {data.note}
                </p>
              </div>
            )}

            {/* Platform */}
            <div style={{
              padding: "10px 12px",
              background: "rgb(var(--fg) / calc(0.03 * var(--fg-k)))",
              borderRadius: 6,
              border: "1px solid rgb(var(--fg) / calc(0.06 * var(--fg-k)))",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}>
              <span style={{ fontSize: 11, color: "rgb(var(--fg) / calc(0.3 * var(--fg-k)))", fontFamily: "var(--font-dm-mono)" }}>Platform</span>
              <span style={{ fontSize: 11, color: statusColor, fontFamily: "var(--font-dm-mono)" }}>{data.platform}</span>
            </div>

            {/* Open link button */}
            <a
              href={data.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "10px",
                background: "rgb(var(--amber-rgb) / 0.1)",
                border: "1px solid rgb(var(--amber-rgb) / 0.3)",
                borderRadius: 8,
                color: "var(--amber)",
                fontSize: 12,
                fontFamily: "var(--font-syne)",
                fontWeight: 500,
                textDecoration: "none",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <ExternalLink size={13} />
              Open Link
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Label({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, color: "rgb(var(--fg) / calc(0.3 * var(--fg-k)))" }}>
      {icon}
      <span style={{ fontSize: 10, fontFamily: "var(--font-dm-mono)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
        {text}
      </span>
    </div>
  );
}
