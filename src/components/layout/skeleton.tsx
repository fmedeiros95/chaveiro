export function Bone({ className = "" }: { className?: string }) {
  return <span className={`block animate-pulse rounded-md bg-muted ${className}`} />;
}

/** Contorno de uma lista enquanto o GitHub responde, para a tela não "pular". */
export function ListSkeleton({ rows = 8, label = "Carregando" }: { rows?: number; label?: string }) {
  return (
    <div role="status" className="overflow-hidden rounded-xl border bg-card">
      <span className="sr-only">{label}</span>
      <ul className="divide-y" aria-hidden>
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex items-center gap-3 px-4 py-3">
            <Bone className="size-5 rounded-full" />
            <Bone className={`h-3.5 ${["w-40", "w-64", "w-52", "w-32"][i % 4]}`} />
            <Bone className="ml-auto h-3 w-16" />
          </li>
        ))}
      </ul>
    </div>
  );
}

const WIDTHS = ["w-24", "w-40", "w-32", "w-52", "w-28", "w-44"];
const width = (i: number) => WIDTHS[i % WIDTHS.length];

function Box({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" className="grid grid-cols-1 gap-4">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="grid grid-cols-1 gap-4">
        {children}
      </div>
    </div>
  );
}

function FileRows() {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5">
        <Bone className="size-5 rounded-full" />
        <Bone className="h-3.5 w-24" />
        <Bone className="h-3.5 w-72 max-w-[40%]" />
      </div>
      <ul className="divide-y">
        {Array.from({ length: 10 }, (_, i) => (
          <li key={i} className="grid grid-cols-[1fr_3fr_4rem] items-center gap-3 px-4 py-2.5">
            <Bone className={`h-3.5 ${width(i)} max-w-full`} />
            <Bone className={`h-3 ${width(i + 3)} max-w-full`} />
            <Bone className="h-3 w-14 justify-self-end" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FilesSkeleton() {
  return (
    <Box label="Carregando arquivos">
      <Bone className="h-1.5 w-full rounded-full" />
      <FileRows />
    </Box>
  );
}

export function CommitsSkeleton({ toolbar = false }: { toolbar?: boolean }) {
  return (
    <Box label="Carregando a lista">
      {toolbar && <Bone className="h-7 w-40" />}
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {Array.from({ length: 9 }, (_, i) => (
          <li key={i} className="flex items-center gap-3 px-4 py-2.5">
            <Bone className="size-7 rounded-full" />
            <div className="grid flex-1 gap-1.5">
              <Bone className={`h-3.5 ${width(i + 1)} max-w-full`} />
              <Bone className="h-3 w-28" />
            </div>
            <Bone className="h-7 w-20" />
          </li>
        ))}
      </ul>
    </Box>
  );
}

export function DiffSkeleton({ files = 2 }: { files?: number }) {
  return Array.from({ length: files }, (_, file) => (
    <div key={file} aria-hidden className="overflow-hidden rounded-xl border bg-card">
      <div className="border-b px-4 py-2.5">
        <Bone className="h-3.5 w-64 max-w-full" />
      </div>
      <div className="grid gap-2 p-4">
        {Array.from({ length: 7 }, (_, i) => (
          <Bone key={i} className={`h-3 ${width(i + file)} max-w-full`} />
        ))}
      </div>
    </div>
  ));
}

export function CommentsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Carregando a conversa</span>
      {Array.from({ length: count }, (_, c) => (
        <div key={c} aria-hidden className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center gap-2 bg-muted/50 px-4 py-2.5">
            <Bone className="size-5 rounded-full" />
            <Bone className="h-3.5 w-40" />
          </div>
          <div className="grid gap-2 border-t p-4">
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-5/6" />
            <Bone className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CommitSkeleton() {
  return (
    <Box label="Carregando o commit">
      <div className="grid gap-3 rounded-xl border bg-card p-4">
        <Bone className="h-5 w-2/3" />
        <Bone className="h-3 w-1/2" />
        <Bone className="h-7 w-full" />
      </div>
      <DiffSkeleton />
    </Box>
  );
}

export function PullSkeleton() {
  return (
    <Box label="Carregando o pull request">
      <Bone className="h-6 w-2/3" />
      <Bone className="h-4 w-1/2" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <CommentsSkeleton />
        <Bone className="h-48 rounded-xl" />
      </div>
    </Box>
  );
}

export function DataSkeleton({ label, cards }: { label: string; cards: number }) {
  return (
    <>
      <div className={`grid grid-cols-2 gap-3 ${cards === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
        {Array.from({ length: cards }, (_, i) => (
          <Bone key={i} className="h-[4.25rem] rounded-xl" />
        ))}
      </div>
      <Bone className="h-9 w-full" />
      <ListSkeleton label={label} />
    </>
  );
}
