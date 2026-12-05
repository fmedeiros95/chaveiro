# Chaveiro

Várias contas do GitHub num lugar só: organizações e repositórios que cada uma acessa.
Roda **somente na sua máquina**; não publique em servidor.

## Rodando

Precisa do Node 24+ e pnpm.

```bash
pnpm install
pnpm dev
```

Abra http://localhost:3000, adicione uma conta e cole um token *classic* com os escopos `repo` e `read:org`.

## O que dá para fazer

- **Início:** feed de commits, pull requests, issues e versões; calendário de contribuições somando as
  contas; commits e linhas por dia. Olha até 60 repositórios com atividade recente.
- Listar, buscar e filtrar repositórios de todas as contas (em `/repos`).
- Navegar por arquivos, branches, README e commits.
- Copiar o comando de clone, um a um ou em lote. A opção **Com o token** autentica clone, pull e push
  pela conta salva, via `~/.config/chaveiro/git-credential` (atalho criado pelo app). Também há SSH e `gh`.
- Definir o host SSH de cada conta, para quem usa uma chave por conta.

- Abrir um pull request dentro do app: descrição, conversa, diff e checks do CI com comentar, aprovar, pedir mudanças e merge.
- Ver e responder issues; ver execuções do GitHub Actions, o log do que falhou e rodar de novo.
- Favoritar repositórios e pular para qualquer um com **Ctrl+K**.
- Ver o status do CI (atualiza ao sincronizar; só repositórios com push nos últimos 180 dias).
- Clonar pelo app em `pasta de projetos/dono/repositório`.
- **Meus clones:** alterações, commits a enviar e a baixar, pull (somente fast-forward) e abrir no VS Code.
- **Pendências:** revisões pedidas, seus pull requests e issues atribuídas.

- **Código:** buscar dentro dos repositórios de um dono (branch padrão, limite de 10 buscas por minuto).
- **Atividade:** commits dos últimos dias, com resumo para copiar.
- **Faxina:** repositórios parados, forks esquecidos e clones com trabalho não enviado.

## Mudando de computador

Na máquina antiga:

```bash
pnpm backup
```

Na nova (Node 24+, pnpm e git instalados):

```bash
gh repo clone fmedeiros95/chaveiro
cd chaveiro
pnpm install
pnpm restore ~/chaveiro-backup.chv
pnpm dev
```

O arquivo é cifrado com a senha que você criar. Quem tiver o arquivo **e** a senha tem os seus tokens:
apague-o depois de restaurar. Clones feitos com **Com o token** precisam ser refeitos ou ter o
caminho do atalho conferido se o usuário do sistema mudar. Atalho e instalador são para Linux.

## Como aplicativo

```bash
scripts/install-app.sh
```

Cria o ícone **Chaveiro** no menu, rodando em http://localhost:4317 como serviço do seu usuário.
Use `--autostart` para subir no login e `--uninstall` para remover. Rode de novo depois de atualizar o código.

A sincronização automática e as notificações (`notify-send`) funcionam enquanto o app estiver rodando
e são configuradas em **Ajustes**.

## Segurança

- Tokens cifrados (AES-256-GCM) em `data/chaveiro.db`; a chave fica em `~/.config/chaveiro/key`.
- Isso protege o banco copiado sozinho, mas não contra programas rodando com o seu usuário.
- O app escuta só em `127.0.0.1` e recusa outros hosts.
- O escopo `repo` permite escrita. O app só escreve quando você confirma uma ação (comentar, revisar,
  fazer merge, fechar issue, rodar CI de novo). O clone **Com o token** permite `push`.
- Organizações com SSO ou que bloqueiam tokens classic podem não aparecer.

## Comandos

`pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`.

Organização do código: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
