import "server-only";

const API = "https://api.github.com";

export type GitHubUser = { login: string; avatar_url: string };
export type GitHubOrg = { login: string; avatar_url: string };
export type GitHubRepo = {
  id: number;
  name: string;
  owner: { login: string; type: string };
  description: string | null;
  private: boolean;
  fork: boolean;
  archived: boolean;
  language: string | null;
  html_url: string;
  pushed_at: string | null;
  permissions?: { admin?: boolean; push?: boolean };
};

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

function explain(response: Response): string {
  if (response.status === 401) return "O GitHub recusou o token. Ele pode ter expirado ou sido revogado.";
  if (response.headers.get("x-ratelimit-remaining") === "0") {
    return "Limite de requisições do GitHub atingido. Tente de novo daqui a pouco.";
  }
  if (response.status === 403) return "O token não tem permissão para isso. Confira os escopos repo e read:org.";
  return `O GitHub respondeu com erro ${response.status}.`;
}

async function request(
  token: string,
  url: string,
  accept = "application/vnd.github+json",
  body?: string,
  method = body ? "POST" : "GET",
): Promise<Response> {
  // O token só pode ir para a API do GitHub, inclusive nos links de paginação.
  if (!url.startsWith(`${API}/`)) throw new GitHubError("Endereço inesperado na resposta do GitHub.");
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      method,
      body,
      signal: AbortSignal.timeout(30_000),
      headers: {
        Accept: accept,
        Authorization: `Bearer ${token}`,
        "User-Agent": "chaveiro",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
  } catch {
    throw new GitHubError("Não consegui falar com o GitHub. Confira sua conexão.");
  }
  if (!response.ok) {
    // Numa ação, o motivo do GitHub ("já mesclado", "não pode aprovar o próprio PR") é o que importa.
    const reason =
      method === "GET"
        ? null
        : await response
            .json()
            .then((data: { message?: string; errors?: (string | { message?: string })[] }) => {
              const details = data.errors?.map((e) => (typeof e === "string" ? e : e.message)).filter(Boolean);
              return [data.message, ...(details ?? [])].filter(Boolean).join(". ");
            })
            .catch(() => null);
    throw new GitHubError(reason ? `O GitHub recusou: ${reason}` : explain(response), response.status);
  }
  return response;
}

export function nextPage(link: string | null): string | null {
  return link?.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null;
}

export async function paginate<T>(token: string, path: string) {
  const items: T[] = [];
  let ssoRestricted = false;
  let url: string | null = `${API}${path}`;
  while (url) {
    const response: Response = await request(token, url);
    items.push(...((await response.json()) as T[]));
    ssoRestricted ||= response.headers.has("x-github-sso");
    url = nextPage(response.headers.get("link"));
  }
  return { items, ssoRestricted };
}

/** O GitHub manda no formato "2027-01-31 23:00:00 UTC"; sem cabeçalho, o token não expira. */
export function parseExpiration(header: string | null): string | null {
  const time = header ? Date.parse(header.replace(" UTC", "Z").replace(" ", "T")) : NaN;
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

export async function fetchViewer(token: string) {
  const response = await request(token, `${API}/user`);
  const user = (await response.json()) as GitHubUser;
  // Só tokens classic informam os escopos neste cabeçalho.
  const header = response.headers.get("x-oauth-scopes");
  const scopes = header === null ? null : header.split(",").map((s) => s.trim()).filter(Boolean);
  const expiresAt = parseExpiration(response.headers.get("github-authentication-token-expiration"));
  return { user, scopes, expiresAt };
}

export const fetchOrganizations = (token: string) => paginate<GitHubOrg>(token, "/user/orgs?per_page=100");

export const fetchRepositories = (token: string) =>
  paginate<GitHubRepo>(
    token,
    "/user/repos?per_page=100&affiliation=owner,collaborator,organization_member",
  );

export async function graphql<T>(token: string, query: string): Promise<T> {
  const response = await request(token, `${API}/graphql`, undefined, JSON.stringify({ query }));
  const { data, errors } = (await response.json()) as { data?: T; errors?: { message: string }[] };
  // Erro parcial (um repositório inacessível) ainda traz os demais em "data".
  if (!data) throw new GitHubError(errors?.[0]?.message ?? "O GitHub não respondeu a consulta.");
  return data;
}

export async function getJson<T>(token: string, path: string): Promise<T> {
  return (await (await request(token, `${API}${path}`)).json()) as T;
}

type Method = "POST" | "PUT" | "PATCH";

/** Única porta de escrita no GitHub (com `send`, quando a resposta não importa). */
export async function sendJson<T>(token: string, method: Method, path: string, body?: object): Promise<T> {
  return (await (await request(token, `${API}${path}`, undefined, body ? JSON.stringify(body) : undefined, method)).json()) as T;
}

export async function send(token: string, method: Method, path: string, body?: object): Promise<void> {
  await request(token, `${API}${path}`, undefined, body ? JSON.stringify(body) : undefined, method);
}

/** Texto puro (logs). O redirecionamento para fora da API não leva o token. */
export async function getText(token: string, path: string, accept?: string): Promise<string> {
  return (await request(token, `${API}${path}`, accept)).text();
}

export async function getJsonAs<T>(token: string, path: string, accept: string): Promise<T> {
  return (await (await request(token, `${API}${path}`, accept)).json()) as T;
}
