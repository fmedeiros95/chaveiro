import { ExternalLink, Lock } from "lucide-react";
import { RepoHover } from "@/components/hover/repo-hover";
import { TimeAgo } from "@/components/hover/time-ago";
import { Tip } from "@/components/ui/tip";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { accountColor } from "@/features/accounts/account-color";
import type { Account } from "@/features/accounts/types";
import { CiBadge } from "@/features/ci/components/ci-badge";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { CloneDialog } from "@/features/clone/components/clone-dialog";
import { repoHref } from "@/features/explorer/lib/paths";
import type { Repository } from "../types";
import { languageColor } from "../lib/language-color";

type Props = { repository: Repository; accounts: Map<number, Account>; favorite: boolean; now: number };

export function RepositoryRow({ repository, accounts, favorite, now }: Props) {
  const reachable = repository.access.map((a) => accounts.get(a.accountId)).filter((a): a is Account => Boolean(a));
  return (
    <li className="flex items-center gap-3 px-4 py-2 [content-visibility:auto] [contain-intrinsic-size:auto_53px] hover:bg-muted/60">
      <FavoriteButton githubId={repository.githubId} favorite={favorite} name={repository.name} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm">
          <RepoHover id={repository.githubId}>
            <Link href={repoHref(repository)} prefetch={false} className="truncate hover:text-primary hover:underline">
              <span className="hidden text-muted-foreground sm:inline">{repository.owner}/</span>
              <span className="font-medium">{repository.name}</span>
            </Link>
          </RepoHover>
          <CiBadge state={repository.ciState} />
          {repository.private && (
            <Tip label="Repositório privado">
              <span className="shrink-0">
                <Lock className="size-3 text-muted-foreground" aria-label="privado" />
              </span>
            </Tip>
          )}
          {repository.fork && <span className="rounded border px-1 text-[0.6875rem] text-muted-foreground">fork</span>}
          {repository.archived && <span className="rounded border px-1 text-[0.6875rem] text-muted-foreground">arquivado</span>}
        </p>
        <p className="truncate text-xs text-muted-foreground">{repository.description ?? "Sem descrição"}</p>
      </div>
      <span className="hidden w-28 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
        {repository.language && (
          <>
            <span className="size-2 shrink-0 rounded-full" style={{ background: languageColor(repository.language) }} />
            <span className="truncate">{repository.language}</span>
          </>
        )}
      </span>
      <span className="hidden w-24 text-right text-xs text-muted-foreground tabular-nums md:block">
        {repository.pushedAt ? <TimeAgo iso={repository.pushedAt} now={now} /> : "sem push"}
      </span>
      {accounts.size > 1 && (
        <Tip label={`Acesso por: ${reachable.map((a) => a.login).join(" e ")}`}>
        <span className="flex w-12 justify-end gap-1">
          {reachable.map((a) => (
            <span key={a.id} className="size-2 rounded-full" style={{ background: accountColor(a.id) }}>
              <span className="sr-only">{a.login}</span>
            </span>
          ))}
        </span>
        </Tip>
      )}
      <span className="flex shrink-0">
        <CloneDialog githubId={repository.githubId} owner={repository.owner} name={repository.name} accounts={reachable} compact />
        <Tip label="Abrir no GitHub">
        <a
          href={repository.htmlUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
          aria-label={`Abrir ${repository.name} no GitHub`}
        >
          <ExternalLink />
        </a>
        </Tip>
      </span>
    </li>
  );
}
