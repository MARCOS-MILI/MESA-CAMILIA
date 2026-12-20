# Camellia 2.1: o que a ficha calcula

Resumo em palavras próprias. A fonte é o livro (`referencia/`). A implementação está em `js/dados.js` e `js/regras.js`.

## Atributos e status

- Todos começam em 1, com +5 pontos, limite natural 4. Teste: 2d10 + atributo. Crítico: 20 natural.
- Cada ponto (contando o primeiro): Jujutsu +6 PEA, Físico +8 PV, Agilidade +1 PE, Intelecto +2 PE, Carisma +2 PE. Velocidade = 10 + Agilidade.
- Totais: base da espécie + bônus de atributo + (grau × (fixo da espécie + atributo)) + trocas + ajustes. Dano na alma tira do PV total.
- Conferido com a ficha do Gal: Mestiço, 4/2/2/1/1, dá PV 28, PEA 44, PE 11, velocidade 12.

## Progressão

- PM livre acumulado: Grau 4 = 1, Grau 3 = 3, Semi 2 = 5, Grau 2 = 7, Semi 1 = 9, Grau 1 = 12, Especial = 15. O 1 inicial de Liberação é à parte.
- PA: 5, +1 no Semi 2, no Semi 1 e no Especial. Energia Reversa +1 (ignora o limite).
- Maldição não tem semi-grau: (PM/PA) G4 1/0, G3 1/1, G2 1/1, G1 2/1, Esp 4/1, Esp2 1/1, Esp3 2/0, Esp4 3/1.
- Pontos de Técnica = pontos em Liberação (contando o primeiro).
- PM se gasta em: maestria, especialização avançada (2), mecha (3, +1 por nível), golpe marcial (2, +1 por melhoria) e trocas (1 PM = +10 PV, +10 PEA ou +2 PE).

## Peculiaridades

- Gêmeo: -1 PA (+2 se o gêmeo morreu). PEA = média dos dois arredondada para cima; morto, dobra.
- Restrição Amaldiçoada Completa: PEA 0, Jujutsu 0, sem maestria, +1 PA por grau cheio, sem limite em Físico e Agilidade.
- Restrição Amaldiçoada Inativa: +1 em Físico e Agilidade (limite 5), PEA = metade do PEA do gêmeo.
- Restrição Física: Físico 0, Agilidade 0, 1 PV, +2 PA por grau, sem limite em Jujutsu e Intelecto.
- Sem Inata: +2 PA, Jujutsu até 3, Físico até 6, +1 PM no Semi 2, Semi 1 e Especial.
- Absurdo: Jujutsu 0, só o PEA base. Mundano: Humano, tudo 1, Jujutsu 0.
- Corpo Amaldiçoado: sem PV; com 1 núcleo, +2 PA. Mestiço, Restrições e Maldição não têm Energia Reversa.
- Corpo Amaldiçoado (livro): base 0 PV, 16 PEA, 5 PE; por grau +Físico PV, +12 + Jujutsu PEA, +2 + Agilidade PE; Jujutsu até 3, o resto até 5; não tem peculiaridade.
- Maldição: sem limite de atributo e com classificação, cada uma com base e ganho por grau próprios (Vingativo, Desastre, Nominal, Folclórico, Divino, Doença, Indefinida; números em `js/dados.js`). Maldição antiga sem classificação fica com zero e aviso.
- Só Humano: Restrição Completa, Inativa e Física, Semi-Nata, Absurdo e Mundano. Essas (e Absurdo e Mundano) não têm maestria: Liberação 0.
- Seis Olhos: +40 PEA, Liberação começa em 2, custos de PEA pela metade.

## Técnicas

- Base: 10 PEA, 1 PE, 2 m, 2 turnos. Efeitos permitidos: 2 + limitações + melhorias.
- Limitações: Custo +4 PEA (depois +2), Exaustão +2 PE (depois +1), Drenagem 2 PEA/turno (depois +1), Recarga 2 turnos (depois +1).
- Cada Alcance +2 m, cada Duração +2 turnos.
- Criar 1 PT; melhorar 1 PT; Técnica Máxima 2 PT (Liberação 6, só uma, +8 PEA, +3 PE, recarga 6, +4 efeitos); Reversão 1 PT (precisa de EAR).
- Liberação Máxima (Liberação 4, uma vez por combate): dobra custo, dano, alcance, duração, área e os turnos de condição e de dano por turno.
- Área de Efeito: pega todo mundo até o alcance da técnica em volta de quem usa (menos quem usa; aliado também leva). Na técnica, o botão "Área de Efeito do livro" põe isso.

## Combate

- PEA mínimo 1 ao gastar (menos Maldição e Restrição). PE 0: desmaia 2 rodadas e volta com metade.
- PV 0: Reflexão Pré-Morte, 3 turnos. Golpe único de 60 ou mais mata.
- Desarmado: (Físico)d4. Fortificar até 18 PEA (+1 dado a cada 9 na arma, 6 no punho). Flash Negro: (3 × Liberação + PEA) × 2, no lugar do dado do golpe; quem acerta recupera 5 PE.
- 20 natural no golpe: sem fortificar, dano dobrado; fortificado, vira Flash Negro. Arma branca soma o Físico de quem usa; arma de tiro não.
- Deslocamento por rodada: metade da Velocidade atual (arredonda pra cima), em metros. Andar mais (ação complementar): +2 m por Agilidade. Correr (ação completa): o dobro.
- Velocidade atual é a DT pra acertar. Derrubado -3, Atordoado -4, Confuso -2, Lento -2, Invisível +4, Inconsciente/Desmaiado/Pré-Morte -4; Imobilizado, Congelado e Paralisado zeram.
- Dano por turno das condições: Queimando, Envenenado e Sangrando 2d6, Eletrificado 2d8. Amedrontado -1 em todo teste, Envenenado -2 em Físico, Cego -2 em Intelecto. Atordoado: Desviar contra DT 20.
- Sair: Sangrando com Estabilizar (Intelecto 16), Derrubado com Levantar (ação complementar), Congelado com Físico 16 (e quem bate nele soma 1d10).
- Cura reversa: 1d20 + Jujutsu (custa igual em PEA) ou 1d6 + Jujutsu (custa o dobro).
- Bagagem: 3 + Físico. Arma pesada com Físico menor que 5: DT +3 e velocidade -2.

