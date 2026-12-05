// Mesmas cores que o GitHub usa, para reconhecer de relance.
const COLORS: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572a5", Java: "#b07219", Kotlin: "#a97bff",
  Swift: "#f05138", Go: "#00add8", Rust: "#dea584", PHP: "#4f5d95", Ruby: "#701516", "C#": "#178600",
  "C++": "#f34b7d", C: "#555555", HTML: "#e34c26", CSS: "#663399", SCSS: "#c6538c", Shell: "#89e051",
  Vue: "#41b883", Dart: "#00b4ab", Dockerfile: "#384d54",
};

export const languageColor = (language: string) => COLORS[language] ?? "#8b8b95";
