import { KeyRound, Settings } from "lucide-react";
import { connection } from "next/server";
import { PageHeader } from "@/components/layout/page-header";
import { accountColor } from "@/features/accounts/account-color";
import { listAccounts } from "@/features/accounts/server/account-store";
import { daysLeft, EXPIRY_WARNING_DAYS } from "@/features/accounts/token-expiry";
import { AutomationForm } from "@/features/settings/components/automation-form";
import { CodeThemeForm } from "@/features/settings/components/code-theme-form";
import { codeTheme, notificationsOn, readSetting, SYNC_OPTIONS, syncMinutes } from "@/features/settings/server/settings-store";
import { formatDate, timeAgo } from "@/lib/format";

const card = "rounded-xl border bg-card p-4";

export default async function SettingsPage() {
  await connection();
  const accounts = listAccounts();
  const finished = readSetting("last_auto_finished");
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const now = Date.now();

  return (
    <main className="mx-auto grid w-full max-w-3xl grid-cols-1 content-start gap-4 px-4 py-6">
      <PageHeader icon={<Settings />} title="Ajustes" description="Automação, tema do código e saúde dos tokens" />
      <section className={card}>
        <AutomationForm minutes={syncMinutes()} notifications={notificationsOn()} options={SYNC_OPTIONS} />
        <p className="mt-3 text-xs text-muted-foreground">
          {finished ? `Última sincronização automática: ${timeAgo(finished, now)}.` : "A sincronização automática ainda não rodou."}
        </p>
      </section>
      <section className={card}>
        <CodeThemeForm theme={codeTheme()} />
      </section>
      <section className={card}>
        <h2 className="mb-2 flex items-center gap-2 text-sm font-medium">
          <KeyRound className="size-4" /> Tokens
        </h2>
        <ul className="divide-y">
          {accounts.map((account) => {
            const days = account.tokenExpiresAt ? daysLeft(account.tokenExpiresAt, now) : null;
            const bad = Boolean(account.warning) || (days !== null && days <= EXPIRY_WARNING_DAYS);
            return (
              <li key={account.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                <span className="size-2 rounded-full" style={{ background: accountColor(account.id) }} />
                <span className="font-medium">{account.login}</span>
                <span className={`ml-auto text-xs ${bad ? "text-destructive" : "text-muted-foreground"}`}>
                  {account.warning ??
                    (!account.syncedAt
                      ? "Sincronize para verificar"
                      : days === null
                        ? "Sem data de expiração"
                        : days <= 0
                          ? "Expirado"
                          : `Expira em ${days} dia(s), ${formatDate(account.tokenExpiresAt!)}`)}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
