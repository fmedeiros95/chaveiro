"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LinkPending } from "@/components/layout/link-pending";
import { repoHref } from "../lib/paths";
import { BranchSelect } from "./branch-select";

const TABS = [
  { value: undefined, label: "Arquivos" },
  { value: "commits", label: "Commits" },
  { value: "prs", label: "Pull requests" },
  { value: "issues", label: "Issues" },
  { value: "actions", label: "Actions" },
] as const;

/** Fica no layout: abas e seletor não são redesenhados a cada navegação. */
export function RepoNav({ id, branches, defaultBranch }: { id: number; branches: string[]; defaultBranch: string }) {
  const query = useSearchParams();
  const aba = query.get("aba");
  const commit = query.get("commit");
  const tab = commit ? "commits" : TABS.find((t) => t.value === aba)?.value;
  const ref = query.get("ref");
  const branch = ref ?? defaultBranch;

  return (
    <div className="flex min-h-10 flex-wrap items-end justify-between gap-3 border-b">
      <nav className="flex gap-4" aria-label="Seções do repositório">
        {TABS.map(({ value, label }) => (
          <Link
            key={label}
            href={repoHref(id, { ref: ref ?? undefined, tab: value })}
            aria-current={tab === value ? "page" : undefined}
            className="flex items-center gap-1.5 border-b-2 border-transparent px-1 pb-2 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground"
          >
            {label}
            <LinkPending />
          </Link>
        ))}
      </nav>
      {(!tab || tab === "commits") && !commit && (
        <div className="pb-2">
          <BranchSelect id={id} branches={branches} current={branch} tab={tab} />
        </div>
      )}
    </div>
  );
}
