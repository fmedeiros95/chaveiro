"use client";

import { Tip } from "@/components/ui/tip";
import { Terminal } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { setSshHostAction } from "@/features/accounts/actions";
import type { Account } from "@/features/accounts/types";
import { CloneHere } from "@/features/local/components/clone-here";
import { cloneCommand, type Protocol } from "../lib/commands";
import { CopyButton } from "./copy-button";
import { ProtocolTabs } from "./protocol-tabs";

type Props = { githubId: number; owner: string; name: string; accounts: Account[]; compact?: boolean };

export function CloneDialog({ githubId, owner, name, accounts, compact }: Props) {
  const [protocol, setProtocol] = useState<Protocol>("token");
  const [accountId, setAccountId] = useState(String(accounts[0]?.id));
  const account = accounts.find((a) => String(a.id) === accountId) ?? accounts[0];
  const command = cloneCommand(
    { owner, name, sshHost: account.sshHost, credentialHelper: account.credentialHelper },
    protocol,
  );

  return (
    <Dialog>
      <Tip label="Comando de clone ou clonar aqui">
        <DialogTrigger
          render={<Button variant={compact ? "ghost" : "default"} size={compact ? "icon-sm" : "lg"} />}
          aria-label={compact ? `Clonar ${name}` : undefined}
        >
          <Terminal />
          {!compact && "Clonar"}
        </DialogTrigger>
      </Tip>
      <DialogContent className="grid-cols-1 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="break-all pr-6">
            Clonar {owner}/{name}
          </DialogTitle>
          <DialogDescription>Copie o comando e rode no terminal, na pasta onde quer o projeto.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          <ProtocolTabs value={protocol} onChange={setProtocol} />
          {accounts.length > 1 && (
            <Segmented
              label="Conta"
              options={accounts.map((a) => ({ value: String(a.id), label: a.login }))}
              value={String(account.id)}
              onChange={setAccountId}
            />
          )}
        </div>
        <pre className="min-w-0 rounded-lg bg-muted p-3 font-mono text-xs break-all whitespace-pre-wrap select-all">{command}</pre>
        <div className="justify-self-end">
          <CopyButton text={command} label="Copiar comando" />
        </div>
        <CloneHere key={`clone-${account.id}`} githubId={githubId} accountId={account.id} />
        {protocol === "ssh" && <SshHostForm key={`ssh-${account.id}`} account={account} />}
        {protocol === "token" && (
          <p className="text-xs text-muted-foreground">
            Usa o token de {account.login} salvo aqui, sem pedir senha, inclusive no pull e no push. O token não vai no
            comando. Se mover a pasta do Chaveiro, abra o app uma vez para atualizar o atalho.
          </p>
        )}
        {protocol === "gh" && (
          <p className="text-xs text-muted-foreground">
            Usa a conta ativa do gh. Para trocar: <code className="font-mono">gh auth switch</code>
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SshHostForm({ account }: { account: Account }) {
  const [host, setHost] = useState(account.sshHost);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-1.5 border-t pt-3"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await setSshHostAction(account.id, host);
          setError(result.ok ? null : result.error);
        });
      }}
    >
      <Label htmlFor="ssh-host">Host SSH da conta {account.login}</Label>
      <div className="flex gap-2">
        <Input id="ssh-host" value={host} onChange={(e) => setHost(e.target.value)} className="font-mono" />
        <Button type="submit" variant="outline" disabled={pending || host === account.sshHost}>
          Salvar host
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Se você usa uma chave SSH por conta, coloque o apelido do ~/.ssh/config (ex.: github-trabalho).
      </p>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
