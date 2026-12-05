import type { Filters, Sort, Visibility } from "./catalog";

export type ViewState = Filters & { sort: Sort };

export const EMPTY_VIEW: ViewState = { scope: "all", query: "", accountId: null, owner: null, visibility: "all", sort: "recent" };

export function readView(params: URLSearchParams): ViewState {
  const visibility = params.get("vis");
  const scope = params.get("ver");
  return {
    scope: scope === "favoritos" ? "favorites" : scope === "quebrados" ? "failing" : "all",
    query: params.get("q") ?? "",
    accountId: Number(params.get("conta")) || null,
    owner: params.get("dono"),
    visibility: (visibility === "public" || visibility === "private" ? visibility : "all") satisfies Visibility,
    sort: params.get("ordem") === "name" ? "name" : "recent",
  };
}

export function writeView(view: ViewState): string {
  const params = new URLSearchParams();
  if (view.scope !== "all") params.set("ver", view.scope === "favorites" ? "favoritos" : "quebrados");
  if (view.query) params.set("q", view.query);
  if (view.accountId) params.set("conta", String(view.accountId));
  if (view.owner) params.set("dono", view.owner);
  if (view.visibility !== "all") params.set("vis", view.visibility);
  if (view.sort !== "recent") params.set("ordem", view.sort);
  const text = params.toString();
  return text ? `/repos?${text}` : "/repos";
}

/** Última busca feita, para o link de voltar da página do repositório. */
export const LIST_URL_KEY = "chaveiro:lista";
