import "server-only";
import { homedir } from "node:os";
import { join } from "node:path";
import { type CodeTheme, toCodeTheme } from "@/features/editor/lib/code-theme";
import { db } from "@/server/db";

export function readSetting(key: string): string | undefined {
  return db().prepare("SELECT value FROM settings WHERE key = ?").get(key)?.value as string | undefined;
}

export function writeSetting(key: string, value: string): void {
  db()
    .prepare("INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
    .run(key, value);
}

export const projectsDir = () => readSetting("projects_dir") ?? join(homedir(), "Projects");
export const saveProjectsDir = (dir: string) => writeSetting("projects_dir", dir);

export const SYNC_OPTIONS = [0, 5, 15, 30, 60];
export const syncMinutes = () => Number(readSetting("sync_minutes") ?? 15);
export const notificationsOn = () => readSetting("notifications") !== "off";
export const codeTheme = (): CodeTheme => toCodeTheme(readSetting("code_theme"));
