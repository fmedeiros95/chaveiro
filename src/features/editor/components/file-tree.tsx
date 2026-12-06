"use client";

import { ChevronRight, File, Folder, FolderGit2, FolderOpen, Trash2 } from "lucide-react";
import type { Node } from "../lib/tree";

type Props = {
  nodes: Node[];
  expanded: ReadonlySet<string>;
  active: string | null;
  changed: ReadonlyMap<string, "added" | "modified" | "deleted">;
  canEdit: boolean;
  onToggle: (path: string) => void;
  onOpen: (path: string) => void;
  onDelete: (path: string) => void;
};

const MARK = { added: "text-emerald-600 dark:text-emerald-400", modified: "text-amber-600 dark:text-amber-400", deleted: "" };

export function FileTree(props: Props) {
  return (
    <ul role="tree" aria-label="Arquivos do repositório" className="py-1 text-[13px]">
      <Level {...props} depth={0} />
    </ul>
  );
}

function Level({ nodes, depth, ...props }: Props & { depth: number }) {
  const { expanded, active, changed, canEdit, onToggle, onOpen, onDelete } = props;
  return nodes.map((node) => {
    const open = expanded.has(node.path);
    const status = changed.get(node.path);
    const pad = { paddingLeft: `${depth * 12 + 6}px` };
    if (node.kind === "dir") {
      return (
        <li key={node.path} role="treeitem" aria-expanded={open} aria-selected={false}>
          <button type="button" onClick={() => onToggle(node.path)} style={pad} className="flex h-6 w-full items-center gap-1 pr-2 text-left hover:bg-muted pointer-coarse:h-8">
            <ChevronRight className={`size-3.5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`} />
            {open ? <FolderOpen className="size-3.5 shrink-0 text-primary" /> : <Folder className="size-3.5 shrink-0 text-primary" />}
            <span className="truncate">{node.name}</span>
          </button>
          {open && (
            <ul role="group">
              <Level {...props} nodes={node.children} depth={depth + 1} />
            </ul>
          )}
        </li>
      );
    }
    if (node.kind === "submodule") {
      return (
        <li key={node.path} role="treeitem" aria-selected={false} style={pad} className="flex h-6 items-center gap-1 pr-2 pl-5 text-muted-foreground" title="Submódulo: abre em outro repositório">
          <FolderGit2 className="ml-[18px] size-3.5 shrink-0" />
          <span className="truncate">{node.name}</span>
        </li>
      );
    }
    const selected = node.path === active;
    return (
      <li key={node.path} role="treeitem" aria-selected={selected} className="group/item relative">
        <button
          type="button"
          onClick={() => onOpen(node.path)}
          style={{ paddingLeft: `${depth * 12 + 24}px` }}
          className={`flex h-6 w-full items-center gap-1.5 pr-7 text-left hover:bg-muted pointer-coarse:h-8 ${selected ? "bg-primary/10 text-foreground" : ""}`}
        >
          <File className="size-3.5 shrink-0 text-muted-foreground" />
          <span className={`truncate ${status ? MARK[status] : ""}`}>{node.name}</span>
          {status && <span className={`ml-auto text-[11px] font-semibold ${MARK[status]}`}>{status === "added" ? "A" : "M"}</span>}
        </button>
        {canEdit && (
          <button
            type="button"
            onClick={() => onDelete(node.path)}
            aria-label={`Apagar ${node.path}`}
            title="Apagar arquivo"
            className="absolute top-0.5 right-1 flex size-5 items-center justify-center rounded text-muted-foreground opacity-0 group-hover/item:opacity-100 hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 pointer-coarse:size-7 pointer-coarse:opacity-100"
          >
            <Trash2 className="size-3" />
          </button>
        )}
      </li>
    );
  });
}