## Shikigami

- Atributos Jujutsu, Físico, Agilidade começam em 1, 3 PA, limite 3 (pode zerar um por +1).
- PV = 8 + 4×Físico; Complexo +3+Físico; Massivo +5+Físico. PE = 4 + Agilidade; +2; +3. Velocidade 10 + Agilidade. Complexo dá +1 PA.
- Invocar: 6/10/16 PEA e 2/2/4 PE por estágio; parcial paga metade por rodada. Ações: 1/2/3, custo em PE = número de efeitos. Destruído: recarga 6.
- Maestria: Shikigami 1 pede nível 1 (complexo 2); Shikigami 2 pede 3 (complexo 4); massivo 5 ou 6.

## Mecha

- Potência e Mobilidade começam em 1, +4 por nível (limites 5/8/10). Altura 3/5/10, resistência 8/14/20.
- Módulos: 2 iniciais (o torso altera), + metade da Mobilidade por nível seguinte. Ativar módulo: 15 PEA.
- Armas: 1 + membros, dividindo a Potência. Repulsora e munição (Potência)d8; corpo a corpo (Mobilidade)d6 + Potência; longa "(Potência)d6 - altura", como está escrito no livro.
- Só leva dano com crítico ou ataque acima da resistência, tirado do PEA do piloto.

## Confirmar com o mestre

1. O PM inicial do Grau 4 é separado do 1 de Liberação? (a ficha assume que sim)
2. Bônus de grau usa o atributo atual? (a ficha assume que sim)
3. Resolvido (14/12/2026): especialização avançada custa 2 PM, pela tabela do livro.
4. No resumo do Lucas aparece "Semi-Grau 2" duas vezes; pelo livro o segundo é Semi-Grau 1.
5. Ficha do Gal: marca Energia Reversa, mas Mestiço não aprende (importada desmarcada).
6. Ficha do Gal: especialização no Grau 4, que o livro libera no Semi-Grau 1 (a ficha avisa, não bloqueia).
7. Ficha do Gal: tem 3 técnicas com Liberação 1, que dá 1 PT. A terceira está anotada "disponível no Grau 3". A ficha vai avisar que gasta 3 de 1.
8. Longa distância do mecha, "dado menos altura": conferir se é isso mesmo.

Novos (14/12/2026):

- C9. Duas correntes no mesmo alvo (pedido do Marcos): o livro não fala em prender de novo quem já está preso.
- C10. Espinhos sem fim enquanto preso (pedido do Marcos): no livro, dano contínuo dura os turnos da técnica.
- C11. Esmagamento em todos os presos com uma ordem só (pedido do Marcos, 14/12/2026).
- C12. Técnica de ataque acertando contra a Velocidade do alvo (o livro dá DT pra técnica caso a caso; o site usa a Velocidade de todo jeito).
- C13. Derrubar com Físico contra a Velocidade (o livro pode pedir Agilidade).
- C14. Invisível +4 e Inconsciente -4 na DT, como nas outras condições de Velocidade.
- C15. A ordem da iniciativa não muda sozinha quando a Velocidade muda no meio do combate.
- C16. O limite de metros vale pro jogador; o mestre pode passar (só aparece o aviso).

Loja (18/12/2026):

- C17. Tabela de preços e salários (itens 49 e 50): inventada pelo Claude, o mestre ajusta.
- C18. Arma pesada como -3 no acerto (item 43) e manejar arma acima do grau como -2 por grau além da folga (item 45).
- C19. A loja vende arma amaldiçoada até 1 grau acima de quem compra.

Shikigami e Domínio Simples (18/12/2026):

- C20. Golpe do shikigami Físico d4 e ação pré-definida com o custo pelo número de efeitos (itens 57 e 58).
- C21. Manutenção do Domínio Simples no começo da vez de quem usa (item 60).

Formas, golpe marcial e domínio (19/12/2026):

- C22. Forma que carrega solta na vez seguinte de quem usa, com o resultado guardado (item 62).
- C23. Golpe marcial sem Dano Direto não tira PV (item 63).
- C24. Expansão que falha não gasta nada, e o domínio só pega o outro lado se não marcar "pega aliados" (itens 64 e 65).
- C25. Manutenção do Terreno na vez do dono, e a colisão de domínios resolvida na mão pelo mestre (itens 67 e 68).

Ações da vez e limitações (19/12/2026):

- C26. O mestre não é barrado pelas ações da vez, só avisado; jogador é (item 70).
- C27. Se soltar é uma tentativa por rodada e não gasta ação (item 71).
- C28. Que ação é cada coisa: técnica que não ataca como Complementar, Técnica Máxima e golpe marcial como Completa (item 72).
- C29. Recarga conta em rodadas; quem usou na rodada 1 com 2 turnos volta na rodada 4 (item 73).
- C30. Desmaiado por PE zerado dura 2 rodadas, contadas na vez de quem desmaiou, e acorda com metade do PE (item 77).
- C31. Flash Negro numa técnica: "PEA aplicados" = custo de PEA da técnica mais o Fortificar, e o dano troca o da técnica (como no golpe). Técnica sem Flash Negro continua sem dobrar dano no crítico, só acerta (item 81)
- C32. O teste da Liberação Máxima usa Jujutsu, e falhar não gasta a vez do combate (como a Expansão de Domínio que não abre) (item 82)
- C33. Crítico também em 8+8 e 9+9 é regra da mesa, não do livro: confirmar com o Lucas (item 83)

