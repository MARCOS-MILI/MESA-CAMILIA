/* Catálogo base da loja. Armas, munição e explosivos com os números do livro (dano, crítico, alcance, espaço).
   O preço é do site, pensado no salário de 17.000¥ por mês do Grau 3 desta mesa. O mestre muda tudo na loja
   (o que ele muda fica em mesa/loja.itens e vale por cima daqui).
   Campos: cat (leve, media, pesada, fogo, municao, explosivo, outro), dado (o que rola), livro (o dano como está no livro,
   quando não dá pra rolar igual), tipo (Ct corte, Pf perfuração, Cn contusão), crit, alcance (m, 0 = corpo a corpo), espaco,
   pesada, branca (soma Físico no dano), cap (balas no pente), area (m), grau (já vem amaldiçoado), amald (vende versão amaldiçoada),
   bagagem (espaços a mais na bagagem), preco (¥), texto. */
(function (g) {
  'use strict';

  /* [id, nome, dado, tipo, crit, alcance, espaco, preco, extra] */
  var LEVES = [
    ['faca', 'Faca', '2d4', 'Ct', '10', 0, 1, 1500],
    ['adaga', 'Adaga', '2d4+2', 'Ct', '12', 0, 1, 2500],
    ['punhal', 'Punhal', '2d6', 'Pf', '14', 0, 1, 2500],
    ['espada-curta', 'Espada curta', '2d6', 'Ct', '14', 0, 1, 3500],
    ['kris', 'Kris', '2d6+2', 'Ct', '16', 0, 1, 4500],
    ['bastao-curto', 'Bastão curto', '2d4+2d2', 'Cn', '14', 0, 1, 1500],
    ['shuriken', 'Shuriken (3)', '2d4+1', 'Pf', '12', 4, 1, 1500, { texto: 'Pacote com 3. Arremesso.' }],
    ['cimitarra-curta', 'Cimitarra curta', '2d4+2', 'Ct', '+4', 0, 1, 3000],
    ['machete', 'Machete', '2d6+2', 'Ct', '16', 0, 1, 3000],
    ['clava', 'Clava', '3d4+2', 'Cn', '16', 0, 1, 1500],
    ['estilingue', 'Estilingue', '2d4+2', 'Cn', '12', 6, 1, 800, { branca: false }],
    ['martelo', 'Martelo', '2d6', 'Cn', '14', 0, 1, 1200],
    ['kunai', 'Kunai (5)', '2d4+2', 'Pf', '12', 4, 1, 3000, { texto: 'Pacote com 5. Arremesso.' }],
    ['espada-reta-curta', 'Espada reta curta', '2d6+1', 'Ct', '16', 0, 1, 4000],
    ['tonfa', 'Tonfa', '2d6+1', 'Cn', '+4', 0, 1, 2500],
    ['karambit', 'Karambit', '2d6+3', 'Ct', '18', 0, 1, 5000],
    ['chakram', 'Chakram', '2d10', 'Ct', '22', 4, 1, 7000, { texto: 'Corpo a corpo ou arremesso até 4 m.' }],
    ['bastao-retratil', 'Bastão retrátil', '2d6+1', 'Cn', '16', 0, 1, 3000],
    ['soco-ingles', 'Soco inglês', '2d6', 'Cn', '+4', 0, 1, 1500],
    ['canivete-tatico', 'Canivete tático', '3d6', 'Ct', '20', 0, 1, 6000],
    ['sgian-dubh', 'Sgian-dubh', '2d6+1', 'Pf', '+4', 0, 1, 3500],
    ['espeto-de-caca', 'Espeto de caça', '2d6+4', 'Pf', '18', 0, 1, 5000],
    ['picareta-pequena', 'Picareta pequena', '2d4+2', 'Pf', '12', 0, 1, 2000],
    ['senbon', 'Senbon (10)', '1d4', 'Pf', '6', 6, 1, 1000, { texto: 'Agulhas de combate, pacote com 10. Arremesso.' }]
  ];
  var MEDIAS = [
    ['espada-longa', 'Espada longa', '2d8+4', 'Ct', '+4', 0, 1, 9000],
    ['machado-de-guerra', 'Machado de guerra', '4d4', 'Ct', '+6', 0, 1, 6000],
    ['maca', 'Maça', '2d8+6', 'Pf', '30', 0, 1, 10000],
    ['cimitarra', 'Cimitarra', '4d8', 'Ct', '+4', 0, 1, 12000, { livro: '2d8x2' }],
    ['alabarda', 'Alabarda', '2d10+2', 'Pf', '+6', 0, 2, 9000, { texto: 'Alcança 1,5 m.' }],
    ['lanca', 'Lança', '2d8+1d4', 'Pf', '+4', 0, 2, 6000, { texto: 'Alcança 1 m. Arremesso até 4 m.' }],
    ['arco-longo', 'Arco longo', '1d6+3', 'Pf', '+6', 8, 1, 6000, { branca: false, livro: 'Flecha +3', texto: 'Usa flechas.' }],
    ['besta', 'Besta', '1d6+4', 'Pf', '+6', 7, 2, 8000, { branca: false, livro: 'Flecha +4', texto: 'Usa flechas.' }],
    ['funda', 'Funda', '2d6', 'Cn', '+6', 6, 1, 1500, { branca: true, livro: '2d6+Físico' }],
    ['boleadeira', 'Boleadeira', '4d4', 'Cn', '+6', 0, 1, 2500, { texto: 'Alcança 2 m.' }],
    ['chicote-curto', 'Chicote curto', '3d4+4', 'Cn', '+6', 0, 1, 3500, { texto: 'Alcança 2 m.' }],
    ['espada-bastarda', 'Espada bastarda', '2d10+2', 'Ct', '24', 0, 1, 11000],
    ['machado-viking', 'Machado viking', '3d4+4', 'Ct', '20', 0, 1, 7000],
    ['katana', 'Katana', '4d4', 'Ct', '20', 0, 1, 10000, { livro: '2d4x2', texto: 'Alcança 1 m.' }],
    ['sabre', 'Sabre', '2d10+2', 'Ct', '+4', 0, 1, 10000],
    ['glaive', 'Glaive', '2d6+6', 'Ct', '+4', 0, 2, 9000, { texto: 'Alcança 2 m.' }],
    ['tridente', 'Tridente', '3d4+4', 'Pf', '+4', 0, 2, 7000, { livro: '1d4x3+4', texto: 'Alcança 2 m.' }],
    ['arco-recurvo', 'Arco recurvo', '1d6+4', 'Pf', '+6', 7, 1, 7000, { branca: false, livro: 'Flecha +4', texto: 'Usa flechas.' }],
    ['besta-de-repeticao', 'Besta de repetição', '2d6', 'Pf', '+6', 7, 1, 12000, { branca: false, livro: 'Flecha x2', texto: 'Usa flechas.' }],
    ['clava-com-espinhos', 'Clava com espinhos', '3d4+1d6', 'Pf', '20', 0, 1, 5000],
    ['corrente-com-peso', 'Corrente com peso', '2d10', 'Cn', '+1d10', 4, 2, 8000, { branca: true, livro: '2d10+Físico' }],
    ['lanca-curta', 'Lança curta', '2d8+1d4', 'Pf', '+4', 0, 1, 6500, { texto: 'Arremesso até 5 m.' }],
    ['florete-pesado', 'Florete pesado', '4d6', 'Ct', '+4', 0, 1, 11000, { livro: '2d6x2' }],
    ['espada-de-cavalaria', 'Espada de cavalaria', '2d10+1d4', 'Ct', '26', 0, 1, 12000]
  ];
  var PESADAS = [
    ['martelo-de-guerra', 'Martelo de guerra', '3d10+6', 'Ct', '+8', 0, 2, 22000, { texto: 'Alcança 1 m.' }],
    ['mangual', 'Mangual', '3d10+2', 'Cn', '+6', 0, 2, 18000, { texto: 'Alcança 1,5 m.' }],
    ['machado-de-dois-gumes', 'Machado de dois gumes', '3d10+4', 'Ct', '+6', 0, 2, 20000],
    ['foice-de-ceifeiro', 'Foice de ceifeiro', '1d20+10', 'Ct', '+4', 0, 2, 19000, { texto: 'Alcança 1,5 m.' }],
    ['grande-maca', 'Grande maça', '4d4+8', 'Pf', '+4', 0, 2, 16000],
    ['lanca-longa', 'Lança longa', '3d10+1d4', 'Pf', '+4', 0, 2, 18000, { texto: 'Alcança 2 m. Arremesso até 4 m.' }],
    ['zweihander', 'Zweihänder', '4d6', 'Ct', '+6', 0, 2, 15000, { livro: '3d6+1d6', texto: 'Alcança 1,5 m.' }],
    ['manoplas', 'Manoplas', '4d10', 'Cn', '+4', 0, 2, 24000, { livro: '2d10x2' }],
    ['halberd', 'Halberd', '4d6', 'Pf', '+4', 0, 2, 14000, { texto: 'Alcança 1,5 m.' }],
    ['chicote-longo', 'Chicote longo', '3d8', 'Cn', '+6', 6, 1, 12000, { branca: true }],
    ['ohmlatl', 'Ohmlatl', '1d20+12', 'Ct', '+6', 0, 3, 22000, { texto: 'Alcança 2 m.' }],
    ['machaque', 'Machaque', '2d10+12', 'Cn', '+6', 0, 3, 23000, { texto: 'Alcança 1 m.' }],
    ['pique', 'Pique', '4d10', 'Pf', '+6', 6, 3, 22000, { branca: true, livro: '2d10x2' }]
  ];
  /* [id, nome, dano, alcance, espaco, capacidade, peso, preco, extra] */
  var FOGO = [
    ['pistola', 'Pistola', '10', 15, 2, 15, 'leve', 35000],
    ['revolver', 'Revólver', '12', 20, 2, 6, 'leve', 32000],
    ['pistola-subcompacta', 'Pistola subcompacta', '8', 10, 2, 7, 'leve', 25000],
    ['derringer', 'Derringer', '6', 6, 2, 2, 'leve', 15000],
    ['submetralhadora', 'Submetralhadora', '18', 25, 3, 30, 'media', 70000, { livro: '6 por tiro, rajada de 3', texto: 'Rajada de 3 tiros de 6.' }],
    ['espingarda-cano-curto', 'Espingarda de cano curto', '16', 12, 3, 5, 'media', 45000, { texto: 'Perde 1 de dano a cada 2 m de distância.' }],
    ['carabina', 'Carabina', '14', 40, 3, 20, 'media', 60000],
    ['pistola-automatica-pesada', 'Pistola automática pesada', '12', 18, 3, 10, 'media', 45000],
    ['fuzil-de-assalto', 'Fuzil de assalto', '27', 60, 4, 30, 'pesada', 130000, { livro: '9 por tiro, rajada de 3', texto: 'Rajada de 3 tiros de 9.' }],
    ['rifle-de-precisao', 'Rifle de precisão', '24', 100, 4, 1, 'pesada', 150000],
    ['escopeta-de-combate', 'Escopeta de combate', '18', 20, 4, 8, 'pesada', 90000, { texto: 'Perde 1 de dano a cada 2 m de distância.' }],
    ['metralhadora-leve', 'Metralhadora leve', '10', 60, 4, 100, 'pesada', 200000]
  ];
  var OUTROS = [
    { id: 'bala-curta', nome: 'Bala curta (caixa de 50)', cat: 'municao', espaco: 1, preco: 3000, texto: 'Pistolas, revólver, derringer e submetralhadora.' },
    { id: 'bala-longa', nome: 'Bala longa (caixa de 20)', cat: 'municao', espaco: 1, preco: 4000, texto: 'Carabina, fuzil, rifle e metralhadora.' },
    { id: 'bala-espingarda', nome: 'Bala de espingarda (caixa de 25)', cat: 'municao', espaco: 1, preco: 3500, texto: 'Espingarda e escopeta.' },
    { id: 'flechas', nome: 'Flechas (10)', cat: 'municao', espaco: 1, preco: 800, livro: '1d6', texto: 'Dano 1d6 por flecha. O arco ou a besta já somam o bônus deles.' },
    { id: 'granada-fragmentacao', nome: 'Granada de fragmentação', cat: 'explosivo', dado: '4d6', alcance: 10, area: 5, espaco: 1, preco: 12000, branca: false, texto: 'Arremesso. Pega todo mundo em 5 m.' },
    { id: 'granada-luz', nome: 'Granada tática de luz', cat: 'explosivo', alcance: 10, area: 6, espaco: 1, preco: 6000, texto: 'Arremesso. Clarão em 6 m, sem dano.' },
    { id: 'granada-gas', nome: 'Granada tática de gás', cat: 'explosivo', alcance: 10, area: 6, espaco: 1, preco: 8000, texto: 'Arremesso. Gás em 6 m, sem dano.' },
    { id: 'c4', nome: 'C4', cat: 'explosivo', dado: '6d6', area: 3, espaco: 2, preco: 35000, branca: false, texto: 'Cola numa superfície e explode em 3 m.' },
    { id: 'molotov', nome: 'Coquetel molotov', cat: 'explosivo', dado: '3d4', alcance: 10, area: 3, espaco: 1, preco: 600, branca: false, texto: 'Arremesso. Área de 3 m e deixa Queimando 1 por 3 turnos.' },
    { id: 'mochila', nome: 'Mochila', cat: 'outro', espaco: 0, bagagem: 4, preco: 3000, texto: '+4 espaços na bagagem.' },
    { id: 'kit-socorro', nome: 'Kit de primeiros socorros', cat: 'outro', espaco: 1, preco: 2500, texto: 'Pra Estabilizar e cuidar de ferido. O efeito é com o mestre.' },
    { id: 'talisma-vazio', nome: 'Talismã vazio', cat: 'outro', espaco: 0, preco: 2000, texto: 'Sela energia amaldiçoada, prende maldição fraca ou guarda técnica.' },
    { id: 'oculos-amaldicoados', nome: 'Óculos amaldiçoados', cat: 'outro', espaco: 0, grau: 'g4', preco: 25000, texto: 'Deixam ver maldições sem energia amaldiçoada.' },
    { id: 'corda', nome: 'Corda (10 m)', cat: 'outro', espaco: 1, preco: 800, texto: '' },
    { id: 'lanterna', nome: 'Lanterna', cat: 'outro', espaco: 0, preco: 600, texto: '' },
    { id: 'algemas', nome: 'Algemas', cat: 'outro', espaco: 0, preco: 1500, texto: '' }
  ];

  var CATS = [
    { id: 'leve', nome: 'Leves' }, { id: 'media', nome: 'Médias' }, { id: 'pesada', nome: 'Pesadas' }, { id: 'fogo', nome: 'De fogo' },
    { id: 'municao', nome: 'Munição' }, { id: 'explosivo', nome: 'Explosivos' }, { id: 'outro', nome: 'Outros' }
  ];
  var TIPOS = { Ct: 'corte', Pf: 'perfuração', Cn: 'contusão' };

  function r500(v) { return Math.max(500, Math.round(v / 500) * 500); }
  /* melhorias de começo: o mestre muda, apaga ou cria outras */
  function melhorias(it) {
    if (!it.dado) return {};
    if (it.cat === 'fogo') return {
      mira: { nome: 'Mira ajustada', efeito: '+1 no acerto.', atk: 1, preco: r500(it.preco * 0.3), o: 1 },
      reforco: { nome: 'Cano reforçado', efeito: '+2 de dano.', dano: '+2', preco: r500(it.preco * 0.35), o: 2 }
    };
    if (it.cat === 'explosivo') return {};
    return {
      afiar: { nome: it.tipo === 'Cn' ? 'Peso reforçado' : 'Lâmina afiada', efeito: '+2 de dano.', dano: '+2', preco: Math.max(1000, r500(it.preco * 0.4)), o: 1 },
      cabo: { nome: 'Empunhadura sob medida', efeito: '+1 no acerto.', atk: 1, preco: Math.max(1500, r500(it.preco * 0.5)), o: 2 }
    };
  }

  var LISTA = [], o = 0;
  function por(cat, l, pesada) {
    l.forEach(function (x) {
      var it = { id: x[0], nome: x[1], cat: cat, dado: x[2], tipo: x[3], crit: x[4], alcance: x[5], espaco: x[6], preco: x[7], pesada: !!pesada, branca: true, amald: true, texto: '' };
      Object.assign(it, x[8] || {});
      LISTA.push(it);
    });
  }
  por('leve', LEVES); por('media', MEDIAS); por('pesada', PESADAS, true);
  FOGO.forEach(function (x) {
    var it = { id: x[0], nome: x[1], cat: 'fogo', dado: x[2], crit: 'x2', alcance: x[3], espaco: x[4], cap: x[5], pesada: x[6] === 'pesada', branca: false, amald: true, preco: x[7], texto: '' };
    Object.assign(it, x[8] || {});
    it.texto = (it.texto ? it.texto + ' ' : '') + 'Recarregar é ação complementar.';
    LISTA.push(it);
  });
  OUTROS.forEach(function (x) { LISTA.push(Object.assign({ dado: '', alcance: 0, espaco: 1, pesada: false, amald: false, texto: '' }, x)); });
  LISTA.forEach(function (it) { it.o = ++o; it.melh = melhorias(it); });

  /* arma amaldiçoada à venda: quanto soma no preço por grau (on = a loja vende) */
  var GRAUS_LOJA = {
    semi: { mais: 8000, on: true }, g4: { mais: 20000, on: true }, g3: { mais: 45000, on: true }, s2: { mais: 90000, on: true },
    g2: { mais: 180000, on: true }, s1: { mais: 350000, on: true }, g1: { mais: 700000, on: true }, esp: { mais: 2000000, on: false }
  };
  /* salário por mês, pelo grau da ficha (o Grau 3 da mesa ganha 17.000¥) */
  var SALARIOS = { g4: 12000, g3: 17000, s2: 25000, g2: 35000, s1: 50000, g1: 75000, esp: 120000 };

  g.ITENS = { lista: LISTA, cats: CATS, tipos: TIPOS, graus: GRAUS_LOJA, salarios: SALARIOS };
})(typeof window !== 'undefined' ? window : globalThis);
