"use client";

import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import type { ActingAccount } from "../server/accounts";

/** Estado comum: com qual conta agir e o texto sendo escrito. */
export function useComposer(accounts: ActingAccount[]) {
  const [accountId, setAccountId] = useState(accounts[0]?.id);
  const [text, setText] = useState("");
  const account = accounts.find((a) => a.id === accountId) ?? accounts[0];
  return { account, setAccountId, text, setText, clear: () => setText("") };
}

type Props = ReturnType<typeof useComposer> & { accounts: ActingAccount[]; children: React.ReactNode };

export function Composer({ accounts, account, setAccountId, text, setText, children }: Props) {
  return (
    <section className="grid gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="composer" className="text-sm font-medium">
          Responder como {account.login}
        </label>
        {accounts.length > 1 && (
          <Segmented
            label="Conta"
            options={accounts.map((a) => ({ value: String(a.id), label: a.login }))}
            value={String(account.id)}
            onChange={(value) => setAccountId(Number(value))}
          />
        )}
      </div>
      <textarea
        id="composer"
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Escreva em markdown…"
        className="w-full resize-y rounded-lg border bg-background p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      />
      <div className="flex flex-wrap justify-end gap-2">{children}</div>
    </section>
  );
}
