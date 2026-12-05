import type { ThemeRegistration } from "shiki";
import monokaiVibrant from "../themes/monokai-vibrant.json";

/** Tema do código no editor e na aba Arquivos. O padrão é o do VS Code do dono. */
export const CODE_THEMES = { "monokai-vibrant": "Monokai Vibrant", sistema: "Seguir o sistema" } as const;
export type CodeTheme = keyof typeof CODE_THEMES;

export const toCodeTheme = (value?: string | null): CodeTheme => (value === "sistema" ? "sistema" : "monokai-vibrant");

/** Nome do tema do shiki; "sistema" usa o claro ou o escuro do GitHub. */
export const shikiThemeName = (theme: CodeTheme, dark: boolean) =>
  theme === "monokai-vibrant" ? "monokai-vibrant" : dark ? "github-dark" : "github-light";

// Monokai Vibrant, de Dylan Marsh (licença MIT, ao lado do JSON). Convertido de JSONC para JSON.
export const MONOKAI_VIBRANT: ThemeRegistration = { ...monokaiVibrant, name: "monokai-vibrant", type: "dark" };
