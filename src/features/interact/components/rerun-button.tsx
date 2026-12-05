"use client";

import { RotateCw } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { rerunAction } from "../actions";
import type { ActingAccount } from "../server/accounts";
import { ConfirmButton } from "./confirm-button";

export function RerunButton({ githubId, runId, fullName, accounts }: { githubId: number; runId: number; fullName: string; accounts: ActingAccount[] }) {
  const writers = accounts.filter((a) => a.canWrite);
  const [accountId, setAccountId] = useState(writers[0]?.id);
  const account = writers.find((a) => a.id === accountId) ?? writers[0];
  if (!account) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {writers.length > 1 && (
        <Segmented label="Conta" options={writers.map((a) => ({ value: String(a.id), label: a.login }))} value={String(account.id)} onChange={(v) => setAccountId(Number(v))} />
      )}
      <ConfirmButton
        label="Rodar de novo o que falhou"
        icon={<RotateCw />}
        title="Rodar os jobs que falharam?"
        description={`${fullName}, como ${account.login}. Consome minutos do GitHub Actions e pode repetir um deploy.`}
        action={() => rerunAction({ githubId, accountId: account.id }, runId)}
      />
    </div>
  );
}