## Suposições da reconstrução (09/12/2026)

O texto da passagem chegou cortado no meio do `dados.js`, e os arquivos `regras.js` em diante foram reescritos a partir deste resumo. Onde o resumo não fecha a conta, a ficha assume o seguinte (tudo num lugar só em `js/dados.js`, fácil de trocar):

9. O "grau" do bônus de grau conta cada passo, semi-graus inclusive (Grau 4 = 0, Grau 3 = 1, Semi 2 = 2 ... Especial = 6). Na Maldição, cada grau da tabela dela.
10. "+1 PA por grau cheio" (Restrição Completa) conta só os graus cheios acima do 4. "+2 PA por grau" (Restrição Física) conta todos os passos.
11. Gêmeo: vivo -1 PA; morto, -1 + 2 = +1 PA.
12. Cada nível de maestria custa 1 PM. Mecha: 3 PM no nível 1, +1 por nível depois.
13. Shikigami: os bônus de Complexo e Massivo se somam (o Massivo também tem o do Complexo).
14. Flash Negro: o "PEA" da conta é o PEA usado para fortificar o golpe.
15. Liberação Máxima dobra o custo em PEA e PE e o total do dano. Confirmado no livro (14/12/2026), que também dobra alcance, duração e área.
16. Resolvido (14/12/2026): Corpo Amaldiçoado e as classificações de Maldição usam os números do livro.

## Suposições do ataque automático (14/12/2026)

17. Técnica de ataque acerta com Jujutsu (dá pra trocar na técnica, em "Acerto com"). Soco e arma acertam com Físico, ou o atributo escolhido em "Acerto com".
18. Bloquear com sucesso anula o golpe inteiro, igual a Desviar (dano, condição e empurrão). Se o mestre quiser que o bloqueio só reduza, é preciso combinar a conta.
19. Alvo Imobilizado: DT 0 e +1 dado no dano do golpe. Não anda, não age e não reage enquanto durar. Agarrado só não anda.
20. Se soltar: Físico contra o total do ataque que prendeu (12 se a condição foi posta na mão). O teste não tem limite por rodada no site: o mestre controla.
21. Empurrar: 1 quadrado, mais 1 a cada 5 acima da DT, até 4. Técnica que fala em metros empurra metade disso em quadrados (2 m por quadrado). Para na borda ou em outra peça.
22. Agarrar dá Agarrado até se soltar. Derrubar deixa Derrubado até a pessoa gastar a ação de se levantar (livro, 14/12/2026).
23. Condição que vem de técnica dura os turnos dela (ou a duração da técnica). O dano por turno rola no começo do turno de quem está com ele, a partir da rodada seguinte ao golpe.
24. O golpe entra na hora; o alvo tem 25 segundos pra reagir e, se o Desviar ou o Bloquear der, o golpe é desfeito.
25. Anulado (condição do site, não do livro): não usa técnica inata nem habilidade de Jujutsu; anda, soca e usa arma. Sai de técnica que "incapacita de usar técnica".
26. Técnica que protege (armadura, escudo, orbe que anula ataques): ao Usar, fica ligada em quem usou pela duração da técnica (0 = até desligar) e anula, sem rolar, toda técnica de Jujutsu que acertar. Soco, arma e ação física passam. Se o texto diz que ela se desfaz ao anular, anula uma vez só. O dado dela é rolado e mostrado, mas não vira dano.
27. Vampirismo (pedido do Marcos, 14/12/2026, vale mais que o texto da ficha do Gal): enquanto o alvo estiver preso pela técnica, quem prendeu recupera metade de todo PV que ele perder, venha de onde vier (golpe de qualquer um, veneno, PV tirado na mão). Conta o PV que saiu de fato; meio PV fica guardado pro próximo. O golpe que prende não cura. Técnica com Vampirismo e sem condição cura só do próprio golpe.
28. Alcance (14/12/2026): técnica alcança 2 m mais 2 m por nível de Alcance (o mesmo número da ficha), contado de borda a borda das peças, 2 m por quadrado. Soco e arma de mão: só quem está do lado (diagonal vale). Arma de tiro: o "alcance de N metros" escrito nela, ou 20 m se não diz.
29. Ataque em área: o raio vem do texto ("campo de 30 metros" vira 30 m de raio; dá pra trocar em "Área (raio em m)"). Um acerto e um dano rolados uma vez só, e cada um dentro da área confere contra a própria DT. Área em volta de quem usa não pega quem usou. Se o texto fala em borda, cada um é jogado até a borda (no máximo 10 quadrados). Arremesso ("arremessa", "lança o alvo") sem número joga 3 quadrados, pra longe de quem usou.
30. Defesa que devolve (prensa quem atacou): ao anular, quem atacou leva o dado da técnica de volta, acertando sozinho, e a condição por 1 turno. Anula uma vez. "Desvia de golpes" e "anula o golpe" sem falar em Jujutsu anulam qualquer golpe, soco também.
31. Preso de novo (pedido do Marcos, 14/12/2026): quem já está Imobilizado ou Agarrado e toma a mesma condição de novo fica preso 2 vezes (até 9). Cada Se soltar que dá tira uma; só solta de vez na última. A DT pra se soltar é a maior das duas, e os turnos, os maiores. O veneno de cada uma entra separado.
32. Dano por turno que dura enquanto o alvo estiver preso (pedido do Marcos, 14/12/2026, Espinhos do Gal): não conta turno nem acaba sozinho; sai junto quando a pessoa se solta de vez. O site lê isso de técnica que depende de alvo preso e fala em "XdY por turno", e põe +1 dado (o do alvo preso). Ao usar, o dado da técnica é o primeiro dano; depois rola todo turno, e o Vampirismo vale.
33. Drenagem de técnica que fica ligada (armadura): gasta o PEA dela no começo da vez de quem usou; sem PEA, desliga.

