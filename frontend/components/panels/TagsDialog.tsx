"use client";
import { useState } from "react";
import { Dialog } from "./Dialog";
import { tagColor } from "@/lib/link";
import { useAppStore } from "@/lib/store";
import type { ApiTag } from "@/lib/types";

const messageFor = (err: unknown) =>
  err instanceof Error && err.message === "TAG_ALREADY_EXISTS" ? "You already have a tag with that name." : "That didn't work. Try again.";

export function TagsDialog() {
  const { tags, createTag, openDialog } = useAppStore();
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError("");
    try { await createTag(name.trim()); setName(""); } catch (err) { setError(messageFor(err)); }
  };

  return (
    <Dialog title="Tags" closeLabel="Done" onClose={() => openDialog(null)}>
      <div className="sheet-body">
        <form className="row" onSubmit={create}>
          <input className="input" aria-label="New tag name" placeholder="New tag" autoComplete="off" data-autofocus="" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn btn-primary">Create</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
        {tags.map((tag, i) => <TagRow key={tag.id} tag={tag} color={tagColor(i)} onError={setError} />)}
        <p className="muted">Deleting a tag keeps its links.</p>
      </div>
    </Dialog>
  );
}

function TagRow({ tag, color, onError }: { tag: ApiTag; color: string; onError: (message: string) => void }) {
  const { updateTag, deleteTag } = useAppStore();
  const [name, setName] = useState(tag.name);
  const [confirming, setConfirming] = useState(false);
  const changed = !!name.trim() && name.trim().toLowerCase() !== tag.name;

  const run = async (action: () => Promise<void>) => {
    onError("");
    try { await action(); } catch (err) { onError(messageFor(err)); }
  };

  return (
    <form className="row" onSubmit={(e) => { e.preventDefault(); if (changed) run(() => updateTag(tag.id, name.trim())); }}>
      <i className="dot" style={{ background: color }} />
      <input className="input" aria-label={`Rename ${tag.name}`} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
      {changed ? (
        <button type="submit" className="btn">Rename</button>
      ) : (
        <button
          type="button" className={`btn btn-danger${confirming ? "" : " btn-plain"}`}
          aria-label={`${confirming ? "Confirm deleting" : "Delete"} ${tag.name}`}
          onBlur={() => setConfirming(false)} onClick={() => (confirming ? run(() => deleteTag(tag.id)) : setConfirming(true))}
        >
          {confirming ? "Yes, delete" : "Delete"}
        </button>
      )}
    </form>
  );
}
