import "server-only";
import { listAccounts } from "@/features/accounts/server/account-store";
import { refreshCalendars, refreshFeed } from "@/features/feed/server/load-feed";
import { refreshInbox } from "@/features/inbox/server/inbox";
import { notificationsOn, syncMinutes, writeSetting } from "@/features/settings/server/settings-store";
import { syncAccount } from "@/features/sync/server/sync-account";
import { db } from "@/server/db";
import { collectNewEvents } from "./events";
import { notify } from "./notify";

const MAX_NOTIFICATIONS = 3;

/**
 * Reserva a rodada numa única instrução: se o app instalado e o `pnpm dev`
 * estiverem abertos juntos, só um deles executa.
 */
export function claimRun(now: number, minutes: number): boolean {
  if (minutes <= 0) return false;
  const result = db()
    .prepare(
      `INSERT INTO settings VALUES ('last_auto_run', ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value
       WHERE CAST(settings.value AS INTEGER) <= ?`,
    )
    .run(String(now), now - minutes * 60_000);
  return result.changes > 0;
}

async function cycle(): Promise<void> {
  // Uma conta por vez: a máquina é modesta e a cota do GitHub agradece.
  for (const account of listAccounts()) {
    await syncAccount(account.id).catch((error) => console.error(`Sincronização de ${account.login}:`, error));
  }
  // Deixa feed e pendências prontos antes de alguém abrir.
  await Promise.allSettled([refreshFeed(14), refreshCalendars(), refreshInbox()]);
  const events = await collectNewEvents();
  writeSetting("last_auto_finished", new Date().toISOString());
  if (!notificationsOn() || events.length === 0) return;
  for (const event of events.slice(0, MAX_NOTIFICATIONS)) await notify(event.title, event.body);
  if (events.length > MAX_NOTIFICATIONS) {
    await notify("Chaveiro", `E mais ${events.length - MAX_NOTIFICATIONS} novidades.`);
  }
}

export function startScheduler(): void {
  const state = globalThis as typeof globalThis & { chaveiroTimer?: NodeJS.Timeout; chaveiroBusy?: boolean };
  if (state.chaveiroTimer) return;
  state.chaveiroTimer = setInterval(async () => {
    if (state.chaveiroBusy) return;
    try {
      if (!claimRun(Date.now(), syncMinutes())) return;
      state.chaveiroBusy = true;
      await cycle();
    } catch (error) {
      console.error("Sincronização automática:", error);
    } finally {
      state.chaveiroBusy = false;
    }
  }, 60_000);
  state.chaveiroTimer.unref();
}
