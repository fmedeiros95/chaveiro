import "server-only";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { dataDir } from "./paths";

// Cada item é uma migração. Para mudar o esquema, acrescente no fim; nunca edite as antigas.
const MIGRATIONS = [
  `
  CREATE TABLE accounts (
    id INTEGER PRIMARY KEY,
    login TEXT NOT NULL UNIQUE,
    avatar_url TEXT NOT NULL,
    token TEXT NOT NULL,
    warning TEXT,
    synced_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE organizations (
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    login TEXT NOT NULL,
    avatar_url TEXT NOT NULL,
    PRIMARY KEY (account_id, login)
  );
  CREATE TABLE repositories (
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    github_id INTEGER NOT NULL,
    owner TEXT NOT NULL,
    owner_type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    private INTEGER NOT NULL,
    fork INTEGER NOT NULL,
    archived INTEGER NOT NULL,
    language TEXT,
    html_url TEXT NOT NULL,
    pushed_at TEXT,
    permission TEXT NOT NULL,
    PRIMARY KEY (account_id, github_id)
  );
  `,
  // Apelido do ~/.ssh/config, para quem usa uma chave por conta.
  "ALTER TABLE accounts ADD COLUMN ssh_host TEXT NOT NULL DEFAULT 'github.com'",
  // Favoritos ficam fora de "repositories", que é refeita a cada sincronização.
  `
  CREATE TABLE favorites (github_id INTEGER PRIMARY KEY);
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  ALTER TABLE repositories ADD COLUMN ci_state TEXT;
  `,
  // O que já foi notificado, para não avisar duas vezes.
  `
  ALTER TABLE accounts ADD COLUMN token_expires_at TEXT;
  CREATE TABLE seen_events (key TEXT PRIMARY KEY);
  `,
  "CREATE TABLE cache (key TEXT PRIMARY KEY, value TEXT NOT NULL, saved_at INTEGER NOT NULL)",
];

let connection: DatabaseSync | undefined;

export function db(): DatabaseSync {
  if (connection) return connection;
  mkdirSync(dataDir(), { recursive: true, mode: 0o700 });
  const database = new DatabaseSync(join(dataDir(), "chaveiro.db"));
  database.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  const { user_version } = database.prepare("PRAGMA user_version").get() as { user_version: number };
  MIGRATIONS.slice(user_version).forEach((sql, index) => {
    transaction(database, () => {
      database.exec(sql);
      database.exec(`PRAGMA user_version = ${user_version + index + 1}`);
    });
  });
  connection = database;
  return database;
}

export function transaction<T>(database: DatabaseSync, work: () => T): T {
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
