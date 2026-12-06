import type { Filters, Sort, Visibility } from "./catalog";

export type ViewState = Filters & { sort: Sort };

export const EMPTY_VIEW: ViewState = { scope: "all", query: "", accountId: null, owner: null, visibility: "all", sort: "recent" };

export function readView(params: URLSearchParams): ViewState {
  const visibility = params.get("visibility");
  const scope = params.get("scope");
  return {
    scope: scope === "favorites" ? "favorites" : scope === "failing" ? "failing" : "all",
    query: params.get("q") ?? "",
    accountId: Number(params.get("account")) || null,
    owner: params.get("owner"),
    visibility: (visibility === "public" || visibility === "private" ? visibility : "all") satisfies Visibility,
    sort: params.get("sort") === "name" ? "name" : "recent",
  };
}

export function writeView(view: ViewState): string {
  const params = new URLSearchParams();
  if (view.scope !== "all") params.set("scope", view.scope === "favorites" ? "favorites" : "failing");
  if (view.query) params.set("q", view.query);
  if (view.accountId) params.set("account", String(view.accountId));
  if (view.owner) params.set("owner", view.owner);
  if (view.visibility !== "all") params.set("visibility", view.visibility);
  if (view.sort !== "recent") params.set("sort", view.sort);
  const text = params.toString();
  return text ? `/repos?${text}` : "/repos";
}

/** Última busca feita, para o link de voltar da página do repositório. */
export const LIST_URL_KEY = "chaveiro:lista";
