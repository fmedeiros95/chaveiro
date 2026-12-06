# Chaveiro

Todas as suas contas do GitHub num lugar só: pessoal, de trabalho e de organizações, cada uma com o
próprio token. Veja quais repositórios cada conta acessa, acompanhe o que está acontecendo e limpe o
que ficou para trás, tudo a partir da sua máquina.

> O Chaveiro roda **somente na sua máquina**. Não publique em servidor: os tokens ficam no seu computador.

## Telas

As capturas usam dados fictícios (contas e repositórios de exemplo).

|                                                  |                                                  |
| ------------------------------------------------ | ------------------------------------------------ |
| ![Início](docs/screenshots/inicio.png)           | ![Repositórios](docs/screenshots/repos.png)      |
| **Início**: feed e calendário de contribuições   | **Repositórios**: todas as contas num lugar só   |
| ![Arquivos](docs/screenshots/arquivos.png)       | ![Commits](docs/screenshots/commits.png)         |
| **Arquivos**: README e pastas, sem baixar nada   | **Commits**: histórico da branch                 |
| ![Pull request](docs/screenshots/pull-request.png) | ![Editor](docs/screenshots/editor.png)         |
| **Pull request**: conversa, checks e merge       | **Editor**: edição de arquivos e commit direto   |

## Recursos

**Contas e repositórios**

- Feed de commits, pull requests, issues e versões, com calendário de contribuições somando as contas.
- Listar, buscar e filtrar repositórios de todas as contas (em `/repos`).
- Navegar por arquivos, branches, README e commits, sem baixar nada.
- Favoritar repositórios e pular para qualquer um com **Ctrl+K**.

**Pull requests, issues e CI**

- Abrir um pull request dentro do app: descrição, conversa, diff e checks, com comentar, aprovar,
  pedir mudanças e fazer merge.
- Ver e responder issues.
- Ver execuções do GitHub Actions, o log do que falhou e rodar de novo.
- Status do CI por repositório (só repositórios com push nos últimos 180 dias).

**Clones na máquina**

- Clonar pelo app em `pasta de projetos/dono/repositório`.
- **Meus clones:** alterações, commits a enviar e a baixar, pull (somente fast-forward) e abrir no VS Code.
- Copiar o comando de clone, um a um ou em lote. A opção **Com o token** autentica clone, pull e push
  pela conta salva, via `~/.config/chaveiro/git-credential`. Também há SSH e `gh`.
- Definir o host SSH de cada conta, para quem usa uma chave por conta.

**Ferramentas**

- **Pendências:** revisões pedidas, seus pull requests e issues atribuídas.
- **Código:** buscar dentro dos repositórios de um dono (branch padrão, limite de 10 buscas por minuto).
- **Atividade:** commits dos últimos dias, com resumo para copiar.
- **Faxina:** repositórios parados, forks esquecidos e clones com trabalho não enviado.

## Instalação

### Pré-requisitos

- **Node.js 24** ou superior.
- **pnpm 10** (com `corepack enable` o projeto usa a versão certa sozinho).
- **git**.
- Um **token classic** do GitHub com os escopos `repo` e `read:org`. Crie em
  <https://github.com/settings/tokens>.

### Passo a passo

```bash
git clone https://github.com/fmedeiros95/chaveiro.git
cd chaveiro
corepack enable
pnpm install
pnpm dev
```

Abra <http://localhost:3000>, adicione uma conta e cole o token. O app escuta só em `127.0.0.1`.

Os dados ficam em `data/` (banco e chave de criptografia), que não vai para o git.

**Windows:** os comandos acima funcionam no PowerShell e no Git Bash. O instalador de aplicativo
(`scripts/install-app.sh`) e o atalho de credenciais são para Linux.

## Como aplicativo (Linux)

```bash
scripts/install-app.sh
```

Cria o ícone **Chaveiro** no menu, rodando em <http://localhost:4317> como serviço do seu usuário.

- `--autostart` sobe o app no login.
- `--uninstall` remove.
- Rode de novo depois de atualizar o código.

A sincronização automática e as notificações (`notify-send`) funcionam enquanto o app estiver rodando
e são configuradas em **Ajustes**.

## Mudando de computador

Na máquina antiga:

```bash
pnpm backup
```

Na nova (Node 24+, pnpm e git instalados):

```bash
git clone https://github.com/fmedeiros95/chaveiro.git
cd chaveiro
pnpm install
pnpm restore ~/chaveiro-backup.chv
pnpm dev
```

O arquivo é cifrado com a senha que você criar. Quem tiver o arquivo **e** a senha tem os seus tokens:
apague-o depois de restaurar. Clones feitos com **Com o token** precisam ser refeitos, ou ter o caminho
do atalho conferido, se o usuário do sistema mudar. Atalho e instalador são para Linux.

## Segurança

- Tokens cifrados (AES-256-GCM) em `data/chaveiro.db`. A chave fica em `~/.config/chaveiro/key`.
- Isso protege o banco copiado sozinho, mas não contra programas rodando com o seu usuário.
- O app escuta só em `127.0.0.1` e recusa outros hosts.
- O escopo `repo` permite escrita. O app só escreve quando você confirma uma ação (comentar, revisar,
  fazer merge, fechar issue, rodar CI de novo). O clone **Com o token** permite `push`.
- Organizações com SSO ou que bloqueiam tokens classic podem não aparecer.

## Desenvolvimento

| Comando | O que faz |
| --- | --- |
| `pnpm dev` | Servidor de desenvolvimento em `127.0.0.1:3000` |
| `pnpm test` | Testes (Vitest) |
| `pnpm typecheck` | Checagem de tipos (`tsc`) |
| `pnpm lint` | ESLint |
| `pnpm build` | Build de produção |

A organização do código está em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Contribuindo

Contribuições são bem-vindas: correção de bugs, melhorias de interface, documentação e novas
funcionalidades. O guia completo, com o fluxo de pull request, está em [CONTRIBUTING.md](CONTRIBUTING.md).
