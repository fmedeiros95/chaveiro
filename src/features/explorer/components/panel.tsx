export const panel = "overflow-hidden rounded-xl border bg-card";

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">{children}</p>;
}
