"use client";
import { Handle, Position, NodeProps } from "@xyflow/react";
import { TagData } from "@/lib/types";

export function TagNode({ data, selected }: NodeProps) {
  const d = data as unknown as TagData;

  return (
    <div style={{ position: "relative", width: 84, height: 84 }}>
      {/* Outer glow ring */}
      {selected && (
        <div style={{
          position: "absolute", inset: -6,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${d.color}22 0%, transparent 70%)`,
          animation: "pulse 2s ease-in-out infinite",
        }} />
      )}

      {/* Pulsing background ring */}
      <div style={{
        position: "absolute", inset: -3,
        borderRadius: "50%",
        border: `1px solid ${d.color}44`,
        animation: "pulse 3s ease-in-out infinite",
      }} />

      {/* Main circle */}
      <div style={{
        width: 84,
        height: 84,
        borderRadius: "50%",
        background: `radial-gradient(circle at 35% 35%, ${d.color}28, ${d.color}10 60%, rgb(var(--panel) / 0.95))`,
        border: `1.5px solid ${selected ? d.color : d.color + "66"}`,
        boxShadow: selected
          ? `0 0 20px ${d.color}55, inset 0 0 20px ${d.color}11`
          : `0 0 12px ${d.color}22, inset 0 0 12px ${d.color}08`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        cursor: "pointer",
        transition: "all 0.2s ease",
        backdropFilter: "blur(8px)",
      }}>
        <span style={{
          fontSize: 12,
          fontFamily: "var(--font-dm-mono)",
          fontWeight: 500,
          color: `color-mix(in srgb, ${d.color} var(--ink), #000)`,
          letterSpacing: "0.04em",
          lineHeight: 1,
        }}>
          #{d.name}
        </span>
        <span style={{
          fontSize: 10,
          fontFamily: "var(--font-dm-mono)",
          color: `color-mix(in srgb, ${d.color}88 var(--ink), #000)`,
          lineHeight: 1,
        }}>
          {d.count}
        </span>
      </div>

      <Handle type="target" position={Position.Top} style={{ opacity: 0, pointerEvents: "none" }} />
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0, pointerEvents: "none" }} />
    </div>
  );
}
