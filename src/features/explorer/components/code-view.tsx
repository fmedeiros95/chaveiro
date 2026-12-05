import { bundledLanguages, codeToHtml } from "shiki";
import { extension } from "../lib/paths";

const MAX_HIGHLIGHT = 200_000;

export async function CodeView({ text, filename }: { text: string; filename: string }) {
  const guess = filename.toLowerCase() === "dockerfile" ? "docker" : extension(filename);
  const lang = guess in bundledLanguages && text.length <= MAX_HIGHLIGHT ? guess : "text";
  const html = await codeToHtml(text.replace(/\n$/, ""), {
    lang,
    themes: { light: "github-light", dark: "github-dark" },
    defaultColor: false,
  });
  // O shiki escapa o conteúdo do arquivo antes de gerar o HTML.
  return <div className="code-view" dangerouslySetInnerHTML={{ __html: html }} />;
}
