"use client";

import { GitBranch } from "lucide-react";
import { useRouter } from "next/navigation";
import { repoHref } from "../lib/paths";

type Props = { id: number; branches: string[]; current: string; tab?: string };

export function BranchSelect({ id, branches, current, tab }: Props) {
  const router = useRouter();
  const options = branches.includes(current) ? branches : [current, ...branches];
  return (
    <label className="flex h-9 items-center gap-2 rounded-lg border bg-card pl-3 text-sm">
      <GitBranch className="size-4 text-muted-foreground" />
      <span className="sr-only">Branch</span>
      <select
        className="h-full max-w-56 bg-card pr-2 outline-none"
        value={current}
        // Volta para a raiz: o caminho pode não existir na outra branch.
        onChange={(e) => router.push(repoHref(id, { ref: e.target.value, tab }))}
      >
        {options.map((branch) => (
          <option key={branch}>{branch}</option>
        ))}
      </select>
    </label>
  );
}
