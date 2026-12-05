/** Segmentos "." e ".." fariam a URL sair do repositório, então são recusados. */
export function toSegments(path: string): string[] {
  const segments = path.split("/").filter(Boolean);
  if (segments.some((s) => s === "." || s === "..")) throw new Error("Caminho inválido.");
  return segments;
}

export const encodePath = (path: string) => toSegments(path).map(encodeURIComponent).join("/");

export function repoHref(id: number, options: { path?: string; ref?: string; tab?: string } = {}): string {
  const query = new URLSearchParams();
  if (options.tab) query.set("aba", options.tab);
  if (options.ref) query.set("ref", options.ref);
  if (options.path) query.set("path", options.path);
  const text = query.toString();
  return `/repo/${id}${text ? `?${text}` : ""}`;
}

const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  ico: "image/x-icon",
};

export const extension = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
export const imageType = (name: string): string | undefined => IMAGE_TYPES[extension(name)];
