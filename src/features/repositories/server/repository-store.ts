import "server-only";
import type { GitHubOrg, GitHubRepo } from "@/server/github/client";
import { db, transaction } from "@/server/db";
import type { CiState, Organization, RepositoryRecord } from "../types";

export function listRepositoryRecords(): RepositoryRecord[] {
  return db()
    .prepare(
      `SELECT account_id AS accountId, github_id AS githubId, owner, owner_type AS ownerType, name,
              description, private, fork, archived, language, html_url AS htmlUrl,
              pushed_at AS pushedAt, permission, ci_state AS ciState
       FROM repositories`,
    )
    .all()
    .map((row) => ({
      ...(row as unknown as RepositoryRecord),
      private: Boolean(row.private),
      fork: Boolean(row.fork),
      archived: Boolean(row.archived),
    }));
}

export function listOrganizations(): Organization[] {
  return db()
    .prepare("SELECT account_id AS accountId, login, avatar_url AS avatarUrl FROM organizations")
    .all()
    .map((row) => ({ ...row }) as Organization);
}

/** Registros de um repositório, um por conta que o alcança. */
export function findRepositoryRecords(githubId: number): RepositoryRecord[] {
  return listRepositoryRecords().filter((record) => record.githubId === githubId);
}

/** Pela URL (/dono/nome). O GitHub ignora maiúsculas nos nomes, então aqui também. */
export function findRepositoryRecordsByName(owner: string, name: string): RepositoryRecord[] {
  const wanted = `${owner}/${name}`.toLowerCase();
  return listRepositoryRecords().filter((record) => `${record.owner}/${record.name}`.toLowerCase() === wanted);
}

/** Troca a foto da conta de uma vez só: ou entra tudo, ou fica como estava. */
export function replaceSnapshot(
  accountId: number,
  snapshot: {
    organizations: GitHubOrg[];
    repositories: GitHubRepo[];
    warning: string | null;
    ciStates?: Map<number, CiState>;
  },
): void {
  const database = db();
  transaction(database, () => {
    database.prepare("DELETE FROM organizations WHERE account_id = ?").run(accountId);
    database.prepare("DELETE FROM repositories WHERE account_id = ?").run(accountId);

    const insertOrg = database.prepare("INSERT OR REPLACE INTO organizations VALUES (?, ?, ?)");
    for (const org of snapshot.organizations) insertOrg.run(accountId, org.login, org.avatar_url);

    const insertRepo = database.prepare(
      "INSERT OR REPLACE INTO repositories VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    );
    for (const repo of snapshot.repositories) {
      insertRepo.run(
        accountId,
        repo.id,
        repo.owner.login,
        repo.owner.type,
        repo.name,
        repo.description,
        Number(repo.private),
        Number(repo.fork),
        Number(repo.archived),
        repo.language,
        repo.html_url,
        repo.pushed_at,
        repo.permissions?.admin ? "admin" : repo.permissions?.push ? "write" : "read",
        snapshot.ciStates?.get(repo.id) ?? null,
      );
    }

    database
      .prepare("UPDATE accounts SET synced_at = ?, warning = ? WHERE id = ?")
      .run(new Date().toISOString(), snapshot.warning, accountId);
  });
}
