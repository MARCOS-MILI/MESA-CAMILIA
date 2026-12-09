# Mesa Camellia: ficha automática de Jujutsu Kaisen

Site de ficha automática do **Camellia RPG, 2ª edição (v2.1)**, de Gabriel Martins Ferreira Marques (sistema brasileiro não oficial de Jujutsu Kaisen). A mesa é a do Lucas Vailati. O personagem do Marcos é o Gal Enoque.
Login do Google, a ficha salva sozinha e o mestre vê tudo ao vivo. HTML, CSS e JS puros, sem build, GitHub Pages a partir da `main`, pasta raiz.

## O que o Marcos pediu

1. "Ficha automática do sistema, com login do Google, que salve e o mestre possa ver em tempo real", usando as outras fichas dele como exemplo.
2. Depois (vale mais): "Não quero uma ficha igual àquela [de papel], quero com o estilo de Jujutsu Kaisen. Quero tudo otimizado."

## Como falar com ele

- Português do Brasil, informal e direto. Ele dita por voz no celular: interprete, não leia ao pé da letra.
- Resposta curta. Prefere que você execute em vez de perguntar muito. Perguntar só o que não dá pra desfazer.
- Nada de emoji. Texto com cara de gente: sem travessão e sem frase de robô.

## Estado (09/12/2026)

O site abre e funciona no modo local. O modo Firebase foi testado com um Firebase falso que aplica as mesmas regras do `firestore.rules`; falta o Marcos criar o projeto Firebase de verdade (`docs/PASSO-A-PASSO.md`).

A passagem da conversa anterior chegou cortada no meio do `dados.js`. Tudo a partir dali foi reescrito seguindo a descrição dela e o resumo de regras. Onde a regra não fechava, a suposição está anotada no fim de `docs/REGRAS-DO-SISTEMA.md` (itens 9 a 16).

| Arquivo | O que é |
|---|---|
| `index.html` | Página única. Ordem dos scripts: `firebase-config.js`, `js/dados.js`, `regras.js`, `banco.js`, `app.js`, `ficha.js`, `extras.js`, `mestre.js`, `APP.iniciar()`. |
| `js/dados.js` | Tabelas do livro (espécies, graus, peculiaridades, maestrias, condições, shikigami, mecha). |
| `js/regras.js` | Contas puras (`REGRAS.calc`, `tecnica`, `shikigami`, `mecha`, `mudar`, `rolar`, `teste`, `importar`). Roda no node. |
| `js/banco.js` | `BANCO.Local` (localStorage) e `BANCO.Fire` (Google + Firestore), mesma interface. O SDK só é baixado com o Firebase configurado. |
| `js/app.js` | Estado, rotas (`#/`, `#/f/ID/aba`, `#/mesa`), remendo do DOM, eventos, rolagens, login, folha de baixo. |
| `js/ficha.js` | Tela inicial e abas Combate, Ficha, Técnicas, Maestria, Bolsa. Peças de interface em `APP.ui`. |
| `js/extras.js` | Aba Extras (shikigamis e mechas) e o bloco "Invocações" no Combate. |
| `js/mestre.js` | Tela Mesa: iniciativa, fichas ao vivo, rolagens, NPCs, anotações. |
| `css/estilo.css` | Visual todo. |
| `firestore.rules` | Regras pra colar no console (e-mail do mestre de exemplo). |
| `manifest.webmanifest`, `icone*.{svg,png}` | Instalar na tela inicial. |

## Como o código se liga

- Telas são funções que devolvem HTML: `APP.telas.entrada`, `inicio`, `ficha`, `mesa`. Abas em `APP.abas.*`.
- Clique: `data-a="acao"` chama `APP.acoes[acao](v, n, el)`, com `data-v` e `data-n`. Formulário com `data-a-submit`.
- Campo ligado à ficha: `data-k="caminho.dentro.de.d"` grava sozinho (`data-t="num"` ou `"bool"`). `data-raiz` grava fora do `d` (ex.: `visivel`).
- A ficha certa vem do `data-f` mais próximo, ou da rota.
- `APP.mexer(id, {'d.x.y': v})` muda na hora e manda pro banco 400 ms depois (uma escrita juntando tudo). `null` apaga a chave.
- A tela é remendada no lugar (`APP.remendar`): não perde foco nem texto digitado, não mexe no `open` dos `<details>`. Use `data-key` em itens de lista.
- Todo texto do usuário passa por `APP.h()`. Imagem só se for `data:image/...;base64`.
- O app desenha no `requestAnimationFrame`: nos testes, espere um quadro depois de clicar (`quadro()` nos testes).

