"use client";

import { ListChecks } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cloneScript, type Protocol } from "../lib/commands";
import { CopyButton } from "./copy-button";
import { ProtocolTabs } from "./protocol-tabs";

export function BulkCloneDialog({ targets }: { targets: { owner: string; name: string; sshHost: string }[] }) {
  const [protocol, setProtocol] = useState<Protocol>("ssh");
  const script = cloneScript(targets, protocol);

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" disabled={targets.length === 0} />}>
        <ListChecks /> Clonar os {targets.length} da lista
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Clonar {targets.length} repositórios</DialogTitle>
          <DialogDescription>
            Cria uma pasta por dono e pula o que já existe. Filtre a lista antes para escolher o que entra.
          </DialogDescription>
        </DialogHeader>
        <ProtocolTabs value={protocol} onChange={setProtocol} />
        <pre className="max-h-72 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs">{script}</pre>
        <div className="justify-self-end">
          <CopyButton text={script} label="Copiar script" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
