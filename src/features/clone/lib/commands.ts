export const SSH_HOST_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/;

type Target = { owner: string; name: string };
export type Protocol = "ssh" | "https" | "gh";
export const PROTOCOLS: { value: Protocol; label: string }[] = [
  { value: "ssh", label: "SSH" },
  { value: "https", label: "HTTPS" },
  { value: "gh", label: "GitHub CLI" },
];

export function cloneCommand({ owner, name }: Target, protocol: Protocol, sshHost: string, folder?: string): string {
  const suffix = folder ? ` ${folder}` : "";
  if (protocol === "gh") return `gh repo clone ${owner}/${name}${suffix}`;
  if (protocol === "https") return `git clone https://github.com/${owner}/${name}.git${suffix}`;
  return `git clone git@${sshHost}:${owner}/${name}.git${suffix}`;
}

/** Um comando por linha, organizado em dono/repositório. Pula o que já foi clonado. */
export function cloneScript(
  targets: (Target & { sshHost: string })[],
  protocol: Protocol,
): string {
  return targets
    .map((t) => `[ -d ${t.owner}/${t.name} ] || ${cloneCommand(t, protocol, t.sshHost, `${t.owner}/${t.name}`)}`)
    .join("\n");
}
