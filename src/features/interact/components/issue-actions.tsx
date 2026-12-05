"use client";

import { CircleCheck, CircleDot, MessageSquare } from "lucide-react";
import { commentAction, issueStateAction } from "../actions";
import type { ActingAccount } from "../server/accounts";
import { Composer, useComposer } from "./composer";
import { ConfirmButton } from "./confirm-button";

type Props = { githubId: number; number: number; fullName: string; accounts: ActingAccount[]; open: boolean };

export function IssueActions({ githubId, number, fullName, accounts, open }: Props) {
  const composer = useComposer(accounts);
  const { account, text, clear } = composer;
  if (!account) return null;
  const who = { githubId, accountId: account.id };
  const where = `${fullName}#${number}, como ${account.login}`;

  return (
    <Composer accounts={accounts} {...composer}>
      <ConfirmButton
        label={open ? "Fechar issue" : "Reabrir issue"}
        icon={open ? <CircleCheck /> : <CircleDot />}
        title={open ? "Fechar a issue?" : "Reabrir a issue?"}
        description={`${where}.`}
        action={() => issueStateAction(who, number, open ? "closed" : "open")}
      />
      <ConfirmButton
        label="Comentar"
        icon={<MessageSquare />}
        variant="default"
        disabled={!text.trim()}
        title="Publicar comentário?"
        description={`Vai aparecer em ${where}.`}
        action={() => commentAction(who, number, text)}
        onDone={clear}
      />
    </Composer>
  );
}
