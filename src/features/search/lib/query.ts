/** Sem um dono, o GitHub buscaria no mundo inteiro; por isso ele é obrigatório. */
export function buildCodeQuery(terms: string, owner: string, isOrg: boolean): string {
  // Qualificadores digitados que trocariam o escopo são descartados.
  const text = terms.replace(/\b(user|org|repo):\S+/gi, "").trim();
  return `${text} ${isOrg ? "org" : "user"}:${owner}`;
}
