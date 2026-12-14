# repassar

Precisa do Node 18 ou mais novo (o comando `node`) e do git.

**Copie o texto abaixo e cole no chat do Claude Code.** O Claude instala o pacote; você só aprova os comandos que ele pedir.

```
Instale o plugin repassar para mim:

1. Rode `claude plugin marketplace add pegasusrelay/repassar`
2. Rode `claude plugin install repassar@repassar`

Se o comando `claude` não existir, use o caminho em `$CLAUDE_CODE_EXECPATH` no lugar dele. Se faltar o Node.js (o comando `node`) ou o git, instale antes (no Windows: `winget install OpenJS.NodeJS.LTS` e `winget install Git.Git`) e me diga para fechar e abrir o Claude Code de novo. Ignore o aviso de opções não preenchidas.

Quando terminar, me diga só para digitar `/reload-plugins` e depois escrever `repassar`.
```

Quando ele avisar que está pronto, digite `/reload-plugins` e depois escreva:

```
repassar
```

**Prefere o terminal?** (Mac: Terminal; Windows: PowerShell), uma linha só:

```
claude plugin install repassar --marketplace pegasusrelay/repassar
```
