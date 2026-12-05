import "server-only";
import { listAccounts } from "@/features/accounts/server/account-store";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";

export type ActingAccount = { id: number; login: string; canWrite: boolean };

/** Contas que alcançam o repositório, as com mais permissão primeiro. */
export function actingAccounts(githubId: number): ActingAccount[] {
  const accounts = listAccounts();
  const rank = { admin: 0, write: 1, read: 2 };
  return findRepositoryRecords(githubId)
    .sort((a, b) => rank[a.permission] - rank[b.permission])
    .flatMap((record) => {
      const account = accounts.find((a) => a.id === record.accountId);
      return account ? [{ id: account.id, login: account.login, canWrite: record.permission !== "read" }] : [];
    });
}
