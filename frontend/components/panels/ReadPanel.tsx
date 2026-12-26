"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft } from "lucide-react";
import { formatDate, parseUrl, PLATFORMS, STATUSES, tagColor } from "@/lib/link";
import { useAppStore } from "@/lib/store";
import type { ApiLink, LinkStatus } from "@/lib/types";

/** Render with key={link.id} so scroll position and the delete prompt reset per link. */
export function ReadPanel({ link }: { link: ApiLink }) {
  const { tags, links, select, openDialog, updateStatus, deleteLink } = useAppStore();
  const [confirming, setConfirming] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  const platform = PLATFORMS[link.platform];
  const href = parseUrl(link.url)?.href;
  const connected = links.filter((l) => l.id !== link.id && l.tags.some((t) => link.tags.some((own) => own.id === t.id))).slice(0, 4);

  useEffect(() => { back.current?.focus({ preventScroll: true }); }, []);

  return (
    <aside className="read" aria-label="Saved link" onKeyDown={(e) => { if (e.key === "Escape") select(null); }}>
      <div className="read-bar">
        <button ref={back} type="button" className="btn btn-plain" onClick={() => select(null)}><ChevronLeft size={20} />Graph</button>
        <button type="button" className="btn" onClick={() => openDialog({ kind: "edit", link })}>Edit</button>
      </div>
      <article>
        <p className="muted row"><i className="bar" style={{ background: platform.color }} />{platform.label}, saved {formatDate(link.createdAt)}</p>
        <h1>{link.customName}</h1>
        {href && <a className="btn btn-ink btn-big" href={href} target="_blank" rel="noopener noreferrer">Open link<ArrowUpRight size={20} /></a>}
        <p className="read-url muted mono">{link.url}</p>

        <h2>Note</h2>
        {link.note
          ? <p className="read-note">{link.note}</p>
          : <button type="button" className="text-link" onClick={() => openDialog({ kind: "edit", link })}>Add a note about why you saved this</button>}

        <h2 id="read-status">Status</h2>
        <div className="segments" role="group" aria-labelledby="read-status">
          {Object.entries(STATUSES).map(([value, s]) => (
            <button key={value} type="button" aria-pressed={link.status === value} onClick={() => updateStatus(link.id, value as LinkStatus)}>
              <i className="dot" style={{ background: s.color }} />{s.label}
            </button>
          ))}
        </div>

        {link.tags.length > 0 && (
          <>
            <h2>Tags</h2>
            <div className="chips">
              {link.tags.map((t) => (
                <span key={t.id} className="chip chip-static" style={{ "--c": tagColor(tags.findIndex((x) => x.id === t.id)) } as React.CSSProperties}><i className="dot" />#{t.name}</span>
              ))}
            </div>
          </>
        )}

        {connected.length > 0 && (
          <>
            <h2>Connected links</h2>
            {connected.map((l) => <button key={l.id} type="button" className="connected" onClick={() => select(l.id)}>{l.customName}</button>)}
          </>
        )}

        <div className="row read-delete">
          <button type="button" className="btn btn-danger" onClick={() => (confirming ? deleteLink(link.id) : setConfirming(true))}>{confirming ? "Yes, delete this link" : "Delete"}</button>
          {confirming && <button type="button" className="btn btn-plain" onClick={() => setConfirming(false)}>Keep it</button>}
        </div>
      </article>
    </aside>
  );
}