## Do livro, conferido em 14/12/2026

34. Área de Efeito do livro = alcance da técnica, em volta de quem usa. O site ainda aceita área no alvo (campo "Centro da área") pra técnica que o mestre combinar assim.
35. Técnica com alvo condicionado ("só funciona em alvo Imobilizado") já tem o dado do alvo preso no número dela: não ganha o +1 dado de novo. As outras ganham +1 dado em alvo Imobilizado ou Paralisado.
36. Técnica feita no golpe ("Soma o dano do golpe": soco, arma em mãos ou uma arma da Bolsa): rola o dado da técnica + o dado do golpe + o Físico da arma branca, num acerto só. O fortificar, se tiver, é pago junto. Pedido do Marcos pro Harrison (inversão na marreta).
37. Uma ordem pra todos os presos ("todas as correntes"): sem alcance e sem escolher alvo, pega toda ficha e peça presa por quem usa (a condição guarda quem prendeu), cada um contra a própria DT. Pedido do Marcos pro Esmagamento do Gal.
38. Deslocamento: conta de onde a peça estava no começo da rodada (guardado no aparelho de quem mexe). Fora do combate, sem limite.
39. Condição de dano por turno rola a partir da rodada seguinte ao golpe, no começo da vez de quem está com ela. Se a técnica tem dano por turno próprio e põe essa condição, vale o dado da técnica.
40. Pré-Morte, Desmaiado e Inconsciente travam tudo (não anda, não age, não reage).
41. Golpe de Arte Marcial (Técnica de Combate, livro p. 106): no combate vira ataque como o soco. Acerta com Físico contra a DT, não gasta PEA, corpo a corpo, ação completa. Dano: o dado escrito no golpe (vazio, o soco). 20 natural dobra, como no golpe. O efeito lido do texto ("deixa o alvo Derrubado", "Sangrando"...) dura 1 turno; "múltiplos alvos" pega todos em volta. As melhorias (+1 PM cada) só entram na conta de PM: o que cada uma faz precisa estar escrito em "Como funciona".

## Loja e itens (18/12/2026)

42. Bagagem = 3 + Físico, mais a maior mochila que a pessoa carrega (a mochila da loja dá +4). Cada item ocupa o `espaco` dele vezes a quantidade. Passar do limite só avisa.
43. Arma pesada com Físico menor que 5: o livro diz DT +3 e Velocidade -2. O site põe -3 no teste de acerto de quem usa (mesmo efeito que subir a DT em 3). A Velocidade -2 fica por conta da mesa.
44. Arma amaldiçoada é uma versão de qualquer arma: soma o dado do grau no dano (Grau 4 1d2, Grau 3 1d4, Semi-Grau 2 1d6, Grau 2 1d8, Semi-Grau 1 1d10, Grau 1 2d8). Semi-amaldiçoada não soma dado. Arma de grau especial é habilidade, não sai na loja.
45. Manejar arma amaldiçoada: até 1 grau acima do seu não muda nada (a folga do livro). Cada grau a mais tira 2 do acerto. Restrição Amaldiçoada maneja qualquer uma. A loja só vende até 1 grau acima de quem compra; o mestre pode dar qualquer uma.
46. Dano de arma troca o do punho; arma branca soma o Físico (marcado no item, "Arma branca"). Arma de fogo, arco e besta não somam. Arma do livro com "x2" no dano (katana) virou o dado em dobro (2d4x2 = 4d4).
47. Forjador de Armas: a básica amaldiçoa uma arma que a pessoa tem até 2 graus abaixo do dela (teste de Jujutsu DT 15); a avançada, até o grau dela (DT 14) e mais 1 dado de dano. Golpe desarmado ou com arma não amaldiçoada, com a especialização, tem -2 no acerto. "2 graus abaixo" segue a lista de graus de arma (Grau 4, Grau 3, Semi-Grau 2, Grau 2...).
48. Fabricador de Talismãs: o botão gasta 1d12 PEA (1d10 na avançada) e põe um talismã vazio na Bolsa.
49. Preços inventados pelo Claude, a partir do salário de 17.000¥ por mês no Grau 3 (pedido do Marcos). Faca 1.500¥, espada longa 9.000¥, pistola 35.000¥. A versão amaldiçoada soma: Semi 8.000¥, Grau 4 20.000¥, Grau 3 45.000¥, Semi-Grau 2 90.000¥, Grau 2 180.000¥, Semi-Grau 1 350.000¥, Grau 1 700.000¥. Salário por grau: 12.000¥ (Grau 4) até 120.000¥ (especial). O mestre muda tudo na aba Mestre da loja.
50. Melhorias que vêm prontas nas armas (o mestre troca): arma branca ganha "Lâmina afiada" (+2 no dano, 40% do preço) e "Empunhadura sob medida" (+1 no acerto, 50%); arma de fogo ganha mira (+1 no acerto) e reforço (+2 no dano).
51. Semi-amaldiçoada sozinha (arma comum que fica com a pessoa muito tempo, ou que recebe energia): o Marcos pediu pra deixar pra depois. Por enquanto o mestre ou o jogador marca "Semi" no item, à mão.

