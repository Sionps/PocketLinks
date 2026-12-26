"use client";
import { useState } from "react";
import { Dialog } from "./Dialog";
import { detectPlatform, parseUrl, PLATFORMS, tagColor } from "@/lib/link";
import { useAppStore } from "@/lib/store";
import type { ApiLink, Platform } from "@/lib/types";

const normalize = (name: string) => name.trim().toLowerCase().replace(/^#+/, "");

/** Adds a link, or edits `link` when it is given. */
export function LinkDialog({ link, initialUrl = "" }: { link?: ApiLink; initialUrl?: string }) {
  const { tags: allTags, filter, addLink, updateLink, openDialog } = useAppStore();
  const [url, setUrl] = useState(link?.url ?? initialUrl);
  const [platform, setPlatform] = useState<Platform>(link?.platform ?? detectPlatform(initialUrl));
  const [name, setName] = useState(link?.customName ?? "");
  const [note, setNote] = useState(link?.note ?? "");
  // Names, not ids: the API creates any tag it does not know yet.
  const [picked, setPicked] = useState<string[]>(
    link ? link.tags.map((t) => t.name) : allTags.filter((t) => t.id === filter).map((t) => t.name)
  );
  const [newTag, setNewTag] = useState("");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const parsed = parseUrl(url);
  const urlBad = !parsed && (tried || !!url.trim());
  const nameBad = tried && !name.trim();
  const options = [...new Set([...allTags.map((t) => t.name), ...picked])];

  const withNewTag = () => [...new Set([...picked, normalize(newTag)])].filter(Boolean);
  const commitTag = () => { setPicked(withNewTag()); setNewTag(""); };
  const toggle = (tag: string) => setPicked(picked.includes(tag) ? picked.filter((t) => t !== tag) : [...picked, tag]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    if (!parsed || !name.trim()) {
      setTried(true);
      e.currentTarget.querySelector<HTMLElement>(parsed ? "#link-name" : "#link-url")?.focus();
      return;
    }
    setSaving(true);
    setFailed(false);
    const data = { url: parsed.href, customName: name.trim(), platform, note: note.trim(), tags: withNewTag() };
    try {
      await (link ? updateLink(link.id, data) : addLink(data));
    } catch {
      setFailed(true);
      setSaving(false);
    }
  };

  return (
    <Dialog title={link ? "Edit link" : "Add link"} closeLabel="Cancel" onClose={() => openDialog(null)}>
      <form className="sheet-form" onSubmit={submit} noValidate>
        <div className="sheet-body">
          <div className="field">
            <label htmlFor="link-url">Link</label>
            <input
              id="link-url" className="input" inputMode="url" autoComplete="off" placeholder="Paste the link you copied"
              data-autofocus={parsed ? undefined : ""} aria-invalid={urlBad} aria-describedby="link-url-help"
              value={url} onChange={(e) => { setUrl(e.target.value); setPlatform(detectPlatform(e.target.value)); }}
            />
            <div id="link-url-help" aria-live="polite">
              {urlBad && <p className="error">This link looks incomplete. Copy it again and paste it here.</p>}
              {parsed && (
                <span className="row">
                  <label htmlFor="link-platform" className="muted">Saved from</label>
                  <select id="link-platform" className="input input-auto" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
                    {Object.entries(PLATFORMS).map(([value, p]) => <option key={value} value={value}>{p.label}</option>)}
                  </select>
                </span>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="link-name">Name</label>
            <input
              id="link-name" className="input" autoComplete="off" placeholder="What is this link about?"
              data-autofocus={parsed ? "" : undefined} aria-invalid={nameBad} aria-describedby={nameBad ? "link-name-help" : undefined}
              value={name} onChange={(e) => setName(e.target.value)}
            />
            {nameBad && <p id="link-name-help" className="error">Add a name so you can find this link later.</p>}
          </div>

          <div className="field">
            <label htmlFor="link-tag">Connect to tags <span className="muted">optional</span></label>
            {options.length > 0 && (
              <div className="chips">
                {options.map((tag, i) => (
                  <button key={tag} type="button" className="chip" aria-pressed={picked.includes(tag)} onClick={() => toggle(tag)} style={{ "--c": tagColor(i) } as React.CSSProperties}>
                    <i className="dot" />#{tag}
                  </button>
                ))}
              </div>
            )}
            <div className="row">
              <input
                id="link-tag" className="input" autoComplete="off" placeholder="New tag" value={newTag} onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && newTag.trim() && !e.nativeEvent.isComposing) { e.preventDefault(); commitTag(); } }}
              />
              <button type="button" className="btn" onClick={commitTag}>Add</button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="link-note">Note <span className="muted">optional</span></label>
            <textarea id="link-note" className="input" rows={3} placeholder="Why you saved it, or the part worth remembering" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
        <footer className="sheet-foot">
          {failed && <p className="error" role="alert">Couldn&apos;t save. Check your connection and try again.</p>}
          <button type="submit" className="btn btn-primary btn-big" disabled={saving}>{saving ? "Saving…" : link ? "Save changes" : "Save link"}</button>
        </footer>
      </form>
    </Dialog>
  );
}
