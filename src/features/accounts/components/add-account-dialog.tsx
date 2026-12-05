"use client";

import { KeyRound, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addAccountAction } from "../actions";
import { TOKEN_URL } from "../scopes";

export function AddAccountDialog({ label = "Adicionar conta" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await addAccountAction(token);
      if (!result.ok) return setError(result.error);
      setToken("");
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="lg" />}>
        <Plus /> {label}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar conta do GitHub</DialogTitle>
          <DialogDescription>
            Entre no GitHub com a conta certa, gere o token e cole aqui. Ele fica cifrado neste computador.
          </DialogDescription>
        </DialogHeader>
        <a href={TOKEN_URL} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <KeyRound /> Gerar token no GitHub
        </a>
        <p className="text-xs text-muted-foreground">
          A página já abre com os escopos repo e read:org. O repo também permite escrita, então trate o token como uma
          senha.
        </p>
        <form onSubmit={submit} className="grid gap-2">
          <Label htmlFor="token">Token</Label>
          <Input
            id="token"
            type="password"
            autoComplete="off"
            placeholder="ghp_…"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Adicionando e sincronizando…" : "Adicionar conta"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
