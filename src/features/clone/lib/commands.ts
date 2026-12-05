export const SSH_HOST_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/;

export type Protocol = "token" | "ssh" | "gh";
export const PROTOCOLS: { value: Protocol; label: string }[] = [
  { value: "token", label: "Com o token" },
  { value: "ssh", label: "SSH" },
  { value: "gh", label: "GitHub CLI" },
];

/** Como autenticar: o host SSH e o credential helper da conta escolhida. */
export type Auth = { sshHost: string; credentialHelper: string };
export type CloneTarget = Auth & { owner: string; name: string };

export const shellQuote = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`;

export function cloneCommand({ owner, name, sshHost, credentialHelper }: CloneTarget, protocol: Protocol, folder?: string): string {
  const suffix = folder ? ` ${folder}` : "";
  if (protocol === "gh") return `gh repo clone ${owner}/${name}${suffix}`;
  if (protocol === "ssh") return `git clone git@${sshHost}:${owner}/${name}.git${suffix}`;
  // O helper vazio zera os globais, para o token não ser copiado para o chaveiro do sistema.
  // Com "clone -c" os dois ficam no repositório, então pull e push também funcionam.
  return `git clone -c credential.helper= -c ${shellQuote(`credential.helper=${credentialHelper}`)} https://github.com/${owner}/${name}.git${suffix}`;
}

/** Um comando por linha, organizado em dono/repositório. Pula o que já foi clonado. */
export function cloneScript(targets: CloneTarget[], protocol: Protocol): string {
  return targets
    .map((t) => `[ -d ${t.owner}/${t.name} ] || ${cloneCommand(t, protocol, `${t.owner}/${t.name}`)}`)
    .join("\n");
}
