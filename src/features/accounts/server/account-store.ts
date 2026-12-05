import "server-only";
import { installCredentialHelper } from "@/features/clone/server/credential-helper";
import { decrypt, encrypt } from "@/server/crypto";
import { db } from "@/server/db";
import type { Account } from "../types";

export function listAccounts(): Account[] {
  const rows = db()
    .prepare(
      `SELECT id, login, avatar_url AS avatarUrl, warning, synced_at AS syncedAt, ssh_host AS sshHost,
              token_expires_at AS tokenExpiresAt
       FROM accounts ORDER BY id`,
    )
    .all();
  const helper = installCredentialHelper();
  // node:sqlite devolve objetos sem protótipo, que não podem ir para Client Components.
  return rows.map((row) => {
    const account = { ...row } as Omit<Account, "credentialHelper">;
    // Pelo login, não pelo id: o SQLite pode reaproveitar o id de uma conta removida.
    return { ...account, credentialHelper: `${helper} ${account.login}` };
  });
}

export function saveAccount(input: { login: string; avatarUrl: string; token: string; warning: string | null }): number {
  const row = db()
    .prepare(
      `INSERT INTO accounts (login, avatar_url, token, warning) VALUES (?, ?, ?, ?)
       ON CONFLICT (login) DO UPDATE SET
         avatar_url = excluded.avatar_url, token = excluded.token, warning = excluded.warning
       RETURNING id`,
    )
    .get(input.login, input.avatarUrl, encrypt(input.token), input.warning) as { id: number };
  return row.id;
}

export function readToken(accountId: number): string {
  const row = db().prepare("SELECT token FROM accounts WHERE id = ?").get(accountId) as
    | { token: string }
    | undefined;
  if (!row) throw new Error("Conta não encontrada.");
  return decrypt(row.token);
}

export function setSshHost(accountId: number, sshHost: string): void {
  db().prepare("UPDATE accounts SET ssh_host = ? WHERE id = ?").run(sshHost, accountId);
}

export function setTokenExpiry(accountId: number, expiresAt: string | null): void {
  db().prepare("UPDATE accounts SET token_expires_at = ? WHERE id = ?").run(expiresAt, accountId);
}

export function deleteAccount(accountId: number): void {
  db().prepare("DELETE FROM accounts WHERE id = ?").run(accountId);
}
