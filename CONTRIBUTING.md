# Como contribuir

Obrigado pelo interesse em contribuir com o Chaveiro! Este guia explica como preparar o ambiente,
como abrir um pull request e o que esperamos de uma contribuição.

## Antes de começar

- **Bugs:** abra uma issue com os passos para reproduzir, o que você esperava, o que aconteceu e o
  commit ou versão que você está usando. Se possível, inclua uma captura de tela.
- **Mudanças grandes ou novas funcionalidades:** abra uma issue antes de escrever código, para
  alinharmos o escopo. Assim você não perde tempo com algo que não vai ser aceito.
- **Correções pequenas** (texto, typo, um ajuste pontual): pode ir direto para o pull request.

## Preparando o ambiente

Siga o passo a passo do [README](README.md#instalação): Node.js 24+, pnpm 10 e um token classic do
GitHub com os escopos `repo` e `read:org` para testar a interface com dados reais.

## Fluxo de trabalho

1. **Crie um branch** a partir da `main` com um nome que diga o que muda, por exemplo
   `fix/botao-sem-foco`, `feat/filtro-por-linguagem` ou `docs/instalacao-windows`.
   - Se você não tem permissão de escrita no repositório, faça um **fork** e trabalhe no seu fork.
2. **Faça commits pequenos e focados**, com mensagem no formato `tipo: descrição`, em português:
   - `feat:` nova funcionalidade
   - `fix:` correção de bug
   - `refactor:` mudança interna sem alterar o comportamento
   - `docs:` documentação
   - `test:` testes
   - `chore:` manutenção (dependências, configuração)

   Exemplo: `fix: seletor de branch não passa da borda no celular`.
3. **Rode as checagens antes de abrir o PR:**

   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   pnpm build
   ```

4. **Abra o pull request** contra a `main`. Veja a seção abaixo.

## Como abrir um pull request

### Pelo site

Depois de dar push no seu branch, o GitHub mostra o botão **Compare & pull request** na página do
repositório. Clique nele, preencha o título e a descrição e escolha `main` como base.

### Pelo terminal

Com o [GitHub CLI](https://cli.github.com/) instalado e autenticado (`gh auth login`):

```bash
git push -u origin seu-branch
gh pr create --base main --title "fix: descrição curta" --body-file -
```

O `--body-file -` lê a descrição digitada no terminal, que você encerra com Ctrl+D (Linux e macOS) ou
Ctrl+Z e Enter (Windows).

### O que colocar na descrição

- **O que muda e por quê.** Quem revisar precisa entender a intenção, não só o diff.
- **Como você testou.** Passos manuais, ou os testes que você escreveu.
- **Capturas de tela** para mudanças visuais. Para layout, teste em celular (375px) e desktop.
- **A issue relacionada**, se houver, com `Closes #123` (troque pelo número da issue).

Um PR pequeno e focado é revisado mais rápido. Se a mudança for grande, divida em PRs menores.

## O que esperamos do código

- **Token nunca sai do servidor.** Os tipos enviados à tela não têm esse campo.
- **Mudança no banco** é uma nova entrada em `MIGRATIONS` (`src/server/db.ts`). Não altere migrações
  antigas.
- **Feature nova** vira uma pasta em `src/features/`. `src/server/` e `src/lib/` não importam de
  `src/features/`. Veja [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- **Textos da interface em português.**
- **Interface responsiva:** mudanças de layout devem funcionar em celular, tablet e desktop.
- **Sem dependências novas sem motivo.** Explique no PR por que a dependência é necessária.

## Testes conhecidos no Windows

Alguns testes que apagam o banco SQLite no fim da execução falham no Windows com `EBUSY`, e um teste
de permissão de arquivo (`0600`) não se aplica ao sistema. Isso é conhecido e não está relacionado a
mudanças comuns de interface. Se o seu PR não toca essas partes, não é preciso consertá-las, mas diga
no PR quais testes falharam e por quê.

## Dúvidas

Abra uma issue com a dúvida. Assim a resposta fica visível para quem tiver a mesma pergunta depois.
