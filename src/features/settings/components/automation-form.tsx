"use client";

import { Bell } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { saveAutomationAction, testNotificationAction } from "../actions";

export function AutomationForm({ minutes, notifications, options }: { minutes: number; notifications: boolean; options: number[] }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const save = (nextMinutes: number, nextNotifications: boolean) =>
    startTransition(async () => {
      const result = await saveAutomationAction(nextMinutes, nextNotifications);
      setMessage(result.ok ? "Salvo." : result.error);
    });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Sincronizar sozinho</p>
          <p className="text-xs text-muted-foreground">Atualiza repositórios e CI enquanto o app estiver rodando.</p>
        </div>
        <Segmented
          label="Intervalo de sincronização"
          options={options.map((o) => ({ value: String(o), label: o ? `${o} min` : "Nunca" }))}
          value={String(minutes)}
          onChange={(value) => save(Number(value), notifications)}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <div>
          <p className="text-sm font-medium">Notificações do sistema</p>
          <p className="text-xs text-muted-foreground">
            Revisão pedida, CI quebrado e token expirando. Dependem da sincronização ligada.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await testNotificationAction();
                setMessage(result.ok ? "Notificação enviada." : result.error);
              })
            }
          >
            <Bell /> Testar
          </Button>
          <Segmented
            label="Notificações"
            options={[
              { value: "on", label: "Ligadas" },
              { value: "off", label: "Desligadas" },
            ]}
            value={notifications ? "on" : "off"}
            onChange={(value) => save(minutes, value === "on")}
          />
        </div>
      </div>
      <p role="status" className="text-xs text-muted-foreground empty:hidden">
        {message}
      </p>
    </div>
  );
}
