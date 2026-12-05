"use client";

import { useState, useTransition } from "react";
import { Segmented } from "@/components/ui/segmented";
import { CODE_THEMES, type CodeTheme, toCodeTheme } from "@/features/editor/lib/code-theme";
import { saveCodeThemeAction } from "../actions";

export function CodeThemeForm({ theme }: { theme: CodeTheme }) {
  const [value, setValue] = useState(theme);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-sm font-medium">Tema do código</h2>
        <p className="text-xs text-muted-foreground">No editor (tecla &quot;.&quot;) e nos arquivos abertos na aba Arquivos.</p>
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      </div>
      <Segmented
        label="Tema do código"
        options={Object.entries(CODE_THEMES).map(([key, label]) => ({ value: key, label }))}
        value={value}
        onChange={(next) => {
          const chosen = toCodeTheme(next);
          setValue(chosen);
          startTransition(async () => {
            const result = await saveCodeThemeAction(chosen);
            setError(result.ok ? null : result.error);
          });
        }}
      />
    </div>
  );
}
