import { bundledLanguages, codeToHtml } from "shiki";
import { MONOKAI_VIBRANT } from "@/features/editor/lib/code-theme";
import { codeTheme } from "@/features/settings/server/settings-store";
import { extension } from "../lib/paths";

const MAX_HIGHLIGHT = 200_000;

export async function CodeView({ text, filename }: { text: string; filename: string }) {
  const guess = filename.toLowerCase() === "dockerfile" ? "docker" : extension(filename);
  const lang = guess in bundledLanguages && text.length <= MAX_HIGHLIGHT ? guess : "text";
  const code = text.replace(/\n$/, "");
  // O mesmo tema do editor; "sistema" troca entre claro e escuro só com CSS.
  const theme = codeTheme();
  const system = theme === "sistema";
  const html = system
    ? await codeToHtml(code, { lang, themes: { light: "github-light", dark: "github-dark" }, defaultColor: false })
    : await codeToHtml(code, { lang, theme: theme === "monokai-vibrant" ? MONOKAI_VIBRANT : theme });
  // O shiki escapa o conteúdo do arquivo antes de gerar o HTML.
  return <div className={system ? "code-view dual" : "code-view"} dangerouslySetInnerHTML={{ __html: html }} />;
}
