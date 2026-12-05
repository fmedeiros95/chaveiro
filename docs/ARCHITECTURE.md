# Organização do código

```
src/
  app/          rotas; só montam as features
  features/
    accounts/   contas e tokens
    repositories/  catálogo, filtros e a tela principal
    explorer/   arquivos, README e commits (direto do GitHub, sem guardar)
    clone/      comandos de clone
    sync/       traz os dados do GitHub para o banco
  server/       infraestrutura: banco, criptografia, cliente do GitHub
  components/ui/  componentes do shadcn
  lib/          utilitários sem dependência de feature
```

Dentro de uma feature: `server/` (só servidor), `components/`, `lib/` (funções puras), `actions.ts` e `types.ts`.

- `server/` e `lib/` da raiz não importam de `features/`.
- Token nunca sai do servidor: os tipos enviados à tela não têm esse campo.
- Mudança no banco é uma nova entrada em `MIGRATIONS` (`src/server/db.ts`).
- Feature nova (ex.: pull requests) vira uma pasta em `features/`.
