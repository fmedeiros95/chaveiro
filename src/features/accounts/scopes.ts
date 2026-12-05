export const TOKEN_URL =
  "https://github.com/settings/tokens/new?scopes=repo,read:org&description=Chaveiro";

export function scopeWarning(scopes: string[] | null): string | null {
  if (scopes === null) {
    return "Token fine-grained: ele só enxerga um dono. Para ver tudo, use um token classic.";
  }
  const missing = [
    !scopes.includes("repo") && "repo",
    !scopes.some((s) => ["read:org", "write:org", "admin:org"].includes(s)) && "read:org",
  ].filter(Boolean);
  return missing.length ? `Faltam escopos no token: ${missing.join(", ")}. A lista pode vir incompleta.` : null;
}
