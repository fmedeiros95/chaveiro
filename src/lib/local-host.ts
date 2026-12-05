const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Aceita só o próprio computador; barra DNS rebinding e acesso pela rede. */
export function isLocalHost(host: string | null): boolean {
  if (!host) return false;
  return LOCAL_HOSTS.has(host.replace(/:\d+$/, "").toLowerCase());
}