## Flash Negro, grau, shikigami no mapa e Domínio Simples (18/12/2026)

52. Flash Negro sai sozinho no 20 natural do golpe fortificado: dano (3 x Liberação + PEA da fortificação) x 2, +5 PE pra quem acerta e -5 PE no alvo. Liga o 120% de potencial e a Visualização da alma.
53. 120% de potencial: +1 em todos os atributos até o fim do combate (o botão Fim do combate desliga). PV, PEA e PE máximos não mudam.
54. Flash Negro tira 1 turno de toda recarga de quem acertou (técnica, Domínio Simples e shikigami destruído).
55. Golpe sem alvo rola o acerto e o dano juntos, pra mesa ver.
56. Subir de grau pelo mestre (cartão na Mesa): troca o grau e a ficha mostra o que ganhou e o que falta distribuir. As contas do grau novo saem da tabela de sempre.
57. Golpe do shikigami: dado Físico d4 (mínimo 1d4), acerto com Físico. Ação pré-definida custa 1 PE por efeito (do shikigami), acerta com Físico se for física ou Jujutsu se for encantada. A condição é lida do texto da ação, como na técnica.
58. Invocar de novo volta o shikigami com PV e PE cheios. Destruído conta a recarga de 6 turnos na vez do dono.
59. Shikigami acertado pode reagir (Desviar ou Bloquear com o atributo dele) e perde a ação do próximo turno. Golpe que destrói (invocação parcial, ou PV a 0) não deixa reagir.
60. Domínio Simples (Anti-Domínio 1): ligar paga 8 PEA e 2 PE; a manutenção paga de novo no começo da vez de quem usa. Sem PEA ou PE, desliga sozinho. Ligado, trava técnica (golpe e arma passam). Desligar dá 2 turnos de recarga.
61. Domínio Simples ligado: o site só mostra que acerto garantido não vale em você. Quem decide o acerto garantido é o mestre.

## Formas de técnica, golpe marcial do livro e Expansão de Domínio (19/12/2026)

62. Técnica com mais de uma forma de usar (`formas`): cada forma troca só o que tem escrito nela (condição, turnos, dano por turno, empurrão, sem dano); o resto vem da técnica. A forma que carrega segue a Liberação de carga do livro: o primeiro toque paga e rola a execução, e o resultado fica guardado; na vez seguinte de quem usa (ou rodada nova, ou fora de combate) vira Soltar, que acerta com esse resultado, sem rolar e sem pagar de novo.
63. Golpe marcial pelo livro (efeitos marcados na ficha): 2 PM por golpe, 2 efeitos de graça, cada efeito a mais pede 1 limitação, +1 PM por melhoria. Sem PEA, corpo a corpo. Dano Direto = Físico d4 (ou o dado da arma escolhida), +2 por nível a mais. Sem Dano Direto o golpe não tira PV, só aplica os outros efeitos. Múltiplos Golpes: um golpe a mais por nível, -4 no acerto cada. Quebra de Guarda: -2 no acerto e o alvo não reage. Exaustão gasta PE; Recarga e Imprecisão (1d6, 1 falha) ficam no botão. Golpe antigo, sem efeitos marcados, continua lendo o dado e o texto como antes.
64. Expansão de Domínio: teste de Jujutsu DT 18 (ação completa). Se não abrir, não gasta. Abriu, paga o custo da tabela do livro e liga o 120% de potencial (desliga junto com o domínio, se foi ele que ligou).
65. O domínio pega todos no raio, menos o dono e os shikigamis dele. Sem "pega aliados também", só o outro lado (jogadores contra NPCs e peças avulsas, e o contrário).
66. Letal completo (e Efeito Imediato incompleto): todo ataque do dono acerta sem rolar e sem reação. Quem está com Domínio Simples ligado rola normal. Terreno incompleto não tem acerto garantido; Efeito Imediato incompleto tem acerto garantido mas não aplica o efeito pronto.
67. Efeito Imediato pega quem está dentro ao abrir e fecha na vez seguinte do dono. Terreno pega de novo e cobra a manutenção a cada vez do dono; fecha sozinho quando o PEA ou o PE não dão. Não letal não tem efeito pronto: vale o texto que o dono escreveu.
68. Dentro do domínio de outro, só o dono usa técnica inata (soco, arma e Físico passam). Dá pra expandir o próprio domínio por cima: a colisão o mestre resolve na mão pela regra do livro (o aviso no mapa lembra como).
69. Ao fechar (Desfazer, fim do Efeito Imediato ou falta de energia), a técnica inata fica em recarga: 8 turnos nos letais, 6 no não letal, contando na vez do dono.

## Ações da vez, limitações e reações (19/12/2026)

