import "server-only";
import { listAccounts, readToken } from "@/features/accounts/server/account-store";
import { daysLeft, EXPIRY_WARNING_DAYS } from "@/features/accounts/token-expiry";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";
import { readSetting, writeSetting } from "@/features/settings/server/settings-store";
import { db, transaction } from "@/server/db";
import { getJson } from "@/server/github/client";

export type Event = { key: string; title: string; body: string };

async function currentEvents(now: number): Promise<Event[]> {
  const events = new Map<string, Event>();
  for (const account of listAccounts()) {
    if (account.tokenExpiresAt && daysLeft(account.tokenExpiresAt, now) <= EXPIRY_WARNING_DAYS) {
      const key = `token:${account.login}:${account.tokenExpiresAt}`;
      events.set(key, { key, title: "Token perto de expirar", body: `Gere um novo para ${account.login}.` });
    }
    try {
      const query = encodeURIComponent(`is:pr is:open archived:false review-requested:${account.login}`);
      const found = await getJson<{ items: { html_url: string; title: string }[] }>(
        readToken(account.id),
        `/search/issues?q=${query}&per_page=30`,
      );
      for (const item of found.items) {
        const key = `review:${item.html_url}`;
        events.set(key, { key, title: "Pediram sua revisão", body: item.title });
      }
    } catch (error) {
      console.error(`Revisões de ${account.login}:`, error);
    }
  }
  for (const repo of listRepositoryRecords()) {
    if (repo.ciState !== "failure") continue;
    const key = `ci:${repo.githubId}`;
    events.set(key, { key, title: "CI quebrou", body: `${repo.owner}/${repo.name}` });
  }
  return [...events.values()];
}

/** Devolve só o que é novo desde a última vez. A primeira rodada apenas registra. */
export function takeNew(events: Event[]): Event[] {
  const database = db();
  const first = readSetting("events_seeded") !== "yes";
  const fresh = transaction(database, () => {
    // CI que voltou a passar sai do registro, para avisar se quebrar de novo.
    const failing = new Set(events.map((e) => e.key));
    for (const { key } of database.prepare("SELECT key FROM seen_events WHERE key LIKE 'ci:%'").all()) {
      if (!failing.has(key as string)) database.prepare("DELETE FROM seen_events WHERE key = ?").run(key as string);
    }
    const insert = database.prepare("INSERT OR IGNORE INTO seen_events VALUES (?)");
    return events.filter((event) => insert.run(event.key).changes > 0);
  });
  writeSetting("events_seeded", "yes");
  return first ? [] : fresh;
}

export const collectNewEvents = async (now = Date.now()) => takeNew(await currentEvents(now));
