import "server-only";
import { scopeWarning } from "@/features/accounts/scopes";
import { readToken } from "@/features/accounts/server/account-store";
import { replaceSnapshot } from "@/features/repositories/server/repository-store";
import { fetchOrganizations, fetchRepositories, fetchViewer } from "@/server/github/client";

export async function syncAccount(accountId: number): Promise<void> {
  const token = readToken(accountId);
  const { scopes } = await fetchViewer(token);
  const repositories = await fetchRepositories(token);

  // Sem read:org o GitHub nega as organizações; os repositórios ainda valem.
  const canReadOrgs = scopes === null || scopes.some((s) => ["read:org", "write:org", "admin:org"].includes(s));
  const organizations = canReadOrgs ? await fetchOrganizations(token) : { items: [], ssoRestricted: false };

  const sso = organizations.ssoRestricted || repositories.ssoRestricted;
  replaceSnapshot(accountId, {
    organizations: organizations.items,
    repositories: repositories.items,
    warning:
      scopeWarning(scopes) ??
      (sso ? "Há organizações com SSO: autorize o token nelas para ver tudo." : null),
  });
}
