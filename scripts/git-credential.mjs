// Credential helper do git: entrega o token de uma conta salva no Chaveiro.
// Uso (feito pelo git): git-credential.mjs <login> get
// Formato do segredo igual ao de src/server/crypto.ts (iv, tag, conteúdo).
import { createDecipheriv } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const [login, action] = process.argv.slice(2);
// "store" e "erase" não fazem nada: o token só muda pelo app.
if (action !== "get") process.exit(0);

const request = Object.fromEntries(
  readFileSync(0, "utf8")
    .split("\n")
    .filter((line) => line.includes("="))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
);
if (request.protocol !== "https" || request.host !== "github.com") process.exit(0);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = process.env.CHAVEIRO_DATA_DIR ?? join(root, "data");
const keyFile = process.env.CHAVEIRO_KEY_FILE ?? join(homedir(), ".config", "chaveiro", "key");

const database = new DatabaseSync(join(dataDir, "chaveiro.db"), { readOnly: true });
const account = database.prepare("SELECT token FROM accounts WHERE login = ?").get(login);
if (!account) {
  console.error(`Chaveiro: a conta ${login} não está cadastrada.`);
  process.exit(1);
}

const raw = Buffer.from(account.token, "base64");
const decipher = createDecipheriv("aes-256-gcm", readFileSync(keyFile), raw.subarray(0, 12), { authTagLength: 16 });
decipher.setAuthTag(raw.subarray(12, 28));
const token = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
process.stdout.write(`username=${login}\npassword=${token}\n`);
