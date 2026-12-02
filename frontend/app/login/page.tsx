"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { apiLogin, apiRegister, apiRefresh } from "@/lib/api";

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
            stroke="rgba(255,255,255,0.06)"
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
        background: "radial-gradient(ellipse at center, transparent 30%, #07070f 75%)",
      }} />
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, setAuth, setTokenOnly } = useAppStore();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ email: "", password: "", name: "" });

  useEffect(() => {
    async function checkAuth() {
      if (isAuthenticated) { router.replace("/app"); return; }
      const token = await apiRefresh();
      if (token) {
        setTokenOnly(token);
        router.replace("/app");
        return;
      }
      setIsCheckingAuth(false);
    }
    checkAuth();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = mode === "login"
        ? await apiLogin(form.email, form.password)
        : await apiRegister(form.email, form.password);
      setAuth(result.user, result.accessToken);
      router.replace("/app");
    } catch (err) {
      const code = err instanceof Error ? err.message : "REQUEST_FAILED";
      if (code === "INVALID_CREDENTIALS") setError("Wrong email or password.");
      else if (code === "EMAIL_ALREADY_EXISTS") setError("Email already registered.");
      else setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div style={{ height: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "#07070f" }}>
        <Loader2 size={24} color="rgba(240,160,48,0.6)" style={{ animation: "spin 1s linear infinite" }} />
      </div>
    );
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 10,
    padding: "11px 14px",
    fontSize: 14,
    color: "#e2e2f0",
    fontFamily: "var(--font-dm-mono)",
    outline: "none",
    transition: "all 0.15s ease",
  };

  return (
    <div style={{
      height: "100dvh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#07070f",
      position: "relative",
    }}>
      <FloatingNodes />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: "relative",
          zIndex: 10,
          width: 400,
          background: "rgba(12,12,22,0.92)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 18,
          backdropFilter: "blur(32px)",
          boxShadow: "0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.04)",
          overflow: "hidden",
        }}
      >
        <div style={{ height: 2, background: "linear-gradient(90deg, transparent, #f0a030, #f0a030aa, transparent)" }} />

        <div style={{ padding: "28px 28px 32px" }}>
          <div style={{ marginBottom: 28, textAlign: "center" }}>
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              style={{
                fontFamily: "var(--font-fraunces)",
                fontSize: 32,
                fontWeight: 500,
                fontStyle: "italic",
                color: "#e2e2f0",
                letterSpacing: "-0.02em",
                marginBottom: 6,
              }}
            >
              PocketLinks
            </motion.h1>
            <p style={{ fontSize: 12, fontFamily: "var(--font-dm-mono)", color: "rgba(255,255,255,0.3)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Your knowledge graph
            </p>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            background: "rgba(255,255,255,0.04)",
            borderRadius: 10,
            padding: 3,
            marginBottom: 24,
            border: "1px solid rgba(255,255,255,0.06)",
          }}>
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(null); }}
                style={{
                  padding: "8px",
                  borderRadius: 8,
                  border: "none",
                  background: mode === m ? "rgba(240,160,48,0.15)" : "transparent",
                  color: mode === m ? "#f0a030" : "rgba(255,255,255,0.3)",
                  fontSize: 12,
                  fontFamily: "var(--font-syne)",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  textTransform: "capitalize",
                  letterSpacing: "0.04em",
                }}
              >
                {m}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <AnimatePresence>
              {mode === "register" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ overflow: "hidden" }}
                >
                  <input
                    style={inputStyle}
                    placeholder="Display name"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <input
              style={inputStyle}
              type="email"
              placeholder="Email address"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
            />

            <div style={{ position: "relative" }}>
              <input
                style={{ ...inputStyle, paddingRight: 42 }}
                type={showPass ? "text" : "password"}
                placeholder="Password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                style={{
                  position: "absolute", right: 12, top: "50%",
                  transform: "translateY(-50%)",
                  background: "none", border: "none",
                  color: "rgba(255,255,255,0.3)", cursor: "pointer",
                }}
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            {error && (
              <div style={{ fontSize: 11, color: "#f87171", fontFamily: "var(--font-dm-mono)", padding: "7px 10px", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: 8 }}>
                {error}
              </div>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              style={{
                marginTop: 6,
                padding: "12px",
                background: loading ? "rgba(240,160,48,0.08)" : "rgba(240,160,48,0.15)",
                border: "1px solid rgba(240,160,48,0.35)",
                borderRadius: 10,
                color: "#f0a030",
                fontSize: 13,
                fontFamily: "var(--font-syne)",
                fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
              }}
            >
              {loading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                  style={{ width: 14, height: 14, border: "2px solid #f0a030", borderTopColor: "transparent", borderRadius: "50%" }}
                />
              ) : (
                <>
                  {mode === "login" ? "Enter Graph" : "Create Account"}
                  <ArrowRight size={14} />
                </>
              )}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
