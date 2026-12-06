import type { ThemeRegistration } from "shiki";
import monokaiVibrant from "../themes/monokai-vibrant.json";

/**
 * Temas do código no editor e na aba Arquivos. O padrão é o Monokai Vibrant.
 * Os demais são temas prontos do shiki, baixados só quando o dono escolhe um.
 */
export const CODE_THEMES = {
  "monokai-vibrant": "Monokai Vibrant",
  "one-dark-pro": "One Dark Pro",
  dracula: "Dracula",
  "catppuccin-mocha": "Catppuccin Mocha",
  "tokyo-night": "Tokyo Night",
  nord: "Nord",
  "gruvbox-dark-medium": "Gruvbox Dark",
  sistema: "Seguir o sistema",
} as const;
export type CodeTheme = keyof typeof CODE_THEMES;

export const toCodeTheme = (value?: string | null): CodeTheme => (value && value in CODE_THEMES ? (value as CodeTheme) : "monokai-vibrant");

/** Nome do tema do shiki; "sistema" usa o claro ou o escuro do GitHub. */
export const shikiThemeName = (theme: CodeTheme, dark: boolean) => {
  if (theme !== "sistema") return theme;
  return dark ? "github-dark" : "github-light";
};

// Monokai Vibrant, de Dylan Marsh (licença MIT, ao lado do JSON). Convertido de JSONC para JSON.
export const MONOKAI_VIBRANT: ThemeRegistration = { ...monokaiVibrant, name: "monokai-vibrant", type: "dark" };
