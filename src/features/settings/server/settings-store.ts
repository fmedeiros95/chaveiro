import "server-only";
import { homedir } from "node:os";
import { join } from "node:path";
import { db } from "@/server/db";

export function projectsDir(): string {
  const row = db().prepare("SELECT value FROM settings WHERE key = 'projects_dir'").get();
  return (row?.value as string | undefined) ?? join(homedir(), "Projects");
}

export function saveProjectsDir(dir: string): void {
  db()
    .prepare("INSERT INTO settings VALUES ('projects_dir', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
    .run(dir);
}
