export type ActivityCommit = { sha: string; message: string; author: string; mine: boolean; date: string; repository: string; githubId: number };

/** Texto para colar numa daily: o que mudou, por repositório, sem merges. */
export function summarize(commits: ActivityCommit[]): string {
  const byRepo = Map.groupBy(
    commits.filter((c) => !/^Merge (pull request|branch|remote)/.test(c.message)),
    (c) => c.repository,
  );
  return [...byRepo]
    .map(([repository, items]) => `${repository}\n${items.map((c) => `- ${c.message}`).join("\n")}`)
    .join("\n\n");
}
