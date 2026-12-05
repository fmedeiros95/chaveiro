type Props = { icon: React.ReactNode; label: string; value: number; tone?: string; active: boolean };

/** Número que também é filtro: o conteúdo de um botão ou link com o estado marcado. */
export const statCardClass = (active: boolean) =>
  `flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
    active ? "border-primary bg-primary/10" : "bg-card hover:bg-muted"
  }`;

export function StatContent({ icon, label, value, tone = "text-muted-foreground" }: Omit<Props, "active">) {
  return (
    <>
      <span className={`${value ? tone : "text-muted-foreground"} [&_svg]:size-5`}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-2xl leading-none font-semibold tabular-nums">{value}</span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">{label}</span>
      </span>
    </>
  );
}