## Modelo de dados

- `fichas/{id}`: `{dono, donoNome, tipo: 'pj'|'npc', visivel, d, atualizadoEm}`. `d` segue `REGRAS.nova()`. Jogador lê as próprias e as `visivel` (duas consultas, por causa das regras); o mestre lê todas.
- `rolagens/{id}`: `{uid, quem, ficha, titulo, texto, total, em, critico}`. Só as 40 últimas aparecem. Rolagem secreta do mestre não é enviada.
- `mesa/combate`: `{rodada, turno, ordem: [{id, nome, vel}]}`. `mestre/notas`: `{texto, nomes: {id: nomeReal}}`. Quem consegue ler `mestre/notas` é tratado como mestre.
- NPC com nome escondido: `d.nome = 'Desconhecido'` e o nome real em `mestre/notas.nomes`.
- Listas editáveis são mapas com id (campo `o` pra ordem), nunca arrays. PV, PEA e PE atuais são guardados como o quanto falta (`d.dano`).
- No modo local, `APP.gm` é `true` (a pessoa é mestre de si mesma).
- Arquivo exportado: `{camellia: 1, tipo, d}`. `REGRAS.importar` aceita também `d` puro e listas, e desmarca Energia Reversa onde não pode.

## Visual

Escuro quase preto, energia em azul e violeta, selos vermelhos com kanji (呪, 術, 領域展開), títulos com pincelada em SVG, Flash Negro em preto com faíscas vermelhas. Só arte própria em CSS e SVG, nada oficial do anime. Fontes: Oswald e Yuji Boku (só os kanji usados, pelo parâmetro `text=` no `index.html`; se usar kanji novo, atualize a lista). Animação só em `transform` e `opacity`, desligada com `prefers-reduced-motion`. Botões de combate com 44 px ou mais.

## Testes

```
node testes/regras.test.js     # contas (26 testes)
node testes/app.test.js        # navegador, modo local, 360 e 400 px (90 checagens)
node testes/firebase.test.js   # navegador, Firebase falso com as regras do firestore.rules
```
Em sessão na nuvem o Playwright já vem instalado: não rode `npm install` nem `playwright install`. Os testes sobem um servidor próprio (`testes/servidor.js`).

## Segurança

- Não guardar senha, código nem e-mail de mestre no repositório. E-mail real só no Console do Firebase.
- Nunca escrever chave secreta em arquivo nenhum. O `firebaseConfig` é público por natureza.
- Nada de spoiler de história em texto aberto.
- `referencia/` e `pessoal/` não vão pro Git (`.gitignore`). A ficha do Gal pra testar a importação fica em `pessoal/Gal Enoque ficha.json` (PV 28, PEA 44, PE 11, velocidade 12). O livro tem autor: resumir com palavras próprias.

## Pendências

1. O Marcos fazer o `docs/PASSO-A-PASSO.md` e mandar o `firebaseConfig`.
2. Conferir com o livro os números base de Corpo Amaldiçoado e Maldição (hoje zero, com aviso) e as suposições 9 a 16 de `docs/REGRAS-DO-SISTEMA.md`. O livro está no Drive dele, mas o PDF passa do limite de leitura: peça o texto das páginas 19 a 23 e 126 a 135.
3. Confirmar com o Lucas a lista "Confirmar com o mestre" do mesmo arquivo.

## Referências

- Exemplo principal: `MARCOS-MILI/WORLD-ZERO` (`mesa/`, `ferramentas/ficha-mesa/`), de onde veio o fluxo de login e a ideia do Firebase falso.
- Outras fichas dele: `MARCOS-MILI/sessao-das-oito`, `FICHA-KAIRON`, `ESCUDO-DO-MESTRE`, `DIARIO-DE-CAMPO`.
