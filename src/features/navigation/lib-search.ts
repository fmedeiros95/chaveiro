export type PaletteRepository = { id: number; fullName: string; favorite: boolean };

/** Todos os termos precisam aparecer; quem casa no nome do repositório vem antes. */
export function searchRepositories(repositories: PaletteRepository[], query: string, limit = 12) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const score = (r: PaletteRepository) => {
    const name = r.fullName.split("/")[1].toLowerCase();
    return (r.favorite ? 2 : 0) + (terms.length > 0 && name.startsWith(terms[0]) ? 1 : 0);
  };
  return repositories
    .filter((r) => terms.every((t) => r.fullName.toLowerCase().includes(t)))
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}
