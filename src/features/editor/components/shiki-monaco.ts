import * as monaco from "monaco-editor";
import { bundledLanguages, createHighlighter, type BundledLanguage, type BundledTheme, type ThemeRegistrationResolved } from "shiki";
import { EncodedTokenMetadata, INITIAL, type StateStack } from "shiki/textmate";
import { MONOKAI_VIBRANT } from "../lib/code-theme";

/*
 * Realce do VS Code dentro do Monaco: as gramáticas TextMate do shiki pintam o
 * código, então um tema do VS Code fica igual ao original (o Monaco sozinho só
 * separa palavra-chave, texto e comentário). O Monaco continua com o resto:
 * autocompletar, busca, diff.
 */

export const highlighterReady = createHighlighter({ themes: [MONOKAI_VIBRANT, "github-light", "github-dark"], langs: [] });
type Highlighter = Awaited<typeof highlighterReady>;

class State implements monaco.languages.IState {
  constructor(readonly stack: StateStack) {}
  clone() {
    return new State(this.stack);
  }
  equals(other: monaco.languages.IState) {
    return other instanceof State && other.stack === this.stack;
  }
}

// O Monaco trata .tsx como "typescript": a gramática TSX cobre os dois e o serviço de TS continua valendo.
const GRAMMAR_FOR: Record<string, string> = { typescript: "tsx", javascript: "jsx" };
const grammarFor = (languageId: string) => {
  const name = GRAMMAR_FOR[languageId] ?? languageId;
  return name in bundledLanguages ? (name as BundledLanguage) : null;
};

const STYLE = ["", ".i", ".b", ".ib"];
const hex = (color: string) => color.replace("#", "").slice(0, 6);

function provider(highlighter: Highlighter, grammar: BundledLanguage): monaco.languages.TokensProvider {
  const tokenizer = highlighter.getLanguage(grammar);
  return {
    getInitialState: () => new State(INITIAL),
    tokenize(line, state) {
      const stack = (state as State).stack;
      if (line.length > 20_000) return { endState: state, tokens: [{ startIndex: 0, scopes: "" }] };
      const result = tokenizer.tokenizeLine2(line, stack, 500);
      const tokens: monaco.languages.IToken[] = [];
      for (let i = 0; i < result.tokens.length; i += 2) {
        const meta = result.tokens[i + 1];
        // O token vira "c<cor>.<estilo>", e o tema do Monaco tem uma regra para cada um.
        const style = EncodedTokenMetadata.getFontStyle(meta) & 3;
        tokens.push({ startIndex: result.tokens[i], scopes: `c${EncodedTokenMetadata.getForeground(meta)}${STYLE[style]}` });
      }
      return { endState: new State(result.ruleStack), tokens };
    },
  };
}

function toMonacoTheme(theme: ThemeRegistrationResolved, colorMap: string[]): monaco.editor.IStandaloneThemeData {
  const rules: monaco.editor.ITokenThemeRule[] = [{ token: "", foreground: hex(theme.fg), background: hex(theme.bg) }];
  colorMap.forEach((color, index) => {
    if (!color) return;
    ["", "italic", "bold", "italic bold"].forEach((fontStyle, style) => {
      rules.push({ token: `c${index}${STYLE[style]}`, foreground: hex(color), fontStyle });
    });
  });
  const colors = Object.fromEntries(Object.entries(theme.colors ?? {}).filter(([, value]) => typeof value === "string" && value.startsWith("#")));
  // Sem herdar: até a gramática chegar, o texto fica na cor normal em vez de cores de outro tema.
  return { base: theme.type === "light" ? "vs" : "vs-dark", inherit: false, rules, colors: { "editor.background": theme.bg, "editor.foreground": theme.fg, ...colors } };
}

// Só entram aqui as linguagens com a gramática já baixada; as que estão a caminho ficam em `loading`.
const registered = new Map<string, BundledLanguage>();
const loading = new Set<string>();

let wanted = "";

/** Troca o tema e repinta tudo: o número de cada cor muda de um tema para outro. */
export async function applyTheme(highlighter: Highlighter, name: string) {
  wanted = name;
  // Tema do shiki baixado só na primeira escolha; se o dono já trocou de novo, esta troca não vale.
  if (!highlighter.getLoadedThemes().includes(name)) await highlighter.loadTheme(name as BundledTheme);
  if (wanted !== name) return;
  const { theme, colorMap } = highlighter.setTheme(name);
  monaco.editor.defineTheme(name, toMonacoTheme(theme, colorMap));
  monaco.editor.setTheme(name);
  for (const [languageId, grammar] of registered) monaco.languages.setTokensProvider(languageId, provider(highlighter, grammar));
}

/** Baixa a gramática da linguagem na primeira vez que um arquivo dela abre. */
export async function highlightLanguage(highlighter: Highlighter, languageId: string) {
  const grammar = grammarFor(languageId);
  if (!grammar || registered.has(languageId) || loading.has(languageId)) return;
  loading.add(languageId);
  try {
    await highlighter.loadLanguage(grammar);
    registered.set(languageId, grammar);
    monaco.languages.setTokensProvider(languageId, provider(highlighter, grammar));
  } catch (error) {
    console.error(error);
  } finally {
    loading.delete(languageId);
  }
}

/** Extensões que só o shiki conhece (.vue, .svelte, .toml…) viram linguagens do Monaco. */
export function registerExtension(path: string) {
  const name = path.split("/").at(-1)!.toLowerCase();
  const ext = name.includes(".") ? name.split(".").at(-1)! : "";
  if (!ext || !(ext in bundledLanguages)) return;
  const languages = monaco.languages.getLanguages();
  if (languages.some((l) => l.id === ext || l.extensions?.includes(`.${ext}`) || l.filenames?.some((f) => f.toLowerCase() === name))) return;
  monaco.languages.register({ id: ext, extensions: [`.${ext}`] });
}
