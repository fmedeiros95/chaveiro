import { File, Folder, Link2, Package } from "lucide-react";
import Link from "next/link";
import { formatSize } from "@/lib/format";
import { repoHref } from "../lib/paths";
import type { Entry } from "../server/explorer";

const ICONS = { dir: Folder, file: File, symlink: Link2, submodule: Package };

export function FileList({ id, branch, path, entries }: { id: number; branch: string; path: string; entries: Entry[] }) {
  if (entries.length === 0) {
    return <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Não há arquivos aqui.</p>;
  }
  const parent = path.split("/").slice(0, -1).join("/");
  const row = "flex items-center gap-3 px-4 py-2 text-sm hover:bg-muted";

  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
      {path && (
        <li>
          <Link className={row} href={repoHref(id, { ref: branch, path: parent })} aria-label="Pasta acima">
            <Folder className="size-4 text-primary" /> ..
          </Link>
        </li>
      )}
      {entries.map((entry) => {
        const Icon = ICONS[entry.type];
        return (
          <li key={entry.path}>
            <Link className={row} href={repoHref(id, { ref: branch, path: entry.path })} prefetch={false}>
              <Icon className={`size-4 shrink-0 ${entry.type === "dir" ? "text-primary" : "text-muted-foreground"}`} />
              <span className="min-w-0 flex-1 truncate">{entry.name}</span>
              {entry.type === "file" && (
                <span className="text-xs text-muted-foreground tabular-nums">{formatSize(entry.size)}</span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
