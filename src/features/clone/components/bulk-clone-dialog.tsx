"use client";

import { ListChecks } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cloneScript, type CloneTarget, type Protocol } from "../lib/commands";
import { CopyButton } from "./copy-button";
import { ProtocolTabs } from "./protocol-tabs";

export function BulkCloneDialog({ targets }: { targets: CloneTarget[] }) {
  const [protocol, setProtocol] = useState<Protocol>("token");
  const script = cloneScript(targets, protocol);

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" disabled={targets.length === 0} />}>
        <ListChecks /> Clonar os {targets.length} da lista
      </DialogTrigger>
      <DialogContent className="grid-cols-1 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Clonar {targets.length} repositórios</DialogTitle>
          <DialogDescription>
            Cria uma pasta por dono e pula o que já existe. Filtre a lista antes para escolher o que entra.
          </DialogDescription>
        </DialogHeader>
        <div className="justify-self-start">
          <ProtocolTabs value={protocol} onChange={setProtocol} />
        </div>
        {/* Uma linha por repositório, quebrando com recuo em vez de rolar para o lado. */}
        <pre className="max-h-72 min-w-0 overflow-y-auto rounded-lg bg-muted p-3 font-mono text-xs break-all whitespace-pre-wrap">
          {script.split("\n").map((line, index) => (
            <span key={index} className="block pb-1 pl-4 -indent-4">
              {line}
              {"\n"}
            </span>
          ))}
        </pre>
        <div className="justify-self-end">
          <CopyButton text={script} label="Copiar script" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
