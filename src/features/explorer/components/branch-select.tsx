"use client";

import { GitBranch } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { SearchSelect } from "@/components/ui/search-select";
import { repoHref, type RepoTab, type RepoName } from "../lib/paths";

type Props = { repoName: RepoName; branches: string[]; current: string; tab?: RepoTab };

export function BranchSelect({ repoName, branches, current, tab }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <SearchSelect
      options={branches.includes(current) ? branches : [current, ...branches]}
      value={current}
      // Volta para a raiz: o caminho pode não existir na outra branch.
      onChange={(branch) => startTransition(() => router.push(repoHref(repoName, { ref: branch, tab })))}
      label={`Branch atual: ${current}. Trocar de branch`}
      placeholder="Buscar branch…"
      noun="branches"
      icon={<GitBranch className="size-3.5 shrink-0 text-muted-foreground" />}
      pending={pending}
      mono
      align="end"
    />
  );
}
