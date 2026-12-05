import "server-only";
import { scopeWarning } from "@/features/accounts/scopes";
import { readToken, setTokenExpiry } from "@/features/accounts/server/account-store";
import { fetchCiStates } from "@/features/ci/server/ci-status";
import { replaceSnapshot } from "@/features/repositories/server/repository-store";
import { fetchOrganizations, fetchRepositories, fetchViewer } from "@/server/github/client";

export async function syncAccount(accountId: number): Promise<void> {
  const token = readToken(accountId);
  const { scopes, expiresAt } = await fetchViewer(token);
  setTokenExpiry(accountId, expiresAt);
  const repositories = await fetchRepositories(token);

  // Sem read:org o GitHub nega as organizações; os repositórios ainda valem.
  const canReadOrgs = scopes === null || scopes.some((s) => ["read:org", "write:org", "admin:org"].includes(s));
  const organizations = canReadOrgs ? await fetchOrganizations(token) : { items: [], ssoRestricted: false };

  const sso = organizations.ssoRestricted || repositories.ssoRestricted;
  // O CI é um extra: se a consulta falhar, a sincronização continua.
  const ciStates = await fetchCiStates(token, repositories.items).catch((error) => {
    console.error("CI indisponível:", error);
    return new Map<number, never>();
  });

  replaceSnapshot(accountId, {
    ciStates,
    organizations: organizations.items,
    repositories: repositories.items,
    warning:
      scopeWarning(scopes) ??
      (sso ? "Há organizações com SSO: autorize o token nelas para ver tudo." : null),
  });
}
