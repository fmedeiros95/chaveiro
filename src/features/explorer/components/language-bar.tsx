import { languageColor } from "@/features/repositories/lib/language-color";

export function LanguageBar({ languages }: { languages: Record<string, number> }) {
  const total = Object.values(languages).reduce((sum, bytes) => sum + bytes, 0);
  if (!total) return null;
  const top = Object.entries(languages)
    .map(([name, bytes]) => ({ name, share: (bytes / total) * 100 }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 6);
  return (
    <div className="grid gap-1.5">
      <div className="flex h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        {top.map(({ name, share }) => (
          <span key={name} style={{ width: `${share}%`, background: languageColor(name) }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {top.map(({ name, share }) => (
          <li key={name} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: languageColor(name) }} />
            {name} {share.toFixed(share < 10 ? 1 : 0)}%
          </li>
        ))}
      </ul>
    </div>
  );
}
