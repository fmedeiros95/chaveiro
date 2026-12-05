"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  label: string;
  title: string;
  /** Diga a conta e o alvo: com várias contas, é fácil agir pela errada. */
  description: string;
  action: () => Promise<ActionResult>;
  onDone?: () => void;
  icon?: React.ReactNode;
  variant?: "default" | "outline" | "destructive" | "ghost";
  disabled?: boolean;
};

/** Nada é enviado ao GitHub sem passar por esta confirmação. */
export function ConfirmButton({ label, title, description, action, onDone, icon, variant = "outline", disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setError(null);
        setOpen(next);
      }}
    >
      <DialogTrigger render={<Button variant={variant} size="lg" disabled={disabled} />}>
        {icon}
        {label}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button
          size="lg"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const result = await action();
              if (!result.ok) return setError(result.error);
              setOpen(false);
              onDone?.();
            })
          }
        >
          {pending ? "Enviando…" : label}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
