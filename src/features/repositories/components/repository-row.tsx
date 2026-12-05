import { Lock } from "lucide-react";
import { accountColor } from "@/features/accounts/account-color";
import type { Account } from "@/features/accounts/types";
import type { Permission, Repository } from "../types";

const PERMISSION: Record<Permission, string> = { admin: "administra", write: "escreve", read: "só lê" };
const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "America/Sao_Paulo" });

export function RepositoryRow({ repository, accounts }: { repository: Repository; accounts: Map<number, Account> }) {
  return (
    <li className="grid gap-x-4 gap-y-1 px-4 py-3 [content-visibility:auto] [contain-intrinsic-size:auto_72px] sm:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <a
            href={repository.htmlUrl}
            target="_blank"
            rel="noreferrer"
            className="truncate font-semibold underline-offset-4 hover:underline"
          >
            {repository.name}
          </a>
          {repository.private && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Lock className="size-3" /> privado
            </span>
          )}
          {repository.fork && <span className="text-xs text-muted-foreground">fork</span>}
          {repository.archived && <span className="text-xs text-muted-foreground">arquivado</span>}
        </p>
        {repository.description && <p className="truncate text-sm text-muted-foreground">{repository.description}</p>}
        <p className="flex gap-4 text-xs text-muted-foreground">
          {repository.language && <span>{repository.language}</span>}
          {repository.pushedAt && <span>Último push em {dateFormat.format(new Date(repository.pushedAt))}</span>}
        </p>
      </div>
      <ul className="flex flex-wrap items-center gap-1.5 sm:justify-end" aria-label="Contas com acesso">
        {repository.access.map(({ accountId, permission }) => {
          const account = accounts.get(accountId);
          if (!account) return null;
          return (
            <li
              key={accountId}
              className="key-tag flex items-center gap-1.5 py-0.5 pr-2 pl-4 text-xs"
              style={{ background: `color-mix(in oklab, ${accountColor(accountId)} 28%, var(--card))` }}
              title={`${account.login} ${PERMISSION[permission]}`}
            >
              <span className="size-1.5 rounded-full" style={{ background: accountColor(accountId) }} />
              {account.login}
              <span className="sr-only">: {PERMISSION[permission]}</span>
            </li>
          );
        })}
      </ul>
    </li>
  );
}
