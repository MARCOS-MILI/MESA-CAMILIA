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

  /* base: [PV, PEA, PE]. grau: por grau, fixo + atributo. conferir: números que ainda não vieram do livro. */
  var ESPECIES = {
    humano: { nome: 'Humano', base: [12, 16, 5], grau: { pv: [12, 'fisico'], pea: [12, 'jujutsu'], pe: [2, 'intelecto'] }, limites: {}, resumo: 'Espécie padrão, sem bônus nem restrição.' },
    mestico: { nome: 'Mestiço', base: [12, 20, 5], grau: { pv: [10, 'fisico'], pea: [12, 'jujutsu'], pe: [2, 'agilidade'] }, limites: { fisico: 5, agilidade: 5 }, semEAR: true, resumo: 'Limite 5 em Físico e Agilidade. Sem Energia Reversa (tem regeneração própria com Liberação 5). Sangue venenoso: 2d10 por turno, 4 turnos. Recebe 1,5x de reversão de feitiço.' },
    shimuriano: { nome: 'Shimuriano', base: [10, 20, 5], grau: { pv: [10, 'fisico'], pea: [12, 'jujutsu'], pe: [3, 'intelecto'] }, limites: { jujutsu: 5, intelecto: 5 }, resumo: 'Limite 5 em Jujutsu e Intelecto. Terceiro olho: saber algo com Intelecto DT 18, ou o "tudo ou nada" contra alguém do mesmo grau ou menor.' },
    corpo: { nome: 'Corpo Amaldiçoado Autoconsciente', base: [0, 0, 0], grau: { pv: [0, 'fisico'], pea: [0, 'jujutsu'], pe: [0, 'intelecto'] }, limites: {}, semPV: true, nucleos: true, conferir: true, resumo: 'Não tem PV. Com 1 núcleo, ganha +2 PA.' },
    maldicao: { nome: 'Maldição', base: [0, 0, 0], grau: { pv: [0, 'fisico'], pea: [0, 'jujutsu'], pe: [0, 'intelecto'] }, limites: {}, maldicao: true, semEAR: true, livreDoMinimo: true, conferir: true, resumo: 'Graus próprios, sem semi-grau. Sem Energia Reversa. Pode gastar o PEA até zero.' }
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

  /* zera: atributos que ficam em 0. limites: troca o limite (0 = sem limite). semEAR: não aprende Energia Reversa. */
  var PECULIARIDADES = {
    nenhuma: { nome: 'Nenhuma', resumo: '' },
    gemeo: { nome: 'Gêmeo', gemeo: true, resumo: '-1 PA (+2 se o gêmeo morreu). PEA é a média dos dois, arredondada pra cima. Gêmeo morto: PEA dobra.' },
    rac: { nome: 'Restrição Amaldiçoada Completa', zera: ['jujutsu'], limites: { fisico: 0, agilidade: 0 }, semEAR: true, restricao: true, semMaestria: true, resumo: 'PEA 0, Jujutsu 0, sem maestria. +1 PA por grau cheio. Sem limite em Físico e Agilidade.' },
    rai: { nome: 'Restrição Amaldiçoada Inativa', gemeo: true, bonus: { fisico: 1, agilidade: 1 }, limites: { fisico: 5, agilidade: 5 }, semEAR: true, restricao: true, resumo: '+1 em Físico e Agilidade (limite 5). PEA é metade do PEA do gêmeo.' },
    rf: { nome: 'Restrição Física', zera: ['fisico', 'agilidade'], limites: { jujutsu: 0, intelecto: 0 }, semEAR: true, restricao: true, resumo: 'Físico 0, Agilidade 0 e 1 PV. +2 PA por grau. Sem limite em Jujutsu e Intelecto.' },
    seminata: { nome: 'Sem Técnica Inata', limites: { jujutsu: 3, fisico: 6 }, resumo: '+2 PA. Jujutsu até 3, Físico até 6. +1 PM no Semi-Grau 2, no Semi-Grau 1 e no Especial.' },
    absurdo: { nome: 'Absurdo', zera: ['jujutsu'], resumo: 'Jujutsu 0. Fica só com o PEA base da espécie.' },
    mundano: { nome: 'Mundano', zera: ['jujutsu'], fixos: true, resumo: 'Só Humano. Todos os atributos em 1, Jujutsu 0.' },
    seisolhos: { nome: 'Seis Olhos', resumo: '+40 PEA. Liberação começa em 2. Custos de PEA pela metade.' }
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

  /* trava: o que a condição impede de verdade no site (mover a peça, agir, reagir). dt0: acerto nele é automático; maisDado: dano nele +1 dado */
  var CONDICOES = [
    { id: 'imobilizado', nome: 'Imobilizado', trava: { mover: true, agir: true, reagir: true }, dt0: true, maisDado: true, soltar: 'fisico' },
    { id: 'agarrado', nome: 'Agarrado', trava: { mover: true }, soltar: 'fisico' },
    { id: 'anulado', nome: 'Anulado', trava: { tec: true } },
    { id: 'atordoado', nome: 'Atordoado' },
    { id: 'caido', nome: 'Caído' },
    { id: 'cego', nome: 'Cego' },
    { id: 'envenenado', nome: 'Envenenado' },
    { id: 'sangrando', nome: 'Sangrando' },
    { id: 'queimando', nome: 'Queimando' },
    { id: 'amedrontado', nome: 'Amedrontado' },
    { id: 'lento', nome: 'Lento' },
    { id: 'desmaiado', nome: 'Desmaiado', auto: true, trava: { mover: true, agir: true, reagir: true } },
    { id: 'premorte', nome: 'Pré-Morte', auto: true }
  ];

  /* ações físicas: acerto com Físico contra a DT do alvo; se acertar (e ele não desviar nem bloquear), acontece o efeito */
  var FISICAS = [
    { id: 'empurrar', nome: 'Empurrar', txt: 'Joga o alvo 1 quadrado pra trás, mais 1 a cada 5 acima da DT (até 4).' },
    { id: 'agarrar', nome: 'Agarrar', cond: 'agarrado', txt: 'O alvo fica Agarrado: não sai do lugar até se soltar com Físico.' },
    { id: 'derrubar', nome: 'Derrubar', cond: 'caido', condT: 1, txt: 'O alvo fica Caído por 1 turno.' }
  ];

  var LIMITACOES = [
    { id: 'custo', nome: 'Custo de energia', efeito: '+4 PEA, depois +2' },
    { id: 'exaustao', nome: 'Exaustão', efeito: '+2 PE, depois +1' },
    { id: 'drenagem', nome: 'Drenagem', efeito: '2 PEA por turno, depois +1' },
    { id: 'recarga', nome: 'Recarga', efeito: '2 turnos, depois +1' },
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

  g.DADOS = {
    ATRIBUTOS: ATRIBUTOS, ESPECIES: ESPECIES, GRAUS: GRAUS, GRAUS_MALDICAO: GRAUS_MALDICAO,
    PECULIARIDADES: PECULIARIDADES, MAESTRIAS: MAESTRIAS, CONDICOES: CONDICOES, FISICAS: FISICAS, LIMITACOES: LIMITACOES,
    SHIKIGAMI: SHIKIGAMI, MECHA: MECHA,
    LIMITE_NATURAL: 4, TROCA: { pv: 10, pea: 10, pe: 2 }
  };
})(typeof window !== 'undefined' ? window : globalThis);
