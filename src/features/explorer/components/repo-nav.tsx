"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LinkPending } from "@/components/layout/link-pending";
import { parseRepoSegments, repoHref, tabOf, type RepoTab, type RepoName } from "../lib/paths";
import { BranchSelect } from "./branch-select";

const TABS: { value: RepoTab | undefined; label: string }[] = [
  { value: undefined, label: "Arquivos" },
  { value: "commits", label: "Commits" },
  { value: "prs", label: "Pull requests" },
  { value: "issues", label: "Issues" },
  { value: "actions", label: "Actions" },
];

const decode = (segment: string) => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

/** Fica no layout: abas e seletor não são redesenhados a cada navegação. */
export function RepoNav({ repoName, branches, defaultBranch }: { repoName: RepoName; branches: string[]; defaultBranch: string }) {
  const pathname = usePathname();
  const ref = useSearchParams().get("ref");
  // pathname = /dono/repo/...: os dois primeiros segmentos são o dono e o nome.
  const route = parseRepoSegments(pathname.split("/").slice(3).map(decode));
  const tab = tabOf(route);
  const branch = ref ?? defaultBranch;
  const showBranches = route?.view === "files" || (route?.view === "list" && route.tab === "commits");

  return (
    <div className="flex min-h-10 flex-wrap items-end justify-between gap-3 border-b">
      <nav className="flex max-w-full gap-4 overflow-x-auto whitespace-nowrap" aria-label="Seções do repositório">
        {TABS.map(({ value, label }) => (
          <Link
            key={label}
            href={repoHref(repoName, { ref: ref ?? undefined, tab: value })}
            aria-current={tab === value ? "page" : undefined}
            className="flex min-h-10 items-center gap-1.5 border-b-2 border-transparent px-1 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground"
          >
            {label}
            <LinkPending />
          </Link>
        ))}
      </nav>
      {showBranches && (
        <div className="pb-2">
          <BranchSelect repoName={repoName} branches={branches} current={branch} tab={tab} />
        </div>
      )}
    </div>
  );
}
