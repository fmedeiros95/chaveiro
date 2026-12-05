"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronsUpDown, GitBranch, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { repoHref, type RepoTab } from "../lib/paths";

type Props = { id: number; branches: string[]; current: string; tab?: RepoTab };

export function BranchSelect({ id, branches, current, tab }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const options = branches.includes(current) ? branches : [current, ...branches];
  return (
    <Combobox.Root
      items={options}
      value={current}
      // Volta para a raiz: o caminho pode não existir na outra branch.
      onValueChange={(value: string | null) => {
        if (value) startTransition(() => router.push(repoHref(id, { ref: value, tab })));
      }}
    >
      <Combobox.Trigger
        aria-label={`Branch atual: ${current}. Trocar de branch`}
        className="flex h-8 max-w-72 items-center gap-2 rounded-lg border bg-card px-2.5 text-sm hover:bg-muted data-popup-open:bg-muted"
      >
        {pending ? (
          <LoaderCircle className="size-3.5 shrink-0 animate-spin text-primary" aria-label="Carregando" />
        ) : (
          <GitBranch className="size-3.5 shrink-0 text-muted-foreground" />
        )}
        <span className="truncate font-mono text-xs">{current}</span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner align="end" sideOffset={6} className="z-50">
          <Combobox.Popup className="w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl outline-none">
            <Combobox.Input
              placeholder="Buscar branch…"
              className="w-full border-b bg-transparent px-3 py-2.5 text-sm outline-none"
            />
            <Combobox.Empty className="px-3 text-sm text-muted-foreground not-empty:py-3">
              Nenhuma branch com esse nome.
            </Combobox.Empty>
            <Combobox.List className="max-h-72 overflow-y-auto p-1 empty:p-0">
              {(branch: string) => (
                <Combobox.Item
                  key={branch}
                  value={branch}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 font-mono text-xs outline-none data-highlighted:bg-primary/12"
                >
                  <span className="flex size-3.5 shrink-0 items-center">
                    <Combobox.ItemIndicator>
                      <Check className="size-3.5 text-primary" />
                    </Combobox.ItemIndicator>
                  </span>
                  <span className="min-w-0 flex-1 break-all">{branch}</span>
                </Combobox.Item>
              )}
            </Combobox.List>
            <p className="border-t px-3 py-1.5 text-xs text-muted-foreground">{options.length} branches</p>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
