"use client";

import { Check, FileWarning, GitMerge, MessageSquare } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { commentAction, mergeAction, reviewAction } from "../actions";
import type { ActingAccount } from "../server/accounts";
import { Composer, useComposer } from "./composer";
import { ConfirmButton } from "./confirm-button";

type Props = {
  githubId: number;
  number: number;
  fullName: string;
  accounts: ActingAccount[];
  open: boolean;
  mergeable: boolean;
  author: string;
  headSha: string;
  base: string;
};

const METHODS = [
  { value: "merge", label: "Merge commit" },
  { value: "squash", label: "Squash" },
  { value: "rebase", label: "Rebase" },
] as const;

export function PullActions({ githubId, number, fullName, accounts, open, mergeable, author, headSha, base }: Props) {
  const composer = useComposer(accounts);
  const [method, setMethod] = useState<(typeof METHODS)[number]["value"]>("merge");
  const { account, text, clear } = composer;
  if (!account) return null;

  const who = { githubId, accountId: account.id };
  const where = `${fullName}#${number}, como ${account.login}`;
  // O GitHub não deixa revisar o próprio pull request.
  const canReview = open && account.login !== author;

  return (
    <>
      <Composer accounts={accounts} {...composer}>
        <ConfirmButton
          label="Comentar"
          icon={<MessageSquare />}
          disabled={!text.trim()}
          title="Publicar comentário?"
          description={`Vai aparecer em ${where}.`}
          action={() => commentAction(who, number, text)}
          onDone={clear}
        />
        {canReview && (
          <>
            <ConfirmButton
              label="Pedir mudanças"
              icon={<FileWarning />}
              disabled={!text.trim()}
              title="Pedir mudanças?"
              description={`Registra a revisão em ${where}.`}
              action={() => reviewAction(who, number, "REQUEST_CHANGES", text, headSha)}
              onDone={clear}
            />
            <ConfirmButton
              label="Aprovar"
              icon={<Check />}
              variant="default"
              title="Aprovar o pull request?"
              description={`Registra a aprovação em ${where}${text.trim() ? ", com o texto escrito" : ""}.`}
              action={() => reviewAction(who, number, "APPROVE", text, headSha)}
              onDone={clear}
            />
          </>
        )}
      </Composer>
      {open && account.canWrite && (
        <section className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
          <p className="min-w-48 flex-1 text-sm">
            {mergeable ? `Pronto para entrar em ${base}.` : "Não dá para fazer merge agora (rascunho ou conflitos)."}
          </p>
          <Segmented label="Tipo de merge" options={[...METHODS]} value={method} onChange={setMethod} />
          <ConfirmButton
            label="Fazer merge"
            icon={<GitMerge />}
            variant="default"
            disabled={!mergeable}
            title={`Fazer merge em ${base}?`}
            description={`${where}, usando ${METHODS.find((m) => m.value === method)!.label}. Isso altera a branch ${base} no GitHub e não tem desfazer automático.`}
            action={() => mergeAction(who, number, method, headSha)}
          />
        </section>
      )}
    </>
  );
}
