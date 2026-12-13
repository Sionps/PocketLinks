"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Plus, Search, Network, LogOut, Loader2, Tag } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { authClient } from "@/lib/api";
import { NodeDetailPanel } from "@/components/panels/NodeDetailPanel";
import { AddLinkModal } from "@/components/panels/AddLinkModal";
import { EditLinkModal } from "@/components/panels/EditLinkModal";
import { TagModal } from "@/components/panels/TagModal";
import { TagData } from "@/lib/types";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useRouter } from "next/navigation";

const PocketGraph = dynamic(
  () => import("@/components/graph/PocketGraph").then((m) => m.PocketGraph),
  { ssr: false }
);

export default function AppPage() {
  const {
    setAddModalOpen, filter, setFilter,
    nodes, isAuthenticated, isLoading,
    setAuth, loadData, clearAuth,
    user, selectedNode, setSelectedNode, openTagModal,
  } = useAppStore();
  const router = useRouter();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    async function init() {
      if (!isAuthenticated) {
        const { data } = await authClient.getSession();
        if (!data) { router.replace("/login"); return; }
        setAuth(data.user);
      }
      setIsCheckingAuth(false);
      await loadData().catch(() => {});
    }
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedNode?.type === "tag") {
      openTagModal(selectedNode.id);
      setSelectedNode(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNode?.id, selectedNode?.type]);

  if (isCheckingAuth) {
    return (
      <div style={{ height: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)" }}>
        <Loader2 size={24} color="rgb(var(--amber-rgb) / 0.6)" style={{ animation: "spin 1s linear infinite" }} />
      </div>
    );
  }

  const tagNodes = nodes.filter((n) => n.type === "tag");
  const linkCount = nodes.filter((n) => n.type === "link").length;

  const handleLogout = async () => {
    await clearAuth();
    router.push("/login");
  };

  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "var(--bg)" }}>

      {/* ── Top Bar ─────────────────────────────────────── */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        style={{
          height: 56,
          display: "flex",
          alignItems: "center",
          padding: "0 16px",
          gap: 12,
          background: "rgb(var(--panel) / 0.96)",
          borderBottom: "1px solid rgb(var(--fg) / calc(0.07 * var(--fg-k)))",
          backdropFilter: "blur(24px)",
          flexShrink: 0,
          zIndex: 40,
        }}
      >
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginRight: 8 }}>
          <Network size={16} color="var(--amber)" />
          <span style={{
            fontFamily: "var(--font-fraunces)",
            fontSize: 18,
            fontWeight: 500,
            fontStyle: "italic",
            color: "var(--text)",
            letterSpacing: "-0.02em",
          }}>
            PocketLinks
          </span>
        </div>

        {/* Tag filters */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {tagNodes.map((n) => {
            const d = n.data as unknown as TagData;
            const active = filter === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setFilter(active ? null : n.id)}
                style={{
                  fontSize: 11,
                  fontFamily: "var(--font-dm-mono)",
                  color: active ? `color-mix(in srgb, ${d.color} var(--ink), #000)` : "rgb(var(--fg) / calc(0.3 * var(--fg-k)))",
                  background: active ? `${d.color}18` : "rgb(var(--fg) / calc(0.04 * var(--fg-k)))",
                  border: `1px solid ${active ? d.color + "44" : "rgb(var(--fg) / calc(0.07 * var(--fg-k)))"}`,
                  borderRadius: 20,
                  padding: "4px 10px",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  whiteSpace: "nowrap",
                }}
              >
                #{d.name}
                <span style={{ marginLeft: 4, opacity: 0.6, fontSize: 10 }}>{d.count}</span>
              </button>
            );
          })}
        </div>

        <div style={{ flex: 1 }} />

        {/* Search */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "rgb(var(--fg) / calc(0.04 * var(--fg-k)))",
          border: "1px solid rgb(var(--fg) / calc(0.08 * var(--fg-k)))",
          borderRadius: 8,
          padding: "6px 12px",
          width: 200,
        }}>
          <Search size={13} color="rgb(var(--fg) / calc(0.25 * var(--fg-k)))" />
          <input
            placeholder="Search links..."
            style={{
              background: "none",
              border: "none",
              outline: "none",
              fontSize: 12,
              color: "var(--text)",
              fontFamily: "var(--font-dm-mono)",
              width: "100%",
            }}
          />
        </div>

        {/* New Tag button */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => openTagModal()}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 14px",
            background: "rgb(var(--fg) / calc(0.04 * var(--fg-k)))",
            border: "1px solid rgb(var(--fg) / calc(0.08 * var(--fg-k)))",
            borderRadius: 8,
            color: "rgb(var(--fg) / calc(0.4 * var(--fg-k)))",
            fontSize: 12,
            fontFamily: "var(--font-syne)",
            fontWeight: 600,
            cursor: "pointer",
            letterSpacing: "0.04em",
          }}
        >
          <Tag size={13} />
          New Tag
        </motion.button>

        {/* Add button */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setAddModalOpen(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 14px",
            background: "rgb(var(--amber-rgb) / 0.15)",
            border: "1px solid rgb(var(--amber-rgb) / 0.35)",
            borderRadius: 8,
            color: "var(--amber)",
            fontSize: 12,
            fontFamily: "var(--font-syne)",
            fontWeight: 600,
            cursor: "pointer",
            letterSpacing: "0.04em",
          }}
        >
          <Plus size={13} />
          Add Link
        </motion.button>

        {user?.email && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            background: "rgb(var(--fg) / calc(0.04 * var(--fg-k)))",
            border: "1px solid rgb(var(--fg) / calc(0.08 * var(--fg-k)))",
            borderRadius: 8,
            padding: "5px 10px",
          }}>
            <div style={{
              width: 20,
              height: 20,
              borderRadius: "50%",
              background: "rgb(var(--amber-rgb) / 0.2)",
              border: "1px solid rgb(var(--amber-rgb) / 0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 10,
              fontFamily: "var(--font-syne)",
              fontWeight: 700,
              color: "var(--amber)",
              flexShrink: 0,
            }}>
              {user.email[0].toUpperCase()}
            </div>
            <span style={{
              fontSize: 12,
              fontFamily: "var(--font-dm-mono)",
              color: "rgb(var(--fg) / calc(0.55 * var(--fg-k)))",
              maxWidth: 150,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}>
              {user.email}
            </span>
          </div>
        )}

        {/* Logout */}
        <ThemeToggle />
        <button
          onClick={handleLogout}
          style={{
            background: "rgb(var(--fg) / calc(0.04 * var(--fg-k)))",
            border: "1px solid rgb(var(--fg) / calc(0.07 * var(--fg-k)))",
            borderRadius: 8,
            padding: "7px 10px",
            color: "rgb(var(--fg) / calc(0.3 * var(--fg-k)))",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
          }}
        >
          <LogOut size={13} />
        </button>
      </motion.header>

      {/* ── Graph Canvas ────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.4 }}
        style={{ flex: 1, position: "relative", overflow: "hidden" }}
      >
        {isLoading && nodes.length === 0 ? (
          <div style={{
            position: "absolute", inset: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            flexDirection: "column", gap: 12,
          }}>
            <Loader2 size={24} color="rgb(var(--amber-rgb) / 0.6)" style={{ animation: "spin 1s linear infinite" }} />
            <span style={{ fontSize: 12, fontFamily: "var(--font-dm-mono)", color: "rgb(var(--fg) / calc(0.2 * var(--fg-k)))" }}>
              Loading your graph...
            </span>
          </div>
        ) : (
          <PocketGraph />
        )}

        {/* Stats badge */}
        {!isLoading && (
          <div style={{
            position: "absolute",
            bottom: 16,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgb(var(--panel) / 0.85)",
            border: "1px solid rgb(var(--fg) / calc(0.08 * var(--fg-k)))",
            borderRadius: 20,
            padding: "5px 14px",
            fontSize: 11,
            fontFamily: "var(--font-dm-mono)",
            color: "rgb(var(--fg) / calc(0.3 * var(--fg-k)))",
            backdropFilter: "blur(12px)",
            pointerEvents: "none",
            zIndex: 10,
          }}>
            {linkCount} links · {tagNodes.length} tags
          </div>
        )}
      </motion.div>

      {/* ── Panels ──────────────────────────────────────── */}
      <NodeDetailPanel />
      <AddLinkModal />
      <EditLinkModal />
      <TagModal />
    </div>
  );
}
