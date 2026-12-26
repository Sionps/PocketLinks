"use client";
import { LinkCard } from "@/components/LinkCard";
import { homeTag } from "@/lib/layout";
import { matches, tagColor } from "@/lib/link";
import { useAppStore } from "@/lib/store";

/** The graph for phones: the same tags and links as branches you scroll instead of pan and zoom. */
export function PocketTree() {
  const { tags, links, freshId, filter, query, select, toggleFilter } = useAppStore();
  const shown = links.filter((l) => matches(l, filter, query));
  const untagged = shown.filter((l) => !homeTag(l, tags));
  const card = (link: (typeof links)[number]) => (
    <li key={link.id}><LinkCard link={link} active={link.id === freshId} onClick={() => select(link.id)} /></li>
  );

  return (
    <div className="tree grid-bg">
      {tags.map((tag, i) => {
        const members = shown.filter((l) => (filter ? filter === tag.id : homeTag(l, tags) === tag));
        if (!members.length) return null;
        return (
          <section key={tag.id} style={{ "--c": tagColor(i) } as React.CSSProperties}>
            <button type="button" className={`hub${filter === tag.id ? " is-active" : ""}`} aria-pressed={filter === tag.id} onClick={() => toggleFilter(tag.id)}>
              <span className="clip">#{tag.name}</span>
              <span className="muted">{links.filter((l) => l.tags.some((t) => t.id === tag.id)).length}</span>
            </button>
            <ul className="branch">{members.map(card)}</ul>
          </section>
        );
      })}
      {untagged.length > 0 && <ul>{untagged.map(card)}</ul>}
    </div>
  );
}
