"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Network, Plus } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PocketTree } from "@/components/graph/PocketTree";
import { LinkDialog } from "@/components/panels/LinkDialog";
import { ReadPanel } from "@/components/panels/ReadPanel";
import { TagsDialog } from "@/components/panels/TagsDialog";
import { authClient } from "@/lib/api";
import { matches, tagColor } from "@/lib/link";
import { useAppStore } from "@/lib/store";

const PocketGraph = dynamic(
  () => import("@/components/graph/PocketGraph").then((m) => m.PocketGraph),
  { ssr: false }
);

// Same breakpoint as the phone rules in globals.css.
const PHONE = "(max-width: 719px)";
const useIsPhone = () =>
  useSyncExternalStore(
    (notify) => { const mq = matchMedia(PHONE); mq.addEventListener("change", notify); return () => mq.removeEventListener("change", notify); },
    () => matchMedia(PHONE).matches,
    () => false
  );

export default function AppPage() {
  const {
    isAuthenticated, setAuth, clearAuth, user, status, loadData,
    tags, links, selectedId, freshId, filter, query, dialog, toast,
    toggleFilter, setQuery, clearFilters, openDialog,
  } = useAppStore();
  const router = useRouter();
  const isPhone = useIsPhone();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    async function init() {
      if (!isAuthenticated) {
        const { data } = await authClient.getSession();
        if (!data) { router.replace("/login"); return; }
        setAuth(data.user);
      }
      setIsCheckingAuth(false);
      await loadData();
    }
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isCheckingAuth) return <div className="app center"><Loader2 className="spin" aria-label="Loading" /></div>;

  const selected = links.find((l) => l.id === selectedId);
  const noMatch = links.length > 0 && !links.some((l) => matches(l, filter, query));

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo"><Network size={20} />PocketLinks</div>
        <div className="tagbar" role="group" aria-label="Filter by tag">
          {tags.map((tag, i) => (
            <button key={tag.id} type="button" className="chip" aria-pressed={filter === tag.id} onClick={() => toggleFilter(tag.id)} style={{ "--c": tagColor(i) } as React.CSSProperties}>
              <i className="dot" />#{tag.name}
              <span className="muted">{links.filter((l) => l.tags.some((t) => t.id === tag.id)).length}</span>
            </button>
          ))}
        </div>
        <input type="search" className="input search" aria-label="Search links" placeholder="Search links" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="button" className="btn" onClick={() => openDialog({ kind: "tags" })}>Tags</button>
        <button type="button" className="btn btn-primary wide-only" onClick={() => openDialog({ kind: "add", url: "" })}><Plus size={18} />Add Link</button>
        {user?.email && <span className="email muted mono clip">{user.email}</span>}
        <ThemeToggle />
        <button type="button" className="btn btn-icon" aria-label="Log out" title="Log out" onClick={async () => { await clearAuth(); router.push("/login"); }}><LogOut size={18} /></button>
      </header>

      <div className="workspace">
        <main className="stage">
          {status === "loading" && <div className="center fill"><Loader2 className="spin" />Loading your graph…</div>}
          {status === "error" && (
            <div className="center fill" role="alert">Couldn&apos;t load your links.<button type="button" className="btn" onClick={loadData}>Try again</button></div>
          )}
          {status === "ready" && (isPhone ? <PocketTree /> : <PocketGraph />)}
          {status === "ready" && !links.length && <p className="notice">Nothing saved yet. Paste your first link below.</p>}
          {noMatch && <p className="notice">No links match<button type="button" className="btn" onClick={clearFilters}>Show all</button></p>}
          {status === "ready" && <SaveBar key={freshId} />}
        </main>
        {selected && <ReadPanel key={selected.id} link={selected} />}
      </div>

      {dialog?.kind === "add" && <LinkDialog initialUrl={dialog.url} />}
      {dialog?.kind === "edit" && <LinkDialog link={dialog.link} />}
      {dialog?.kind === "tags" && <TagsDialog />}
      <div className="toast" role="status">{toast && <span>{toast}</span>}</div>
    </div>
  );
}

/** Keyed by the last saved link, so the field empties on save but survives a cancelled form. */
function SaveBar() {
  const openDialog = useAppStore((s) => s.openDialog);
  const [url, setUrl] = useState("");
  return (
    <form className="savebar" onSubmit={(e) => { e.preventDefault(); openDialog({ kind: "add", url: url.trim() }); }}>
      <input className="input" aria-label="Paste a link to save" placeholder="Paste a link to save it" inputMode="url" autoComplete="off" value={url} onChange={(e) => setUrl(e.target.value)} />
      <button type="submit" className="btn btn-primary">Save</button>
    </form>
  );
}
