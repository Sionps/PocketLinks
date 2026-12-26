"use client";
import { useEffect, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { ThemeToggle } from "@/components/ThemeToggle";
import { authClient } from "@/lib/api";

function FloatingNodes() {
  const nodes = [
    { x: "12%", y: "20%", size: 48, color: "#818cf8", delay: 0 },
    { x: "75%", y: "15%", size: 64, color: "#f472b6", delay: 1.2 },
    { x: "88%", y: "55%", size: 40, color: "#34d399", delay: 0.6 },
    { x: "8%",  y: "70%", size: 56, color: "#f0a030", delay: 1.8 },
    { x: "55%", y: "80%", size: 44, color: "#38bdf8", delay: 0.3 },
    { x: "30%", y: "10%", size: 36, color: "#f0a030", delay: 2.1 },
    { x: "65%", y: "45%", size: 52, color: "#818cf8", delay: 0.9 },
  ];

  const links = [
    { x1: "12%", y1: "20%", x2: "30%", y2: "10%", delay: 0.5 },
    { x1: "75%", y1: "15%", x2: "65%", y2: "45%", delay: 1.0 },
    { x1: "65%", y1: "45%", x2: "88%", y2: "55%", delay: 1.5 },
    { x1: "8%",  y1: "70%", x2: "55%", y2: "80%", delay: 0.8 },
    { x1: "30%", y1: "10%", x2: "75%", y2: "15%", delay: 2.0 },
  ];

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        {links.map((l, i) => (
          <motion.line
            key={i}
            x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
            stroke="rgb(var(--fg) / calc(0.06 * var(--fg-k)))"
            strokeWidth={1}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.5, 0.3] }}
            transition={{ delay: l.delay, duration: 2, repeat: Infinity, repeatType: "reverse" }}
          />
        ))}
      </svg>
      {nodes.map((n, i) => (
        <motion.div
          key={i}
          style={{
            position: "absolute",
            left: n.x, top: n.y,
            width: n.size, height: n.size,
            borderRadius: "50%",
            border: `1px solid ${n.color}44`,
            background: `radial-gradient(circle at 35% 35%, ${n.color}18, transparent)`,
            boxShadow: `0 0 20px ${n.color}22`,
          }}
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 4 + i * 0.5, repeat: Infinity, delay: n.delay, ease: "easeInOut" }}
        />
      ))}
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at center, transparent 40%, var(--bg) 100%)",
      }} />
    </div>
  );
}

type Provider = "google" | "github";
const PROVIDERS: { id: Provider; label: string }[] = [
  ...(process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1" ? [{ id: "google" as const, label: "Google" }] : []),
  { id: "github", label: "GitHub" },
];

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, setAuth } = useAppStore();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [loading, setLoading] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function checkAuth() {
      if (isAuthenticated) { router.replace("/app"); return; }
      const { data } = await authClient.getSession();
      if (data) {
        setAuth(data.user);
        router.replace("/app");
        return;
      }
      // Better Auth comes back here with ?error=<code> when sign-in fails.
      const code = new URLSearchParams(window.location.search).get("error");
      if (code === "account_not_linked") setError("This email belongs to an account that can't be linked to this provider.");
      else if (code) setError("Sign-in failed. Please try again.");
      setIsCheckingAuth(false);
    }
    checkAuth();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = async (provider: Provider) => {
    setLoading(provider);
    setError(null);
    const { error } = await authClient.signIn.social({ provider, callbackURL: "/app", errorCallbackURL: "/login" });
    // On success the browser is already leaving for the provider.
    if (error) {
      setError("Something went wrong. Please try again.");
      setLoading(null);
    }
  };

  if (isCheckingAuth) {
    return (
      <div style={{ height: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)" }}>
        <Loader2 size={24} className="spin" />
      </div>
    );
  }

  return (
    <div className="grid-bg" style={{
      height: "100dvh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
    }}>
      <MotionConfig reducedMotion="user"><FloatingNodes /></MotionConfig>
      <ThemeToggle style={{ position: "absolute", top: 16, right: 16, zIndex: 10 }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: "relative",
          zIndex: 10,
          width: "min(400px, calc(100% - 32px))",
          background: "var(--card)",
          border: "1px solid var(--line)",
          borderTop: "4px solid #f5ae3d",
          borderRadius: 16,
          boxShadow: "0 32px 80px rgb(0 0 0 / calc(0.6 * var(--shadow-k)))",
        }}
      >
        <div style={{ padding: "28px 28px 32px" }}>
          <div style={{ marginBottom: 28, textAlign: "center" }}>
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              style={{
                fontFamily: "var(--font-fraunces)",
                fontSize: 38,
                fontWeight: 500,
                fontStyle: "italic",
                color: "var(--text)",
                letterSpacing: "-0.02em",
                marginBottom: 6,
              }}
            >
              PocketLinks
            </motion.h1>
            <p className="muted">
              Your knowledge graph
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {error && (
              <div role="alert" className="error">
                {error}
              </div>
            )}

            {PROVIDERS.map(({ id, label }) => (
              <button key={id} type="button" className="btn btn-primary btn-big" onClick={() => signIn(id)} disabled={loading !== null}>
                {loading === id && <Loader2 size={18} className="spin" />}
                Continue with {label}
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
