type Props = { icon: React.ReactNode; title: string; description: string; children?: React.ReactNode };

export function PageHeader({ icon, title, description, children }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary [&_svg]:size-5">{icon}</span>
      <div className="min-w-0 flex-[1_1_12rem]">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </header>
  );
}
