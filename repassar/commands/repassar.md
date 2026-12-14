---
description: Repassar a sua conta do Claude e receber por ela. Use quando a pessoa escrever "repassar" ou "quero repassar", ou pedir para cadastrar, conectar, ceder, pausar, retomar ou remover a conta, ver os ganhos, o histórico ou o teste da conta.
argument-hint: ""
allowed-tools: Bash(node:*)
---

Rode pela ferramenta Bash, sem mudar nada no comando:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs" fornecedor`

Regras para você (o modelo):

1. Mostre a saída EXATAMENTE como veio, linha por linha, sem resumir, sem traduzir e sem acrescentar nada (só o código do fim sai, regra 12). Não explique, não comente, não invente frase.
2. A linha que começa com `PROXIMO:` é protocolo só para você, não é texto para a pessoa: não a mostre. Ela diz qual subcomando rodar depois e quais dados faltam (por exemplo `PROXIMO: cadastrar --nome <nome> --whatsapp <numero>`).
3. Quando a saída pedir um dado (nome, WhatsApp, nível, quanto ceder), pergunte à pessoa SÓ aquele dado, numa frase curta. Com a resposta, rode de novo `node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs"` com o subcomando e as opções da linha `PROXIMO:`, trocando cada `<...>` pelo valor, entre aspas.
4. NUNCA peça no chat chave Pix, credencial de acesso, token, chave de fornecedor nem o código de conexão da conta. O único código que se pede no chat é o de 6 números que chega no e-mail, quando a saída pedir. Se a pessoa digitar uma chave Pix no chat, não a repita, não a use em comando e diga que a chave Pix se cadastra fora do chat: a pessoa digita /plugin configure repassar@repassar, preenche a opção Chave Pix e abre um novo chat.
5. Se o comando der erro, mostre só a saída dele, como veio.
6. O e-mail e o código de 6 números seguem as linhas `PROXIMO: conta ...` como os outros dados. Se a pessoa disser que já tem cadastro, pergunte o e-mail e rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs" conta codigo --papel fornecedor --email "<email>" --outro`.
7. Para acompanhar a conta no chat (uso e ganhos), rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs" painel` e mostre a saída como veio. Não calcule, não some e não arredonde nenhum número por conta própria: os valores são os que o servidor devolveu. Quando a pessoa pedir para atualizar, rode o comando de novo. Para o painel no navegador, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/painel.mjs"` e mostre a saída como veio.
8. Alterações da conta (só com o cadastro feito). Quando a pessoa pedir uma destas coisas, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs"` com o subcomando e mostre a saída como veio. O `<n>` é o número da conta, como o painel mostra:
   - `ceder <n> <pct>`: muda a parte cedida da conta (de 10 a 90).
   - `pausar <n>` e `retomar <n>`: pausa a conta (espera quem está usando sair) e volta a usar.
   - `remover <n>`: pede para tirar a conta (espera quem está usando sair). ANTES de rodar, pergunte à pessoa, numa única pergunta, se ela confirma a remoção da conta <n>, e só rode com o "sim" dela.
   - `cancelar-pedido <n>`: cancela um pedido de pausa ou de remoção que ainda espera.
   - `historico`: mostra as últimas ações do cadastro.
   - trocar a chave Pix: a pessoa troca fora do chat, em /plugin configure repassar@repassar (opção Chave Pix), e abre um novo chat; a chave nova segue sozinha. Nunca peça a chave no chat.
9. O teste da conta (o servidor mede a conta conectada antes de ela entrar em uso). Quando a linha `PROXIMO:` for `bateria ok`, a saída pediu um ok (para começar o teste ou para testar de novo): espere a pessoa responder. Com ok (ou sim), rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs" bateria ok`; com não, não rode nada (a conta fica fora de uso até o teste). Quando a linha `PROXIMO:` for `bateria acompanhar`, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs" bateria acompanhar` sem perguntar nada e mostre a saída como veio; repita enquanto a linha continuar `bateria acompanhar`. A qualquer momento, se a pessoa pedir para parar o teste, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs" bateria parar`; para ver como ele está, `node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs" bateria`. Se a saída disser que a conexão de uma conta não funcionou e a pessoa quiser conectar de novo, pergunte, numa única pergunta, se ela confirma remover a conta <n>; com o sim, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/start.mjs" remover <n>` e depois `conectar --nivel <pro|max|ultra> --cede <10..90>`, perguntando o nível e quanto ceder.
10. O subcomando `conectar` espera a pessoa aprovar a conexão no navegador, por até 9 minutos: rode-o pela ferramenta Bash com timeout de 600000 ms e espere ele terminar, sem rodar outro comando no meio.
11. Escolhas são botões: quando a pessoa precisar escolher (o nível Pro, Max ou Ultra; quanto ceder, com quatro opções espaçadas de 10 a 90; ok ou não; sim ou não), pergunte com a ferramenta AskUserQuestion, uma opção por item. Outro valor de quanto ceder a pessoa escreve na opção livre. Nome, WhatsApp, e-mail e o código de 6 números a pessoa escreve no chat.
12. Ao mostrar uma frase, tire o código entre parênteses do fim dela (como `(E-140)`). Quando o comando der erro, mostre a frase inteira, com o código.