70. Na vez: 1 Principal + 1 Complementar, ou 2 Complementares, ou 1 Completa; livres não contam. Fica em `d.combate.ac` e zera na rodada nova ou num combate novo. Jogador fora da vez só reage; dentro da vez, o que não cabe não sai e o site diz por quê. O mestre faz e a barra só avisa; Liberar ações devolve.
71. Se soltar e Estabilizar: Se soltar é uma tentativa por rodada (livro: Imobilizado tenta uma vez por rodada); Estabilizar e Levantar são Complementar.
72. Custo de cada coisa: soco, arma, ação física, técnica de ataque, Domínio Simples e cura são Principal; fortificar soma a Complementar (Guerreador não gasta); técnica que não ataca, invocar, levantar e estabilizar são Complementar; Técnica Máxima, golpe marcial, Expansão de Domínio e Correr são Completa; Andar mais é Complementar; soltar carga ou concentração é livre.
73. Tempo de Recarga: começa quando usa e conta em rodadas (`d.recarga`); o Flash Negro tira 1. Uso Limitado do golpe marcial: uma vez por combate. Encerrar o combate zera as recargas.
74. Concentração: rola e paga na hora (Principal) e solta depois de 1 vez por nível, como ação livre, sem rolar de novo. Carregamento: igual, e cada rodada a mais esperando sobe o dano uma categoria (2d6, 2d10, 3d8, 3d12, 4d10, 4d12, 5d12), até o número do Carregamento da técnica. Preparação do golpe marcial funciona como Concentração.
75. Imprecisão: rola 1d6 antes; até o nível, falha e já gastou.
76. Contra-ataque: depois de Desviar ou Bloquear que deu, quem reagiu pode contra-atacar com soco, arma de mão ou golpe marcial com Contra-ataque; o alvo não reage e quem contra-atacou perde a próxima vez. Dois seguidos não dá.
77. PE zerado: desmaiado por 2 rodadas e acorda com metade do PE. Acerto em quem está Inconsciente, de perto, é crítico; quem está Inconsciente acorda ao levar dano. Quem ataca estando Oculto ou Invisível acerta sem reação e com crítico (ataque de oportunidade).
78. Liberação Máxima: uma vez por combate.
79. Explicação animada do combate: abre sozinha nos jogadores na rodada 1 de cada combate (uma vez por aparelho, dá pra desligar) e quando o mestre manda pra todos.
80. Ainda na mão do mestre: manobras (Investida, Desarmar, Intervenção, Recuo), Sincronia, Punho Divergente, Imbuir, Reforçar, barreiras, colisão de domínios, colossais, mecha, tipo de dano (perfurante, explosivo), a rolagem da Reflexão Pré-Morte e quanto gasta a ação pré-definida do shikigami fora do golpe.
81. Técnica com crítico maior ou Flash Negro (combinado com o mestre, ex.: a forma Carregada do Morgan): campo "Crítico a partir de" (soma natural dos 2d10; 18 = 18, 19 ou 20, 6%) e "No crítico dá Flash Negro". No crítico, o dano vira (3 × Liberação + PEA gasto na técnica + Fortificar, se ela sai no golpe) × 2, no lugar do dano dela, com o resto do Flash Negro (alvo -5 PE, quem acerta +5 PE, 120%, recarga -1). A técnica carregada guarda o crítico do Carregar. Técnica feita no soco ou na arma paga o Fortificar junto no Carregar; o Soltar não cobra nada.
82. Liberação Máxima: o botão rola o teste de ativação (2d10 + Jujutsu contra DT 15). Passou, liga e conta a vez do combate; não passou, não liga. O 120% de potencial não tem teste no livro: liga sozinho no Flash Negro e na Expansão de Domínio, e o botão manual fica pros outros casos (ex.: Feiticeiro Independente).
83. Regra da mesa (19/12/2026, pedida pelo Marcos): além do 10+10, os pares **8+8** e **9+9** também são crítico em qualquer teste de 2d10. O crítico sai em 3% em vez de 1% (e o Flash Negro do golpe fortificado também). Com "Crítico a partir de 18" na técnica, fica 7%. O 1+1 continua falha crítica. Pra voltar ao livro, é tirar o par no `REGRAS.teste`.
84. Propriedade de Aura (Liberação 3, 1 PM): cartão na aba Maestria com a característica (Elétrica, Áspera, Densa, Explosiva ou Outra), o nome e o que faz. Entra na conta de PM; com Liberação abaixo de 3, a ficha avisa e a aura não vale. No soco, na arma e no golpe marcial, o texto da aura vai junto e o efeito no mapa vira o dela (raio, corte, impacto, fogo, energia). O efeito em número fica com o mestre, como diz o livro; a técnica simples de +1 PT ligada à aura é criada normalmente na aba Técnicas.
85. Expansão de Domínio travada pela Maestria (pedido do Marcos, 19/12/2026): abaixo de Barreiras 3 o cartão só avisa (o domínio já feito fica guardado) e ninguém expande, nem o mestre. Com Barreiras 3 a letal vira incompleta sozinha (raio de 20 m no Terreno) e a não letal pede Barreiras 4, porque não tem forma incompleta. Modelos do livro no cartão, adaptados dos exemplos: Efeito Imediato que paralisa (4 turnos, 6 em grau menor, no texto), Terreno com invocações (5d6 a cada vez do dono; o exemplo do livro solta 10 por turno), Não letal com regras, Incompleta só com o domo e Incompleta de Terreno. O dano de cada um é sugestão: o livro deixa o número pro jogador propor e o mestre ajustar.
86. Aura que rouba vida (pedido do Marcos, 19/12/2026, aura Sangria do Gal): campo "Rouba vida no golpe fortificado (%)" no cartão da Aura. Vale só no soco e na arma branca com Fortificar (a que soma Físico: a Corrente com peso e o chicote da loja contam mesmo alcançando 4 a 6 m); arma de tiro e de arremesso, técnica (mesmo a que sai no golpe) e golpe marcial não drenam. Desviado ou bloqueado, a cura é desfeita junto com o dano. Cura só até o PV total. No alvo preso por uma técnica que já rouba vida (Vampirismo), vale o maior dos dois, sem somar. Em Maldição, Corpo Amaldiçoado e shikigami não drena sozinho: o mestre decide quanto.
87. Punho Divergente (Liberação 2; pedido do Marcos, 20/12/2026, "automatiza tudo que dá"): caixa "Punho Divergente no soco" junto do Fortificar. O soco sai só no Físico d4 (sem o dado do Fortificar) e o PEA posto vira um impacto único no começo da próxima vez do alvo (dano por turno de 1 turno, que não espera a rodada seguinte). Bloquear desfaz o soco, mas o impacto ainda vem; Desviar desfaz tudo. No 20 natural vira Flash Negro normal, sem o impacto atrasado. Junto: o golpe marcial usa o Físico d4 sem o dado do Fortificar (antes ganhava o dado de graça, sem pagar o PEA).
88. Energia Reversa pelo livro (20/12/2026, mesmo pedido): o 1d6 + Jujutsu volta **PE** (antes curava PV por engano), custando o dobro em PEA. Técnica em recarga ganha o botão Energia Reversa: Jujutsu DT 18 tira a recarga; falhou, Intelecto DT 19; falhou de novo, `d.combate.revQueima` = 18 (12 turnos sem técnica, 18 sem expandir, conta na vez da ficha). Com Liberação 5: **Curar o alvo** pelo toque (1d20 + Jujutsu, o PEA sai de quem cura; vai como a rolagem `vamp`, titulo "Cura reversa") e **Energia positiva** (ataque com Jujutsu, dano 2d10 + Jujutsu, custa o dano em PEA depois de rolar; no alvo, Maldição leva o dobro, Mestiço 1,5x, o resto nada, detectado pelo título "Energia Reversa"). Curandeiro (lido do campo Especialização) soma 1d12 de graça na cura de PV (avançada 1d20, e cura os outros sem a Liberação 5). Regenerar: Mestiço com Liberação 5 troca até 20 PEA por PV, Maldição pelo grau (5, 15, 20, 25, Especial sem limite), sempre sobrando 1 PEA, como ação principal. Restrição Amaldiçoada regenera no começo da vez (2 PV de 50% pra cima, 4 abaixo; a Inativa 1 e 2). Fica com o mestre: tirar condição de nível 1 com a Energia Reversa.
89. Anti-Domínio 2 a 7 (20/12/2026, mesmo pedido): Saque Rápido (com o Domínio Simples ligado e uma arma branca na Bolsa: +3 PE, todo mundo no raio leva os cortes da arma com acerto fixo 18, cortes e raio pelo grau, Grau 4 2 m 1 corte, Grau 3 3 m 1 crítico, Grau 2 3 m 1d4, Grau 1 5 m 1d8, Semi-Grau usa a linha do grau de baixo e o Especial a do Grau 1; Anti-Domínio 7 15 m 1d6 críticos; depois o Domínio Simples cai com 4 turnos de recarga; não sai dentro do domínio inimigo). O gatilho "quem entrar na área" fica no toque do jogador. Lua Nebulosa (+10 PEA, acerto normal com Físico no alvo no raio do Saque, dano da arma +10; acertou, o Domínio Simples cai com 4 de recarga; o avanço não mexe a peça). Luar da Noite (+2 PE por rodada; técnica de quem está no raio é desviada como proteção, de longe ou sem mapa só metade; desligar derruba o Domínio Simples com 6 de recarga). Escolhidas nos níveis 3 e 6 (`d.antidom.a3`, `a6`): Amplificação de Domínio (10 PEA e 2 PE por rodada, anula técnica que acerta, de Grau Especial só metade, trava as próprias técnicas), Cesta de Vime Vazia (8 PEA e 2 PE, o ataque da expansão completa não pega, trava ataque e técnica) e Emoção da Pétala Decadente (só clã Zenin, Gojo ou Kamo; 10 PEA e 3 PE; anula técnica de quem está com o domínio aberto, de Grau Especial só metade; não anda). Tudo que fica ligado paga junto na vez de quem usa e cai sem energia. Fica com o mestre: o golpe garantido em quem sai do Luar da Noite e o contra-golpe da Pétala com arma.
90. Barreiras 1, 2, 5 e 6 (20/12/2026, mesmo pedido): botões no Status pelo nível de Barreiras na Maestria, uma ligada por vez (`d.combate.barreira`), ligar é ação principal e paga na hora, depois paga junto com o Anti-Domínio na vez de quem ergueu; sem energia, se desfaz. Barreira Simples 4 PEA, 5 m, DT 15, com o tamanho no campo "Barreira Simples (metros)" (`d.combate.barM`, de 2 a 15: cada metro a menos +1 DT e −1 PEA, a mais o contrário). Cortina 6 PEA, 30 m, DT 18 (o lado fraco, DT 12, e os votos ficam com o mestre). Barreira Vazia 16 PEA e 2 PE, com o botão Moldar (Jujutsu DT 18). Barreira Pura 25 PEA e 4 PE, 100 m: golpe de Maldição que está dentro dela sai pela metade (o −2/+2 nas DT de Jujutsu fica com o mestre). A peça de quem ergueu leva `bar` = "tipo|raio em quadrados|DT" e o mapa desenha o anel; no Agir nele (aba Físico) aparece Romper (Físico ou Jujutsu, o maior, contra a DT): passou, a barreira cai (quem manda na ficha desfaz ao receber, mestre de reserva). Barreira Bon, expansão sem barreiras e desmantelar domínio ficam com o mestre.
91. Reforçar e manobras de reação (20/12/2026, mesmo pedido): quem leva um golpe que tirou PV ganha na reação o **Reforçar** (2d10 + Jujutsu contra o total do ataque: abaixo, até 5 PEA; empatado, até 10; acima, até 20; no crítico, até 25 e cada PEA tira 2). O site gasta só o PEA que o dano pede (sem passar do limite nem deixar o PEA abaixo de 1) e devolve o PV na hora; falha crítica não reforça. "Mais PEA que o dano volta em quem bateu de mão nua" fica com o mestre. Manobras de reação, pra quem cumpre o requisito (Restrição Amaldiçoada usa todas): **Super Salto** (Físico 4, 2 PE, +2 no Desviar), **Saltos no Ar** (Físico 5, 5 PE, +Físico no Desviar), **Reforço Automático** (Intelecto 4 e Agilidade 3, 4 PE, sem teste: metade do dano volta e custa essa metade em PEA, recarga 6). Os requisitos seguem o título de cada manobra no livro (a nota abaixo cita números diferentes em dois casos: confirmar com o mestre).
92. Manobras no Status (20/12/2026): **Hipervelocidade** (Físico 4 e Agilidade 4, 2 PE ao ligar e 2 por turno, +1 Agilidade e Velocidade +5; desligar ou ficar sem PE dá recarga 7), **Instinto Automático** (Intelecto 4 e Agilidade 4, 2 PE: até a próxima vez de quem usou, todo golpe que acertaria vira "anulado", menos acerto garantido; depois, recarga 14), **Passos Fantasma** (Agilidade 4, 4 PE, recarga 6: o primeiro que atacar fica Confuso 2 turnos; se o aparelho de quem ataca não lê a ficha do alvo, só o gasto acontece) e **Dash** (Agilidade 4, 4 PE, recarga 6: Agilidade DT 15 e, passando, 2d10 + Agilidade metros a mais no limite de deslocamento da rodada). Usar manobra é ação completa (livro, "fazer uma Manobra"). Os outros usos de Super Salto e Saltos no Ar (subir em terreno, se locomover pelo ar) ficam com o mestre.
93. Manobra no golpe (20/12/2026): escolhida no cartão Golpe ou no Agir com, junto do Fortificar ("Manobra no próximo golpe"), vale pro soco, a arma ou o golpe marcial seguinte, é ação completa, gasta o PE e sai depois. **Decepar** (Físico 3, 5 PE): a DT pra acertar é 18 e o alvo fica Sangrando até estancar (perder o membro é narração). **Golpe de Repulsão** (Físico 4, 3 PE): lança 1d6 + Físico metros. **Golpe Incapacitador** (Físico 4, 3 PE): Lento (Velocidade −2) por 4 turnos. **Golpe de Atordoamento** (Físico 5, 3 PE): +metade do dano e Inconsciente 2 turnos em quem é de grau abaixo, ou no crítico. **Impacto Sísmico** (Físico 5, 4 PE): o golpe pega todo mundo a Físico metros de quem bate. **Arremesso Brutal** (Físico 5, 4 PE): o dano é Físico × 3 (os metros) e lança essa distância. **Decapitar** (Físico 5, 8 PE, arma branca, alvo Imobilizado, Paralisado, Congelado, Agarrado ou Inconsciente, ou quem ataca Oculto ou Invisível): Intelecto DT 18 e Físico DT 20; passou nos dois, acerta sem reação e o dano é o PV que o alvo tem; passou em um, golpe comum; nenhum, não sai. **SpeedBlitz** (Físico 5 e Agilidade 5, 12 PE, uma vez por combate): Agilidade DT 18; passou, o golpe é ataque de oportunidade (sem reação, crítico se acertar); a corrida até o alvo é arrastar a peça. Fast Casting (Grau Especial e Liberação 7) fica com o mestre.
94. Imbuir (20/12/2026): com arma amaldiçoada na Bolsa aparece o controle "Imbuir" (0, 9 ou 18 PEA, `d.combate.imbuir`): +1 no acerto da arma amaldiçoada a cada 9, pago a cada golpe com ela, como o Fortificar. Não junta com o Fortificar: com os dois, vale o Fortificar. A versão de energia positiva (dobro em maldição) e o voto do Hospedeiro ficam com o mestre.
95. Reflexão Pré-Morte (20/12/2026): Humano e Shimuriano (não Restrição) caídos com o PV a 0 rolam sozinhos no começo de cada vez, até 3 vezes, Intelecto DT 18: passou, volta com o PV cheio. Depois de usada (passando ou não nas 3), fica marcada (`d.reflexao`) e o próximo PV a 0 avisa "já usou a Reflexão Pré-Morte: morte". Dano de 60 ou mais de uma vez já avisava morte (item 34). Reanimar com primeiros socorros ou Energia Reversa de outro é o Curar de sempre.
96. Condições que faltavam (20/12/2026, mesmo pedido): **Alucinado**, **Sufocando**, **Sem braço** (−3 no Físico), **Sem perna** (Velocidade pela metade, pra cima, depois dos outros descontos) e **Selado** (não anda, não age, não reage) entram na lista. Teste no começo da vez, rolado sozinho a partir da rodada depois de entrar: **Confuso** (Intelecto DT 14; falhou, o 1d6 sai junto: 1 ou 2 ataca um aliado, 3 ou 4 não faz nada, 5 ou 6 ataca o inimigo mais perto), **Alucinado** (Intelecto DT 15; falhou, o mestre decide o que faz de errado) e **Sufocando** (Físico DT 12, +2 a cada teste, `condT.sufocando.k`; a 3ª falha, `condT.sufocando.f`, deixa Inconsciente). Quem obedece o resultado do 1d6 é o jogador (o site não ataca sozinho). **Molhado**: golpe com efeito de fogo tira metade, de raio ou gelo +50% (pelo tema do efeito, o mesmo do mapa), e o dano por turno de Queimando e Eletrificado também; Congelado em quem está Molhado dura o dobro. Roupa de metal no Eletrificado e o rastro do Molhado ficam com o mestre.
