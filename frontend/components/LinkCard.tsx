import { formatDate, hostOf, PLATFORMS, STATUSES } from "@/lib/link";
import type { ApiLink } from "@/lib/types";

export function LinkCard({ link, active, dim, onClick }: { link: ApiLink; active: boolean; dim?: boolean; onClick?: () => void }) {
  const platform = PLATFORMS[link.platform];
  const status = STATUSES[link.status];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`card${active ? " is-active" : ""}${dim ? " is-dim" : ""}`}
      style={{ "--c": platform.color } as React.CSSProperties}
    >
      <span className="card-head">
        <strong>{platform.label}</strong>
        <span className="muted">{formatDate(link.createdAt)}</span>
      </span>
      <span className="card-body">
        <span className="card-name">{link.customName}</span>
        {link.note && <span className="card-note">{link.note}</span>}
      </span>
      <span className="card-foot">
        <span className="row"><i className="dot" style={{ background: status.color }} />{status.label}</span>
        <span className="muted mono clip">{hostOf(link.url)}</span>
      </span>
    </button>
  );
}
