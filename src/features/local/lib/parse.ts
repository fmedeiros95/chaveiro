export type Status = { branch: string; ahead: number; behind: number; changes: number; hasUpstream: boolean };

/** Lê a saída de `git status --porcelain=v2 --branch`. */
export function parseStatus(output: string): Status {
  const status: Status = { branch: "?", ahead: 0, behind: 0, changes: 0, hasUpstream: false };
  for (const line of output.split("\n")) {
    if (line.startsWith("# branch.head ")) status.branch = line.slice(14);
    else if (line.startsWith("# branch.upstream ")) status.hasUpstream = true;
    else if (line.startsWith("# branch.ab ")) {
      const [ahead, behind] = line.slice(12).split(" ");
      status.ahead = Math.abs(Number(ahead));
      status.behind = Math.abs(Number(behind));
    } else if (line && !line.startsWith("#")) status.changes += 1;
  }
  return status;
}

/** Extrai dono/nome de um remote do GitHub, inclusive com apelido de SSH. */
export function parseRemote(url: string): { owner: string; name: string; https: boolean } | null {
  const match =
    url.match(/^(https):\/\/(?:[^@/]+@)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/) ??
    url.match(/^(ssh:\/\/)?git@[\w.-]*github[\w.-]*[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  return match ? { owner: match[2], name: match[3], https: match[1] === "https" } : null;
}
