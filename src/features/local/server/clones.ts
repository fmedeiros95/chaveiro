import "server-only";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { promisify } from "node:util";
import { listAccounts } from "@/features/accounts/server/account-store";
import { findRepositoryRecords, listRepositoryRecords } from "@/features/repositories/server/repository-store";
import { projectsDir } from "@/features/settings/server/settings-store";
import { parseRemote, parseStatus, type Status } from "../lib/parse";
import { git, mapLimit } from "./git";

const MAX_DEPTH = 4;
const SKIP = new Set(["node_modules", "vendor", "dist", "build", "target"]);

export type LocalClone = Status & {
  path: string;
  folder: string;
  fullName: string | null;
  githubId: number | null;
  error: string | null;
};

export async function findGitFolders(root: string, depth = 0): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
  if (entries.some((e) => e.name === ".git")) return [root];
  if (depth >= MAX_DEPTH) return [];
  const folders = entries.filter((e) => e.isDirectory() && !e.name.startsWith(".") && !SKIP.has(e.name));
  const found = await mapLimit(folders, 8, (e) => findGitFolders(join(root, e.name), depth + 1));
  return found.flat();
}

const originOf = async (path: string) =>
  parseRemote((await git(["config", "--get", "remote.origin.url"], { cwd: path }).catch(() => "")).trim());

export async function listClones(): Promise<LocalClone[]> {
  const root = projectsDir();
  const known = new Map(listRepositoryRecords().map((r) => [`${r.owner}/${r.name}`.toLowerCase(), r.githubId]));
  const clones = await mapLimit(await findGitFolders(root), 3, async (path): Promise<LocalClone> => {
    const origin = await originOf(path);
    const fullName = origin ? `${origin.owner}/${origin.name}` : null;
    const base = {
      path,
      folder: relative(root, path) || ".",
      fullName,
      githubId: (fullName && known.get(fullName.toLowerCase())) || null,
    };
    try {
      const output = await git(["status", "--porcelain=v2", "--branch"], { cwd: path });
      return { ...base, ...parseStatus(output), error: null };
    } catch (error) {
      return { ...base, ...parseStatus(""), error: (error as Error).message };
    }
  });
  return clones.sort((a, b) => a.folder.localeCompare(b.folder));
}

/** O caminho vem do navegador: só vale se for um dos repositórios encontrados. */
async function assertClone(path: string): Promise<void> {
  if (!(await findGitFolders(projectsDir())).includes(path)) {
    throw new Error("Essa pasta não é um repositório dentro da pasta de projetos.");
  }
}

const helperArgs = (credentialHelper: string) => ["-c", "credential.helper=", "-c", `credential.helper=${credentialHelper}`];

/** Em remote HTTPS, usa o token de uma conta que alcança o repositório. */
async function authFor(path: string): Promise<string[]> {
  const origin = await originOf(path);
  if (!origin?.https) return [];
  const fullName = `${origin.owner}/${origin.name}`.toLowerCase();
  const record = listRepositoryRecords().find((r) => `${r.owner}/${r.name}`.toLowerCase() === fullName);
  const account = listAccounts().find((a) => a.id === record?.accountId);
  return account ? helperArgs(account.credentialHelper) : [];
}

export async function fetchClone(path: string): Promise<void> {
  await assertClone(path);
  await git([...(await authFor(path)), "fetch", "--prune", "--quiet"], { cwd: path, timeout: 120_000 });
}

/** Só avança em linha reta: nunca cria merge nem mexe no que você alterou. */
export async function pullClone(path: string): Promise<void> {
  await assertClone(path);
  await git([...(await authFor(path)), "pull", "--ff-only", "--quiet"], { cwd: path, timeout: 180_000 });
}

export async function fetchAll(): Promise<number> {
  const results = await mapLimit(await findGitFolders(projectsDir()), 3, async (path) => {
    if (!(await originOf(path))) return true;
    return git([...(await authFor(path)), "fetch", "--prune", "--quiet"], { cwd: path, timeout: 60_000 }).then(
      () => true,
      () => false,
    );
  });
  return results.filter((ok) => !ok).length;
}

export async function openInEditor(path: string): Promise<void> {
  await assertClone(path);
  await promisify(execFile)("code", [path], { timeout: 30_000 }).catch(() => {
    throw new Error("Não consegui abrir o VS Code (comando code).");
  });
}

export async function cloneRepository(githubId: number, accountId: number): Promise<string> {
  const record = findRepositoryRecords(githubId).find((r) => r.accountId === accountId);
  const account = listAccounts().find((a) => a.id === accountId);
  if (!record || !account) throw new Error("Essa conta não tem acesso ao repositório.");
  // Dono e nome vêm do banco; ainda assim, nada de sair da pasta de projetos.
  if ([record.owner, record.name].some((part) => !/^[\w.-]+$/.test(part) || /^\.+$/.test(part))) {
    throw new Error("Nome de repositório inválido.");
  }
  const parent = join(projectsDir(), record.owner);
  const destination = join(parent, record.name);
  if (existsSync(destination)) throw new Error(`A pasta ${destination} já existe.`);
  await mkdir(parent, { recursive: true });
  await git(
    [
      "clone",
      "--quiet",
      "-c",
      "credential.helper=",
      "-c",
      `credential.helper=${account.credentialHelper}`,
      "--",
      `https://github.com/${record.owner}/${record.name}.git`,
      destination,
    ],
    { timeout: 600_000 },
  );
  return destination;
}
