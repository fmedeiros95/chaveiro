import { LoaderCircle } from "lucide-react";

export default function Loading() {
  return (
    <div className="grid h-full place-items-center text-sm text-muted-foreground">
      <span className="flex items-center gap-2">
        <LoaderCircle className="size-4 animate-spin text-primary" /> Abrindo o editor…
      </span>
    </div>
  );
}
