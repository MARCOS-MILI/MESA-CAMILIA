/* Dados do Camellia RPG 2ª edição (v2.1), de Gabriel Martins Ferreira Marques.
   Aqui só ficam números e resumos curtos pra ficha calcular. A regra completa está no livro. */
(function (g) {
  'use strict';

  var ATRIBUTOS = [
    { id: 'jujutsu', nome: 'Jujutsu', curto: 'JUJ', bonus: '+6 PEA' },
    { id: 'fisico', nome: 'Físico', curto: 'FÍS', bonus: '+8 PV' },
    { id: 'agilidade', nome: 'Agilidade', curto: 'AGI', bonus: '+1 PE e +1 velocidade' },
    { id: 'intelecto', nome: 'Intelecto', curto: 'INT', bonus: '+2 PE' },
    { id: 'carisma', nome: 'Carisma', curto: 'CAR', bonus: '+2 PE' }
  ];

  /* base: [PV, PEA, PE]. grau: por grau, fixo + atributo. tipos: a Maldição tira base e grau da classificação (d.malTipo). */
  var ESPECIES = {
    humano: { nome: 'Humano', base: [12, 16, 5], grau: { pv: [12, 'fisico'], pea: [12, 'jujutsu'], pe: [2, 'intelecto'] }, limites: {}, resumo: 'Espécie padrão, sem bônus nem restrição.' },
    mestico: { nome: 'Mestiço', base: [12, 20, 5], grau: { pv: [10, 'fisico'], pea: [12, 'jujutsu'], pe: [2, 'agilidade'] }, limites: { fisico: 5, agilidade: 5 }, semEAR: true, resumo: 'Limite 5 em Físico e Agilidade. Sem Energia Reversa (tem regeneração própria com Liberação 5). Sangue venenoso: 2d10 por turno, 4 turnos. Recebe 1,5x de reversão de feitiço.' },
    shimuriano: { nome: 'Shimuriano', base: [10, 20, 5], grau: { pv: [10, 'fisico'], pea: [12, 'jujutsu'], pe: [3, 'intelecto'] }, limites: { jujutsu: 5, intelecto: 5 }, resumo: 'Limite 5 em Jujutsu e Intelecto. Terceiro olho: saber algo com Intelecto DT 18, ou o "tudo ou nada" contra alguém do mesmo grau ou menor.' },
    corpo: { nome: 'Corpo Amaldiçoado Autoconsciente', base: [0, 16, 5], grau: { pv: [0, 'fisico'], pea: [12, 'jujutsu'], pe: [2, 'agilidade'] }, limites: { jujutsu: 3, fisico: 5, agilidade: 5, intelecto: 5, carisma: 5 }, semPV: true, nucleos: true, semPec: true, resumo: 'Não tem PV. Jujutsu até 3, o resto até 5. Não tem peculiaridade. Com 1 núcleo, +2 PA. Trocar de núcleo gasta uma ação principal; só morre quando todos os núcleos caem.' },
    maldicao: { nome: 'Maldição', base: [0, 0, 0], grau: { pv: [0, 'fisico'], pea: [0, 'jujutsu'], pe: [0, 'intelecto'] }, limites: { jujutsu: 0, fisico: 0, agilidade: 0, intelecto: 0, carisma: 0 }, maldicao: true, semEAR: true, livreDoMinimo: true, tipos: {
      vingativo: { nome: 'Espírito Vingativo', base: [12, 12, 5], grau: { pv: [12, 'fisico'], pea: [12, 'jujutsu'], pe: [2, 'intelecto'] } },
      desastre: { nome: 'Imaginário: Desastre Natural', base: [10, 24, 6], grau: { pv: [10, 'fisico'], pea: [14, 'jujutsu'], pe: [1, 'agilidade'] } },
      nominal: { nome: 'Imaginário: Nominal', base: [12, 10, 4], grau: { pv: [12, 'fisico'], pea: [8, 'jujutsu'], pe: [1, 'agilidade'] } },
      folclorico: { nome: 'Imaginário: Folclórico', base: [12, 22, 5], grau: { pv: [10, 'fisico'], pea: [10, 'jujutsu'], pe: [2, 'intelecto'] } },
      divino: { nome: 'Imaginário: Divino', base: [20, 22, 6], grau: { pv: [8, 'fisico'], pea: [14, 'jujutsu'], pe: [2, 'intelecto'] } },
      doenca: { nome: 'Doença Específica', base: [12, 20, 4], grau: { pv: [8, 'fisico'], pea: [12, 'jujutsu'], pe: [3, 'intelecto'] } },
      indefinida: { nome: 'Indefinida', base: [8, 12, 3], grau: { pv: [10, 'fisico'], pea: [10, 'jujutsu'], pe: [0, 'agilidade'] } }
    }, resumo: 'Sem limite de atributo. Graus próprios, sem semi-grau. Sem Energia Reversa: troca PEA por PV como ação principal. Pode gastar o PEA até zero, mas com PEA zerado é destruída. Reversão de feitiço dá o dobro nela.' }
  };

  /* pm e pa já acumulados. passo: quanto vale no bônus de grau. cheio: grau inteiro (não é semi).
     nivel: posição na escala dos feiticeiros, pra comparar requisitos (Grau 1 = 5, Especial = 6). */
  var GRAUS = [
    { id: 'g4', nome: 'Grau 4', pm: 1, pa: 5, nivel: 0, cheio: true },
    { id: 'g3', nome: 'Grau 3', pm: 3, pa: 5, nivel: 1, cheio: true },
    { id: 's2', nome: 'Semi-Grau 2', pm: 5, pa: 6, nivel: 2, semInata: true },
    { id: 'g2', nome: 'Grau 2', pm: 7, pa: 6, nivel: 3, cheio: true },
    { id: 's1', nome: 'Semi-Grau 1', pm: 9, pa: 7, nivel: 4, semInata: true },
    { id: 'g1', nome: 'Grau 1', pm: 12, pa: 7, nivel: 5, cheio: true },
    { id: 'esp', nome: 'Grau Especial', pm: 15, pa: 8, nivel: 6, cheio: true, semInata: true }
  ];
  var GRAUS_MALDICAO = [
    { id: 'g4', nome: 'Grau 4', pm: 1, pa: 5, nivel: 0, cheio: true },
    { id: 'g3', nome: 'Grau 3', pm: 2, pa: 6, nivel: 1, cheio: true },
    { id: 'g2', nome: 'Grau 2', pm: 3, pa: 7, nivel: 3, cheio: true },
    { id: 'g1', nome: 'Grau 1', pm: 5, pa: 8, nivel: 5, cheio: true },
    { id: 'esp', nome: 'Especial', pm: 9, pa: 9, nivel: 6, cheio: true },
    { id: 'esp2', nome: 'Especial 2', pm: 10, pa: 10, nivel: 6, cheio: true },
    { id: 'esp3', nome: 'Especial 3', pm: 12, pa: 10, nivel: 6, cheio: true },
    { id: 'esp4', nome: 'Especial 4', pm: 15, pa: 11, nivel: 6, cheio: true }
  ];

  /* arma amaldiçoada: bônus de dano pelo grau da arma (livro, p. 115). nivel na mesma escala dos graus.
     semi: arma comum carregada por muito tempo (fere maldição, sem bônus). esp: desperta uma habilidade (o mestre escreve). */
  var AMALD = [
    { id: 'semi', nome: 'Semi-amaldiçoada', curto: 'Semi', nivel: -1, dado: '' },
    { id: 'g4', nome: 'Grau 4', curto: 'G4', nivel: 0, dado: '1d2' },
    { id: 'g3', nome: 'Grau 3', curto: 'G3', nivel: 1, dado: '1d4' },
    { id: 's2', nome: 'Semi-Grau 2', curto: 'SG2', nivel: 2, dado: '1d6' },
    { id: 'g2', nome: 'Grau 2', curto: 'G2', nivel: 3, dado: '1d8' },
    { id: 's1', nome: 'Semi-Grau 1', curto: 'SG1', nivel: 4, dado: '1d10' },
    { id: 'g1', nome: 'Grau 1', curto: 'G1', nivel: 5, dado: '2d8' },
    { id: 'esp', nome: 'Grau Especial', curto: 'Esp', nivel: 6, dado: '', habilidade: true }
  ];

  /* zera: atributos que ficam em 0. limites: troca o limite (0 = sem limite). semEAR: não aprende Energia Reversa.
     soHumano: só Humano pode ter. semMaestria: zero em todas as maestrias, Liberação inclusive. */
  var PECULIARIDADES = {
    nenhuma: { nome: 'Nenhuma', resumo: '' },
    gemeo: { nome: 'Gêmeo', gemeo: true, resumo: '-1 PA (+2 se o gêmeo morreu). PEA é a média dos dois, arredondada pra cima. Gêmeo morto: PEA dobra.' },
    rac: { nome: 'Restrição Amaldiçoada Completa', soHumano: true, zera: ['jujutsu'], limites: { fisico: 0, agilidade: 0 }, semEAR: true, restricao: true, semMaestria: true, resumo: 'PEA 0, Jujutsu 0, sem maestria. +1 PA por grau cheio. Sem limite em Físico e Agilidade.' },
    rai: { nome: 'Restrição Amaldiçoada Inativa', soHumano: true, semMaestria: true, gemeo: true, bonus: { fisico: 1, agilidade: 1 }, limites: { fisico: 5, agilidade: 5 }, semEAR: true, restricao: true, resumo: '+1 em Físico e Agilidade (limite 5). PEA é metade do PEA do gêmeo.' },
    rf: { nome: 'Restrição Física', soHumano: true, zera: ['fisico', 'agilidade'], limites: { jujutsu: 0, intelecto: 0 }, semEAR: true, restricao: true, resumo: 'Físico 0, Agilidade 0 e 1 PV. +2 PA por grau. Sem limite em Jujutsu e Intelecto.' },
    seminata: { nome: 'Sem Técnica Inata', soHumano: true, limites: { jujutsu: 3, fisico: 6 }, resumo: '+2 PA. Jujutsu até 3, Físico até 6. +1 PM no Semi-Grau 2, no Semi-Grau 1 e no Especial.' },
    absurdo: { nome: 'Absurdo', soHumano: true, semMaestria: true, zera: ['jujutsu'], resumo: 'Jujutsu 0, sem maestria. Fica só com o PEA base da espécie. Com arma amaldiçoada, acerto em maldição ou feiticeiro é crítico.' },
    mundano: { nome: 'Mundano', soHumano: true, semMaestria: true, zera: ['jujutsu'], fixos: true, resumo: 'Só Humano. Todos os atributos em 1, Jujutsu 0, sem maestria.' },
    seisolhos: { nome: 'Seis Olhos', resumo: '+40 PEA. Liberação começa em 2. Custos de PEA pela metade. Gasta 1 PE por turno com os olhos descobertos (a venda evita).' }
  };

  /* níveis de maestria. req: nível mínimo de grau (escala dos feiticeiros) e outras exigências. */
  var MAESTRIAS = [
    { id: 'liberacao', nome: 'Liberação de Energia', kanji: '解', niveis: [
      { t: 'Manipular energia amaldiçoada' },
      { t: 'Punho Divergente' },
      { t: 'Propriedade de Aura' },
      { t: 'Liberação Máxima' },
      { t: 'Domina a Energia Reversa (se tiver)' },
      { t: 'Técnica Máxima', grau: 5 },
      { t: 'Fast Casting', grau: 6, jujutsu: 5 }
    ] },
    { id: 'antidominio', nome: 'Anti-Domínio', kanji: '簡', niveis: [
      { t: 'Domínio Simples' },
      { t: 'Domínio Simples: Saque Rápido' },
      { t: 'Nova técnica anti-domínio' },
      { t: 'Domínio Simples: Lua Nebulosa' },
      { t: 'Saque Rápido: Luar da Noite' },
      { t: 'Nova técnica anti-domínio' },
      { t: 'Saque Rápido no potencial máximo' }
    ] },
    { id: 'barreiras', nome: 'Barreiras', kanji: '帳', niveis: [
      { t: 'Barreira Simples' },
      { t: 'Cortina' },
      { t: 'Expansão de Domínio incompleta', grau: 4 },
      { t: 'Expansão de Domínio completa', grau: 6 },
      { t: 'Barreira Vazia' },
      { t: 'Barreira Pura' }
    ] },
    { id: 'shikigami', nome: 'Shikigamis', kanji: '式', niveis: [
      { t: 'Criar shikigami simples [1]' },
      { t: 'Evoluir pra complexo [1]' },
      { t: 'Criar shikigami simples [2]', grau: 3 },
      { t: 'Evoluir pra complexo [2]', grau: 3 },
      { t: 'Evoluir pra massivo [1 ou 2]', grau: 5 },
      { t: 'Evoluir pra massivo [1 ou 2]', grau: 6 }
    ] }
  ];

  /* Condições do livro (p. 52) e três do site (Agarrado, Anulado, Lento). trava: o que impede (mover, agir, reagir, tec).
     dt0: Velocidade 0, acerto nele é automático. maisDado: dano nele +1 dado. maisDano: dado extra em quem acerta.
     vel: muda a Velocidade (que é a DT pra acertar). teste: bônus ou penalidade nos testes ({todos} ou por atributo).
     agi20: teste de Agilidade (Desviar) contra DT 20 fixa. dano: rola sozinho no começo da vez de quem está com ela.
     soltar: atributo do teste pra sair (dtSoltar: DT fixa; sem ela, a DT de quem prendeu ou 12). sair: nome do botão.
     levantar: sai gastando uma ação, sem teste. site: não está no livro. velMeio: Velocidade pela metade.
     inicio: teste no começo da vez ({at, dt, sobe: +DT a cada teste, falhas: quantas viram Inconsciente, d6: falhou, o 1d6 diz o que faz}). */
  var CONDICOES = [
    { id: 'imobilizado', nome: 'Imobilizado', trava: { mover: true, agir: true, reagir: true }, dt0: true, maisDado: true, soltar: 'fisico' },
    { id: 'congelado', nome: 'Congelado', trava: { mover: true, agir: true, reagir: true }, dt0: true, maisDano: '1d10', soltar: 'fisico', dtSoltar: 16 },
    { id: 'paralisado', nome: 'Paralisado', trava: { mover: true, agir: true, reagir: true }, dt0: true, maisDado: true },
    { id: 'agarrado', nome: 'Agarrado', trava: { mover: true }, soltar: 'fisico', site: true },
    { id: 'anulado', nome: 'Anulado', trava: { tec: true }, site: true },
    { id: 'atordoado', nome: 'Atordoado', vel: -4, agi20: true },
    { id: 'caido', nome: 'Derrubado', vel: -3, levantar: true },
    { id: 'confuso', nome: 'Confuso', vel: -2, inicio: { at: 'intelecto', dt: 14, d6: true } },
    { id: 'alucinado', nome: 'Alucinado', inicio: { at: 'intelecto', dt: 15 } },
    { id: 'sufocando', nome: 'Sufocando', inicio: { at: 'fisico', dt: 12, sobe: 2, falhas: 3 } },
    { id: 'lento', nome: 'Lento', vel: -2, site: true },
    { id: 'amedrontado', nome: 'Amedrontado', teste: { todos: -1 } },
    { id: 'cego', nome: 'Cego', teste: { intelecto: -2 } },
    { id: 'envenenado', nome: 'Envenenado', dano: '2d6', teste: { fisico: -2 } },
    { id: 'sangrando', nome: 'Sangrando', dano: '2d6', soltar: 'intelecto', dtSoltar: 16, sair: 'Estabilizar' },
    { id: 'queimando', nome: 'Queimando', dano: '2d6' },
    { id: 'eletrificado', nome: 'Eletrificado', dano: '2d8' },
    { id: 'molhado', nome: 'Molhado' },
    { id: 'surdo', nome: 'Surdo' },
    { id: 'oculto', nome: 'Oculto' },
    { id: 'invisivel', nome: 'Invisível', vel: 4 },
    { id: 'sembraco', nome: 'Sem braço', teste: { fisico: -3 } },
    { id: 'semperna', nome: 'Sem perna', velMeio: true },
    { id: 'selado', nome: 'Selado', trava: { mover: true, agir: true, reagir: true } },
    { id: 'inconsciente', nome: 'Inconsciente', trava: { mover: true, agir: true, reagir: true }, vel: -4 },
    { id: 'desmaiado', nome: 'Desmaiado', auto: true, trava: { mover: true, agir: true, reagir: true }, vel: -4 },
    { id: 'premorte', nome: 'Pré-Morte', auto: true, trava: { mover: true, agir: true, reagir: true }, vel: -4 }
  ];

  /* ações físicas: acerto com Físico contra a DT do alvo; se acertar (e ele não desviar nem bloquear), acontece o efeito */
  var FISICAS = [
    { id: 'empurrar', nome: 'Empurrar', txt: 'Joga o alvo 1 quadrado pra trás, mais 1 a cada 5 acima da DT (até 4).' },
    { id: 'agarrar', nome: 'Agarrar', cond: 'agarrado', txt: 'O alvo fica Agarrado: não sai do lugar até se soltar com Físico.' },
    { id: 'derrubar', nome: 'Derrubar', cond: 'caido', condT: 0, txt: 'O alvo fica Derrubado (Velocidade −3) até gastar uma ação pra se levantar.' }
  ];

  /* golpe de Arte Marcial (Técnica de Combate do livro): efeitos e limitações. max = quantas vezes dá pra marcar no site */
  var MARCIAL_EF = [
    { id: 'dano', nome: 'Dano Direto', max: 6, txt: 'Físico d4 desarmado ou o dano da arma; +2 a cada vez a mais' },
    { id: 'multi', nome: 'Múltiplos Golpes', max: 4, txt: 'mais um golpe de dano, com -4 no acerto (acumula)' },
    { id: 'repos', nome: 'Reposicionar', max: 5, txt: 'empurra o alvo 2 m (+2 m cada vez)' },
    { id: 'quebra', nome: 'Quebra de Guarda', max: 1, txt: '-2 no acerto; se acertar, o alvo não reage' },
    { id: 'derrubar', nome: 'Derrubar', max: 1, txt: 'alvo Derrubado' },
    { id: 'romper', nome: 'Romper', max: 1, txt: 'alvo Sangrando' },
    { id: 'desorientar', nome: 'Desorientar', max: 1, txt: 'alvo Cego' },
    { id: 'confusao', nome: 'Confusão', max: 1, txt: 'alvo Confuso' },
    { id: 'imobilizar', nome: 'Imobilizar', max: 1, txt: 'alvo Imobilizado, e você também' },
    { id: 'area', nome: 'Múltiplos Alvos', max: 1, txt: 'pega todos colados em você' },
    { id: 'duracao', nome: 'Aumentar Duração', max: 5, txt: '+1 turno nos efeitos' },
    { id: 'melhoria', nome: 'Melhoria Física', max: 3, txt: '+1 em Físico, Agilidade ou Velocidade (o mestre marca)' },
    { id: 'desarmar', nome: 'Desarmar', max: 3, txt: 'o alvo solta um item (o mestre tira)' },
    { id: 'contra', nome: 'Contra-ataque', max: 1, txt: 'pode usar como reação ativa' },
    { id: 'oculto', nome: 'Ocultar-se', max: 1, txt: 'termina Oculto' },
    { id: 'final', nome: 'Potencial Finalizador', max: 1, txt: 'no 20 natural, pode finalizar alvo do mesmo grau ou menor' }
  ];
  var MARCIAL_LIM = [
    { id: 'exaustao', nome: 'Exaustão', max: 5, txt: '2 PE por uso (+1 cada vez)' },
    { id: 'recarga', nome: 'Tempo de Recarga', max: 5, txt: '2 turnos sem usar (+2 cada vez)' },
    { id: 'imprecisao', nome: 'Imprecisão', max: 5, txt: 'no 1d6, 1 falha (1-2, 1-3...)' },
    { id: 'preparacao', nome: 'Preparação', max: 3, txt: 'só sai no fim do seu turno seguinte' },
    { id: 'risco', nome: 'Risco', max: 1, txt: 'se errar, o alvo age contra você' },
    { id: 'dependencia', nome: 'Dependência', max: 1, txt: 'precisa de arma, objeto ou lugar' },
    { id: 'alvo', nome: 'Alvo Específico', max: 1, txt: 'só num tipo de alvo' },
    { id: 'uso', nome: 'Uso Limitado', max: 1, txt: 'uma vez por combate' }
  ];

  var LIMITACOES = [
    { id: 'custo', nome: 'Custo de energia', efeito: '+4 PEA, depois +2' },
    { id: 'exaustao', nome: 'Exaustão', efeito: '+2 PE, depois +1' },
    { id: 'drenagem', nome: 'Drenagem', efeito: '2 PEA por turno, depois +1' },
    { id: 'recarga', nome: 'Recarga', efeito: '2 turnos, depois +1' },
    { id: 'concentracao', nome: 'Concentração', efeito: 'solta 1 turno depois, +1 cada' },
    { id: 'imprecisao', nome: 'Imprecisão', efeito: '1d6: falha no 1, depois 1-2...' },
    { id: 'outras', nome: 'Outras', efeito: 'Personalizada, Instável, Dependência...' }
  ];

  var SHIKIGAMI = {
    estagios: ['Simples', 'Complexo', 'Massivo'],
    invocarPEA: [6, 10, 16],
    invocarPE: [2, 2, 4],
    acoes: [1, 2, 3],
    /* nível de maestria pedido: [shikigami 1, shikigami 2] por estágio */
    maestria: [[1, 3], [2, 4], [5, 6]]
  };

  var MECHA = {
    limites: [5, 8, 10],
    altura: [3, 5, 10],
    resistencia: [8, 14, 20],
    armas: [
      { id: 'repulsora', nome: 'Repulsora' },
      { id: 'municao', nome: 'Munição' },
      { id: 'corpo', nome: 'Corpo a corpo' },
      { id: 'longa', nome: 'Longa distância' }
    ]
  };

  /* Propriedade de Aura (Liberação 3, 1 PM): característica da energia que vale nos golpes. fx = efeito no mapa */
  var AURAS = [
    { id: 'eletrica', nome: 'Elétrica', fx: 'raio' },
    { id: 'aspera', nome: 'Áspera', fx: 'corte' },
    { id: 'densa', nome: 'Densa', fx: 'impacto' },
    { id: 'explosiva', nome: 'Explosiva', fx: 'fogo' },
    { id: 'outra', nome: 'Outra', fx: 'energia' }
  ];

  g.DADOS = {
    ATRIBUTOS: ATRIBUTOS, ESPECIES: ESPECIES, GRAUS: GRAUS, GRAUS_MALDICAO: GRAUS_MALDICAO,
    PECULIARIDADES: PECULIARIDADES, MAESTRIAS: MAESTRIAS, CONDICOES: CONDICOES, FISICAS: FISICAS, LIMITACOES: LIMITACOES, MARCIAL_EF: MARCIAL_EF, MARCIAL_LIM: MARCIAL_LIM,
    SHIKIGAMI: SHIKIGAMI, MECHA: MECHA, AMALD: AMALD, AURAS: AURAS,
    LIMITE_NATURAL: 4, TROCA: { pv: 10, pea: 10, pe: 2 }
  };
})(typeof window !== 'undefined' ? window : globalThis);
