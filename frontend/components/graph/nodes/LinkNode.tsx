"use client";
import { Handle, Position, NodeProps } from "@xyflow/react";
import { ExternalLink, Clock } from "lucide-react";
import { LinkData, Platform } from "@/lib/types";

const PLATFORM_CONFIG: Record<Platform, { label: string; color: string; bg: string }> = {
  WEB:       { label: "Web",       color: "#4ade80", bg: "rgba(74,222,128,0.08)" },
  YOUTUBE:   { label: "YouTube",   color: "#f87171", bg: "rgba(248,113,113,0.08)" },
  INSTAGRAM: { label: "Instagram", color: "#f472b6", bg: "rgba(244,114,182,0.08)" },
  TIKTOK:    { label: "TikTok",    color: "#2dd4bf", bg: "rgba(45,212,191,0.08)" },
  FACEBOOK:  { label: "Facebook",  color: "#60a5fa", bg: "rgba(96,165,250,0.08)" },
  OTHER:     { label: "Other",     color: "#94a3b8", bg: "rgba(148,163,184,0.08)" },
};

const STATUS_CONFIG = {
  NEW:   { label: "New",   color: "#38bdf8" },
  USING: { label: "Using", color: "#4ade80" },
  USED:  { label: "Used",  color: "#6b7280" },
};

function PlatformIcon({ platform }: { platform: Platform }) {
  const icons: Record<Platform, string> = {
    WEB: "⬡", YOUTUBE: "▶", INSTAGRAM: "◈", TIKTOK: "◉", FACEBOOK: "⬡", OTHER: "◇",
  };
  return <span style={{ fontSize: 11 }}>{icons[platform]}</span>;
}

export function LinkNode({ data, selected }: NodeProps) {
  const d = data as unknown as LinkData;
  const platform = PLATFORM_CONFIG[d.platform] ?? PLATFORM_CONFIG.OTHER;
  const status = STATUS_CONFIG[d.status];

  const hostname = (() => {
    try { return new URL(d.url).hostname.replace("www.", ""); }
    catch { return d.url; }
  })();

  return (
    <div
      style={{
        width: 240,
        background: "rgba(14,14,26,0.92)",
        borderTop: `3px solid ${platform.color}`,
        borderLeft: selected ? `1px solid ${platform.color}` : "1px solid rgba(255,255,255,0.07)",
        borderRight: selected ? `1px solid ${platform.color}` : "1px solid rgba(255,255,255,0.07)",
        borderBottom: selected ? `1px solid ${platform.color}` : "1px solid rgba(255,255,255,0.07)",
        borderRadius: 10,
        backdropFilter: "blur(12px)",
        boxShadow: selected
          ? `0 0 0 1px ${platform.color}33, 0 8px 32px rgba(0,0,0,0.6)`
          : "0 4px 24px rgba(0,0,0,0.5)",
        cursor: "pointer",
        transition: "all 0.15s ease",
        overflow: "hidden",
      }}
    >
      {/* Platform header */}
      <div style={{
        padding: "8px 12px 6px",
        background: platform.bg,
        display: "flex",
        alignItems: "center",
        gap: 6,
        borderBottom: "1px solid rgba(255,255,255,0.04)",
      }}>
        <PlatformIcon platform={d.platform} />
        <span style={{ fontSize: 10, color: platform.color, fontFamily: "var(--font-dm-mono)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {platform.label}
        </span>
        <span style={{ marginLeft: "auto", fontSize: 10, color: "rgba(255,255,255,0.25)", display: "flex", alignItems: "center", gap: 3 }}>
          <Clock size={9} />
          {d.createdAt}
        </span>
      </div>

      {/* Content */}
      <div style={{ padding: "10px 12px 10px" }}>
        <div style={{
          fontSize: 13,
          fontWeight: 500,
          color: "#e2e2f0",
          fontFamily: "var(--font-syne)",
          lineHeight: 1.35,
          marginBottom: 4,
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
        }}>
          {d.customName}
        </div>
        <div style={{
          fontSize: 10,
          color: "rgba(255,255,255,0.3)",
          fontFamily: "var(--font-dm-mono)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          display: "flex",
          alignItems: "center",
          gap: 4,
        }}>
          <ExternalLink size={9} style={{ flexShrink: 0 }} />
          {hostname}
        </div>
      </div>

      {/* Status footer */}
      <div style={{
        padding: "6px 12px",
        borderTop: "1px solid rgba(255,255,255,0.04)",
        display: "flex",
        alignItems: "center",
        gap: 6,
      }}>
        <span style={{
          width: 6, height: 6, borderRadius: "50%",
          background: status.color,
          boxShadow: `0 0 6px ${status.color}`,
          flexShrink: 0,
        }} />
        <span style={{ fontSize: 10, color: status.color, fontFamily: "var(--font-dm-mono)", letterSpacing: "0.05em" }}>
          {status.label}
        </span>
        <span style={{ marginLeft: "auto", fontSize: 10, color: "rgba(255,255,255,0.2)", fontFamily: "var(--font-dm-mono)" }}>
          {d.tags.length} tag{d.tags.length !== 1 ? "s" : ""}
        </span>
      </div>

      <Handle type="source" position={Position.Bottom} style={{ background: platform.color, width: 8, height: 8, border: "2px solid #07070f" }} />
    </div>
  );
}
