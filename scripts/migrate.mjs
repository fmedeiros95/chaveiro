// Leva os dados do Chaveiro de uma máquina para outra, num arquivo protegido por senha.
//   pnpm backup [arquivo]            cria o arquivo (padrão: ~/chaveiro-backup.chv)
//   pnpm restore [arquivo] [--force] restaura; --force substitui dados que já existam
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Writable } from "node:stream";

const MAGIC = Buffer.from("CHAVEIRO1");
const MIN_PASSWORD = 8;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const paths = () => ({
  database: join(process.env.CHAVEIRO_DATA_DIR ?? join(root, "data"), "chaveiro.db"),
  key: process.env.CHAVEIRO_KEY_FILE ?? join(homedir(), ".config", "chaveiro", "key"),
});

const derive = (password, salt) => scryptSync(password, salt, 32, { N: 2 ** 15, maxmem: 64 * 1024 * 1024 });

export function pack(password) {
  const { database, key } = paths();
  if (!existsSync(database) || !existsSync(key)) throw new Error("Não achei dados para copiar nesta máquina.");
  // VACUUM INTO gera uma cópia consistente mesmo com o app aberto.
  const copy = `${database}.backup-${process.pid}`;
  try {
    const live = new DatabaseSync(database);
    live.prepare("VACUUM INTO ?").run(copy);
    live.close();
    const snapshot = new DatabaseSync(copy);
    // O cache é refeito sozinho e não precisa viajar.
    if (snapshot.prepare("SELECT 1 FROM sqlite_master WHERE name = 'cache'").get()) snapshot.exec("DELETE FROM cache");
    snapshot.exec("VACUUM");
    snapshot.close();

    const content = Buffer.from(
      JSON.stringify({ database: readFileSync(copy).toString("base64"), key: readFileSync(key).toString("base64") }),
    );
    const salt = randomBytes(16);
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", derive(password, salt), iv);
    const body = Buffer.concat([cipher.update(content), cipher.final()]);
    return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body]);
  } finally {
    rmSync(copy, { force: true });
  }
}

export function unpack(file, password, { force = false } = {}) {
  if (!file.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error("Esse arquivo não é um backup do Chaveiro.");
  const at = MAGIC.length;
  const decipher = createDecipheriv("aes-256-gcm", derive(password, file.subarray(at, at + 16)), file.subarray(at + 16, at + 28), {
    authTagLength: 16,
  });
  decipher.setAuthTag(file.subarray(at + 28, at + 44));
  let content;
  try {
    content = JSON.parse(Buffer.concat([decipher.update(file.subarray(at + 44)), decipher.final()]).toString("utf8"));
  } catch {
    throw new Error("Senha errada ou arquivo corrompido.");
  }

  const { database, key } = paths();
  if (!force && (existsSync(database) || existsSync(key))) {
    throw new Error("Já existem dados aqui. Use --force para substituir (os atuais viram arquivos .antigo).");
  }
  for (const [target, data] of [[database, content.database], [key, content.key]]) {
    mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
    if (existsSync(target)) renameSync(target, `${target}.antigo`);
    writeFileSync(target, Buffer.from(data, "base64"), { mode: 0o600 });
  }
}

/** Pergunta sem mostrar o que é digitado. */
function ask(question) {
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const reader = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((done) => {
    reader.question(question, (answer) => {
      reader.close();
      process.stdout.write("\n");
      done(answer);
    });
    muted = true;
  });
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const force = rest.includes("--force");
  const file = resolve(rest.find((a) => !a.startsWith("--")) ?? join(homedir(), "chaveiro-backup.chv"));

  if (command === "backup") {
    const password = await ask(`Crie uma senha para o backup (mínimo ${MIN_PASSWORD}): `);
    if (password.length < MIN_PASSWORD) throw new Error("Senha curta demais.");
    if ((await ask("Repita a senha: ")) !== password) throw new Error("As senhas não conferem.");
    writeFileSync(file, pack(password), { mode: 0o600 });
    console.log(`Backup salvo em ${file}\nLeve para o outro computador e rode: pnpm restore <arquivo>`);
  } else if (command === "restore") {
    if (!existsSync(file)) throw new Error(`Arquivo não encontrado: ${file}`);
    unpack(readFileSync(file), await ask("Senha do backup: "), { force });
    console.log("Dados restaurados. Abra o app e apague o arquivo de backup.");
  } else {
    throw new Error("Use: pnpm backup [arquivo]  ou  pnpm restore [arquivo] [--force]");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
