/* node testes/regras.test.js */
'use strict';
require('../js/dados.js');
require('../js/regras.js');
require('../js/itens.js');
var R = globalThis.REGRAS;
var assert = require('assert');

var certos = 0, errados = 0;
function t(nome, fn) {
  try { fn(); certos++; console.log('ok   ' + nome); }
  catch (e) { errados++; console.log('ERRO ' + nome + '\n     ' + e.message); }
}
function ficha(mudar) { var d = R.nova('pj'); mudar && mudar(d); return d; }
function seq(vals) { var i = 0; return function () { return vals[i++ % vals.length]; }; }
/* rng que tira exatamente o valor v num dado de f faces */
function face(v, f) { return (v - 1) / f + 0.0001; }

var gal = ficha(function (d) { d.especie = 'mestico'; d.attr = { jujutsu: 4, fisico: 2, agilidade: 2, intelecto: 1, carisma: 1 }; });

t('Mestiço 4/2/2/1/1 no Grau 4: PV 28, PEA 44, PE 11, velocidade 12', function () {
  var c = R.calc(gal);
  assert.deepStrictEqual([c.pv, c.pea, c.pe, c.vel], [28, 44, 11, 12]);
  assert.deepStrictEqual([c.pa.gasto, c.pa.total], [5, 5]);
});

t('Humano tudo 1 no Grau 4', function () {
  var c = R.calc(ficha());
  assert.deepStrictEqual([c.pv, c.pea, c.pe, c.vel], [20, 22, 10, 11]);
});

t('bônus de grau usa fixo da espécie + atributo atual', function () {
  var c = R.calc(ficha(function (d) { d.grau = 1; d.attr.fisico = 2; }));
  assert.strictEqual(c.pv, 12 + 16 + (12 + 2));
  assert.strictEqual(c.pea, 16 + 6 + (12 + 1));
  assert.strictEqual(c.pe, 5 + 1 + 2 + 2 + (2 + 1));
});

t('PM e PA acumulados por grau', function () {
  var pm = [], pa = [];
  for (var g = 0; g < 7; g++) { var c = R.calc(ficha(function (d) { d.grau = g; })); pm.push(c.pm.total); pa.push(c.pa.total); }
  assert.deepStrictEqual(pm, [1, 3, 5, 7, 9, 12, 15]);
  assert.deepStrictEqual(pa, [5, 5, 6, 6, 7, 7, 8]);
});

t('Maldição usa a tabela própria, sem semi-grau', function () {
  var c = R.calc(ficha(function (d) { d.especie = 'maldicao'; d.grau = 7; }));
  assert.strictEqual(c.grau.nome, 'Especial 4');
  assert.deepStrictEqual([c.pm.total, c.pa.total], [15, 11]);
  assert.ok(c.livreDoMinimo);
});

t('limites: Mestiço vai até 5 em Físico, Humano avisa no 5', function () {
  assert.ok(!R.calc(ficha(function (d) { d.especie = 'mestico'; d.attr.fisico = 5; })).avisos.some(function (a) { return /limite/.test(a); }));
  assert.ok(R.calc(ficha(function (d) { d.attr.fisico = 5; })).avisos.some(function (a) { return /limite/.test(a); }));
});

t('Gêmeo: -1 PA vivo, +1 morto, PEA na média ou dobrado', function () {
  var vivo = R.calc(ficha(function (d) { d.pec = 'gemeo'; d.gemeo = { morto: false, pea: 31 }; }));
  assert.strictEqual(vivo.pa.total, 4);
  assert.strictEqual(vivo.pea, Math.ceil((22 + 31) / 2));
  var morto = R.calc(ficha(function (d) { d.pec = 'gemeo'; d.gemeo = { morto: true, pea: 0 }; }));
  assert.deepStrictEqual([morto.pa.total, morto.pea], [6, 44]);
});

t('Restrição Completa: PEA 0, Jujutsu 0, +1 PA por grau cheio, sem limite físico', function () {
  var c = R.calc(ficha(function (d) { d.pec = 'rac'; d.grau = 3; d.attr.fisico = 7; d.maestria.liberacao = 0; }));
  assert.deepStrictEqual([c.pea, c.attr.jujutsu], [0, 0]);
  assert.strictEqual(c.pa.total, 6 + 2);
  assert.ok(!c.avisos.some(function (a) { return /limite/.test(a); }));
  assert.ok(c.livreDoMinimo);
});

t('Restrição Física: 1 PV, Físico e Agilidade 0, +2 PA por grau', function () {
  var c = R.calc(ficha(function (d) { d.pec = 'rf'; d.grau = 2; }));
  assert.deepStrictEqual([c.pv, c.attr.fisico, c.attr.agilidade, c.pa.total], [1, 0, 0, 6 + 4]);
});

t('Sem Inata: +2 PA e +1 PM no Semi 2, Semi 1 e Especial', function () {
  var c = R.calc(ficha(function (d) { d.pec = 'seminata'; d.grau = 6; }));
  assert.deepStrictEqual([c.pa.total, c.pm.total], [10, 18]);
});

t('Seis Olhos: +40 PEA, Liberação começa em 2 (2 PT), técnica pela metade', function () {
  var d = ficha(function (d) { d.pec = 'seisolhos'; d.tecnicas = { a: { nome: 'x' } }; });
  var c = R.calc(d);
  assert.deepStrictEqual([c.pea, c.lib, c.pt.total, c.pm.gasto], [62, 2, 2, 0]);
  assert.strictEqual(c.tecnicas.a.pea, 5);
});

t('técnica base e limitações em escada', function () {
  var b = R.tecnica({});
  assert.deepStrictEqual([b.pea, b.pe, b.alcance, b.duracao, b.efeitos, b.pt], [10, 1, 2, 2, 2, 1]);
  var t2 = R.tecnica({ lim: { custo: 2, exaustao: 2, drenagem: 3, recarga: 1 }, alcance: 2, duracao: 1 });
  assert.deepStrictEqual([t2.pea, t2.pe, t2.drenagem, t2.recarga, t2.alcance, t2.duracao, t2.efeitos], [16, 4, 4, 2, 6, 4, 10]);
});

t('Prisão do Gal: 14 PEA, 1 PE, 4 m, 4 turnos, 5 efeitos de 5', function () {
  var p = R.tecnica({ nEfeitos: 3, alcance: 1, duracao: 1, lim: { custo: 1, outras: 2 } });
  assert.deepStrictEqual([p.pea, p.pe, p.alcance, p.duracao, p.usados, p.efeitos], [14, 1, 4, 4, 5, 5]);
});

t('PEA combinado com o mestre troca a conta; vazio segue a regra', function () {
  assert.strictEqual(R.tecnica({ nEfeitos: 1, lim: { outras: 1 }, peaFixo: 0 }).pea, 0);
  assert.strictEqual(R.tecnica({ peaFixo: '' }).pea, 10);
  assert.strictEqual(R.tecnica({ peaFixo: '6' }).pea, 6);
  assert.strictEqual(R.tecnica({ peaFixo: 'abc' }).pea, 10);
});

t('Técnica Máxima: +8 PEA, +3 PE, recarga 6, +4 efeitos, 2 PT; Liberação Máxima dobra', function () {
  var m = R.tecnica({ max: true });
  assert.deepStrictEqual([m.pea, m.pe, m.recarga, m.efeitos, m.pt], [18, 4, 6, 6, 2]);
  var lm = R.tecnica({}, { limax: true });
  assert.deepStrictEqual([lm.pea, lm.pe], [20, 2]);
});

t('PT: três técnicas com Liberação 1 avisam 3 de 1', function () {
  var d = JSON.parse(JSON.stringify(gal));
  d.tecnicas = { a: { nome: 'a' }, b: { nome: 'b' }, c: { nome: 'c' } };
  var c = R.calc(d);
  assert.deepStrictEqual([c.pt.gasto, c.pt.total], [3, 1]);
  assert.ok(c.avisos.indexOf('As técnicas gastam 3 PT de 1.') >= 0);
});

t('PM: maestria, especialização avançada, mecha, golpe e trocas', function () {
  var d = ficha(function (d) {
    d.grau = 5; d.maestria = { liberacao: 3, antidominio: 1, barreiras: 0, shikigami: 0 }; d.especAv = true;
    d.mechas = { m: { nivel: 2 } }; d.marcial = { g: { melhorias: 1 } }; d.trocas = { pv: 1, pea: 0, pe: 1 };
  });
  var c = R.calc(d);
  assert.strictEqual(c.pm.gasto, 2 + 1 + 2 + 4 + 3 + 2);
  assert.strictEqual(c.pv, R.calc(ficha(function (x) { x.grau = 5; })).pv + 10);
  assert.strictEqual(c.pe, R.calc(ficha(function (x) { x.grau = 5; })).pe + 2);
});

t('espécies do livro: Corpo Amaldiçoado e as classificações de Maldição', function () {
  var k = ficha(function (d) { d.especie = 'corpo'; d.attr = { jujutsu: 3, fisico: 1, agilidade: 1, intelecto: 1, carisma: 1 }; });
  var c = R.calc(k);
  assert.strictEqual(c.pv, 0);
  assert.strictEqual(c.pea, 16 + 6 * 3);
  assert.strictEqual(c.pe, 5 + 1 + 2 + 2);
  assert.strictEqual(c.limites.jujutsu, 3);
  assert.strictEqual(c.pa.total, 7);
  k.grau = 1; c = R.calc(k);
  assert.strictEqual(c.pea, 34 + 12 + 3);
  assert.strictEqual(c.pe, 10 + 2 + 1);
  k.pec = 'seminata';
  assert.ok(R.calc(k).avisos.some(function (a) { return /não tem peculiaridade/.test(a); }));
  var m = R.nova('npc-maldicao');
  assert.strictEqual(m.malTipo, 'vingativo');
  m.attr = { jujutsu: 3, fisico: 2, agilidade: 1, intelecto: 2, carisma: 1 };
  c = R.calc(m);
  assert.deepStrictEqual([c.pv, c.pea, c.pe], [12 + 16, 12 + 18, 5 + 1 + 4 + 2]);
  m.grau = 2; c = R.calc(m);
  assert.deepStrictEqual([c.pv, c.pea, c.pe], [28 + 2 * 14, 30 + 2 * 15, 12 + 2 * 4]);
  m.malTipo = 'divino'; m.grau = 0; c = R.calc(m);
  assert.deepStrictEqual([c.pv, c.pea, c.pe], [20 + 16, 22 + 18, 6 + 7]);
  assert.strictEqual(c.limites.jujutsu, 0);
  var velha = R.normalizar({ especie: 'maldicao' });
  assert.ok(!velha.malTipo);
  assert.ok(R.calc(velha).avisos.some(function (a) { return /classificação/.test(a); }));
  var ab = ficha(function (d) { d.pec = 'absurdo'; d.especie = 'mestico'; });
  c = R.calc(ab);
  assert.strictEqual(c.lib, 0);
  assert.ok(c.avisos.some(function (a) { return /só pode ser Humano/.test(a); }));
});

t('importar: Energia Reversa de Mestiço sai desmarcada e avisa', function () {
  var r = R.importar({ camellia: 1, d: { nome: 'Teste', especie: 'mestico', ear: true, especAv: true, attr: { jujutsu: 4, fisico: 2, agilidade: 2, intelecto: 1, carisma: 1 }, tecnicas: [{ nome: 'a' }, { nome: 'b' }] } });
  assert.strictEqual(r.d.ear, false);
  assert.ok(/Energia Reversa desmarcada/.test(r.avisos[0]));
  assert.strictEqual(Object.keys(r.d.tecnicas).length, 2);
  assert.ok(r.avisos.some(function (a) { return /Semi-Grau 1/.test(a); }));
  var c = R.calc(r.d);
  assert.deepStrictEqual([c.pv, c.pea, c.pe, c.vel], [28, 44, 11, 12]);
});

t('rolagem de expressão', function () {
  var r = R.rolar('2d10+4', seq([face(7, 10), face(9, 10)]));
  assert.strictEqual(r.total, 20);
  assert.strictEqual(r.texto, '2d10 (7, 9) + 4 = 20');
  assert.strictEqual(R.rolar('1d6-2', seq([face(1, 6)])).total, -1);
  assert.strictEqual(R.rolar('oi'), null);
});

t('teste de atributo e crítico com 20 natural', function () {
  var c = R.teste(3, 2, seq([0.99, 0.99]));
  assert.deepStrictEqual([c.nat, c.total, c.critico], [20, 25, true]);
  assert.strictEqual(R.teste(3, 0, seq([0, 0])).critico, false);
  assert.strictEqual(R.teste(3, 0, seq([0, 0])).falha, true);
  assert.strictEqual(R.teste(3, 0, seq([0.5, 0])).falha, false);
});

t('PEA não passa de 1 ao gastar (Maldição pode zerar)', function () {
  var c = R.calc(gal);
  assert.ok(R.mudar(gal, c, 'pea', -44, true).erro);
  assert.strictEqual(R.mudar(gal, c, 'pea', -43, true).atual, 1);
  var m = ficha(function (d) { d.especie = 'maldicao'; d.ajuste.pea = 10; });
  var cm = R.calc(m);
  assert.strictEqual(R.mudar(m, cm, 'pea', -cm.pea, true).atual, 0);
});

t('PV 0 entra em Pré-Morte, golpe de 60 mata, PE 0 desmaia', function () {
  var c = R.calc(gal);
  assert.deepStrictEqual(R.mudar(gal, c, 'pv', -30).eventos, ['premorte']);
  assert.deepStrictEqual(R.mudar(gal, c, 'pv', -60).eventos, ['morte', 'premorte']);
  assert.deepStrictEqual(R.mudar(gal, c, 'pe', -11, true).eventos, ['desmaio']);
  assert.strictEqual(R.mudar(gal, c, 'pv', 5).dano, 0);
});

t('desarmado, fortificar e Flash Negro', function () {
  var c = R.calc(ficha(function (d) { d.attr.fisico = 3; d.combate.fort = 13; d.maestria.liberacao = 2; }));
  assert.strictEqual(c.desarmado, '5d4');
  assert.strictEqual(c.flash, (3 * 2 + 13) * 2);
  assert.strictEqual(R.maisDados('1d8+2', 1), '2d8+2');
});

t('120% de potencial: +1 em todos os atributos, sem mexer no PV total', function () {
  var sem = R.calc(ficha(function (d) { d.attr.fisico = 3; }));
  var com = R.calc(ficha(function (d) { d.attr.fisico = 3; d.combate.potencial = true; }));
  assert.ok(com.potencial && !sem.potencial);
  globalThis.DADOS.ATRIBUTOS.forEach(function (a) { assert.strictEqual(com.attr[a.id], sem.attr[a.id] + 1, a.id); });
  assert.deepStrictEqual([com.pv, com.pea, com.pe, com.vel], [sem.pv, sem.pea, sem.pe, sem.vel + 1]);
  assert.strictEqual(com.desarmado, '4d4');
  assert.ok(!com.avisos.some(function (x) { return /acima do limite/.test(x); }));
  var rac = R.calc(ficha(function (d) { d.pec = 'rac'; d.combate.potencial = true; }));
  assert.strictEqual(rac.attr.jujutsu, 0);
});

t('shikigami: PV, PE e invocação por estágio', function () {
  var s = R.shikigami({ estagio: 1, attr: { jujutsu: 1, fisico: 3, agilidade: 2 } });
  assert.deepStrictEqual([s.pv, s.pe, s.vel, s.pa.total, s.pa.gasto], [8 + 12 + 6, 4 + 2 + 2, 12, 4, 3]);
  assert.deepStrictEqual([s.invocar.pea, s.invocar.pe, s.acoes], [10, 2, 2]);
  var z = R.shikigami({ estagio: 0, attr: { jujutsu: 0, fisico: 3, agilidade: 3 } });
  assert.deepStrictEqual([z.pa.total, z.avisos.length], [4, 0]);
});

t('mecha: módulos, armas e dano', function () {
  var m = R.mecha({ nivel: 2, pot: 4, mob: 6, membros: 1, armas: { a: { tipo: 'corpo', pot: 2 }, b: { tipo: 'longa', pot: 2 } } });
  assert.deepStrictEqual([m.modulos, m.maxArmas, m.altura, m.resistencia, m.pm], [5, 2, 5, 14, 4]);
  assert.deepStrictEqual(m.armas.map(function (a) { return a.dado; }), ['6d6+2', '2d6-5']);
  assert.deepStrictEqual(m.avisos, []);
});

t('iniciativa: ordena por velocidade e passa a rodada', function () {
  var o = R.ordenar([{ id: 'a', nome: 'A', vel: 11 }, { id: 'b', nome: 'B', vel: 14 }]);
  assert.deepStrictEqual(o.map(function (x) { return x.id; }), ['b', 'a']);
  var c = R.proximo({ rodada: 1, turno: 1, ordem: o });
  assert.deepStrictEqual([c.rodada, c.turno], [2, 0]);
});

t('arma pesada com Físico menor que 5 tira 2 de velocidade', function () {
  var c = R.calc(ficha(function (d) { d.equip = { a: { nome: 'Martelo', pesada: true } }; }));
  assert.strictEqual(c.vel, 9);
});

t('técnica: lê do texto a condição, o dano por turno da inata, quem ela precisa e o empurrão', function () {
  var d = ficha(function (x) {
    x.inata = { texto: 'Correntes de sangue.\nSangue Predador: o veneno causa 2d10 de veneno por turno, por 4 turnos, enquanto preso.' };
    x.tecnicas = {
      a: { id: 'a', nome: 'Prisão', texto: 'Aplica Imobilizado. As correntes prendem e o Sangue Predador entra.', duracao: 4 },
      b: { id: 'b', nome: 'Espinhos', texto: 'Limitação: Dependência (alvo Imobilizado pela Prisão).', dado: '3d8' },
      c: { id: 'c', nome: 'Onda', texto: 'Empurra o alvo 6 metros pra trás.', dado: '2d6' }
    };
  });
  var a = R.detectar(d.tecnicas.a, d);
  assert.deepStrictEqual([a.cond, a.contDado, a.contT, a.contNome], ['imobilizado', '2d10', 4, 'Veneno']);
  assert.strictEqual(R.detectar(d.tecnicas.b, d).precisa, 'imobilizado');
  assert.strictEqual(R.detectar(d.tecnicas.c, d).empurra, 3);
  var ta = R.tecAlvo(d.tecnicas.a, d);
  assert.deepStrictEqual([ta.ataque, ta.cond, ta.cont && ta.cont.dado, ta.atk], [true, 'imobilizado', '2d10', 'jujutsu']);
  d.tecnicas.a.cond = ''; d.tecnicas.a.contDado = '';
  var vazio = R.tecAlvo(d.tecnicas.a, d);
  assert.deepStrictEqual([vazio.cond, vazio.cont, vazio.ataque], ['', null, false]);
});

t('dano por turno sem fim: dura enquanto o alvo estiver preso (e o alvo preso leva +1 dado)', function () {
  var d = ficha(function (x) {
    x.tecnicas = {
      a: { id: 'a', nome: '2º: Farpas', efeitos: 'Dano Contínuo', texto: 'Farpas giram: 2d6 por turno. Limitação: Dependência (alvo Imobilizado).', dado: '3d6' },
      b: { id: 'b', nome: 'Brasa', efeitos: 'Dano Contínuo', texto: 'Queima: 1d6 por turno.', duracao: 2, dado: '1d6' }
    };
  });
  var a = R.detectar(d.tecnicas.a, d);
  assert.deepStrictEqual([a.precisa, a.contDado, a.contNome, a.contAte, a.contT], ['imobilizado', '3d6', 'Farpas', 'imobilizado', 0]);
  var ta = R.tecAlvo(d.tecnicas.a, d);
  assert.deepStrictEqual([ta.cont.dado, ta.cont.t, ta.cont.ate, ta.dado], ['3d6', 0, 'imobilizado', '3d6']);
  var b = R.tecAlvo(d.tecnicas.b, d);
  assert.deepStrictEqual([b.cont.dado, b.cont.ate, b.cont.t > 0], ['1d6', '', true]);
  assert.ok(R.conferir(d).auto.some(function (x) { return x.k === 'tecnicas.a.contAte' && x.v === 'imobilizado'; }));
  assert.ok(R.conferir(d).auto.some(function (x) { return /Farpas 3d6 por turno, enquanto o alvo estiver Imobilizado/.test(x.txt); }));
});

t('técnica que protege, que anula o Jujutsu do alvo e que só conjura', function () {
  var d = ficha(function (x) {
    x.tecnicas = {
      a: { id: 'a', nome: 'Couraça', efeitos: 'Protege quem usa.', texto: 'Anula os ataques de Jujutsu até ser desligada.', duracao: 0 },
      b: { id: 'b', nome: 'Bolha', efeitos: 'Anula quaisquer ataques quando encosta.', texto: 'Some e é desfeita ao anular.', duracao: 2, dado: '1d6' },
      c: { id: 'c', nome: 'Zona', efeitos: 'Incapacitação de utilizar Técnica Inata.', dado: '1d8' },
      e: { id: 'e', nome: 'Chamado', efeitos: 'Conjurar Equipamento', dado: '1d4' },
      f: { id: 'f', nome: 'Couraça forçada', efeitos: 'Protege quem usa.', uso: 'ataque', dado: '1d4' }
    };
  });
  var a = R.tecAlvo(d.tecnicas.a, d), b = R.tecAlvo(d.tecnicas.b, d), c = R.tecAlvo(d.tecnicas.c, d), e = R.tecAlvo(d.tecnicas.e, d), f = R.tecAlvo(d.tecnicas.f, d);
  assert.deepStrictEqual([a.uso, a.ataque, a.protUsos, a.protT, b.uso, b.protUsos, b.protT], ['protege', false, 0, 0, 'protege', 1, 6]);
  assert.deepStrictEqual([c.uso, c.cond, e.uso, e.ataque, f.uso], ['ataque', 'anulado', 'nada', false, 'ataque']);
  var an = R.travas(ficha(function (x) { x.cond = { anulado: true }; }));
  assert.deepStrictEqual([an.tec, an.agir, an.mover], [true, false, false]);
  assert.ok(R.conferir(d).auto.some(function (x) { return x.k === 'tecnicas.a.uso' && x.v === 'protege'; }));
});

t('Vampirismo: lê "metade do dano", porcentagem e campo escolhido', function () {
  var d = ficha(function (x) {
    x.tecnicas = {
      a: { id: 'a', nome: 'Laço', efeitos: 'Aplicar Condição, Vampirismo', texto: 'Aplica Imobilizado. Vampirismo: enquanto o alvo estiver preso, quem usou recupera em PV metade de todo dano que ele tomar.' },
      b: { id: 'b', nome: 'Mordida', texto: 'Recupera 30% do dano causado.', dado: '1d8' },
      c: { id: 'c', nome: 'Laço manso', texto: 'Aplica Imobilizado. Vampirismo.', vamp: 0 },
      e: { id: 'e', nome: 'Soco', texto: 'Dano direto.', dado: '1d6' }
    };
  });
  var v = ['a', 'b', 'c', 'e'].map(function (k) { return R.tecAlvo(d.tecnicas[k], d).vamp; });
  assert.deepStrictEqual(v, [50, 30, 0, 0]);
  assert.ok(R.conferir(d).auto.some(function (x) { return x.k === 'tecnicas.a.vamp' && x.v === 50 && /enquanto estiver Imobilizado/.test(x.txt); }));
  assert.ok(!R.conferir(d).auto.some(function (x) { return x.k === 'tecnicas.c.vamp'; }));
});

t('condição trava: Imobilizado não anda nem age; Agarrado só não anda', function () {
  assert.deepStrictEqual(R.travas(ficha()), { mover: false, agir: false, reagir: false, tec: false, por: [] });
  var im = R.travas(ficha(function (x) { x.cond = { imobilizado: true }; }));
  assert.deepStrictEqual([im.mover, im.agir, im.reagir, im.tec, im.por], [true, true, true, true, ['imobilizado']]);
  var ag = R.travas(ficha(function (x) { x.cond = { agarrado: true }; }));
  assert.deepStrictEqual([ag.mover, ag.agir, ag.reagir], [true, false, false]);
});

t('conferir ficha: preenche o que o texto diz e não mexe no que já foi escolhido', function () {
  var d = ficha(function (x) {
    x.nome = 'Teste';
    x.tecnicas = { a: { id: 'a', nome: 'Prisão', texto: 'Aplica Imobilizado.' }, b: { id: 'b', nome: 'Laço', texto: 'Aplica Imobilizado.', cond: '' } };
  });
  var r = R.conferir(d);
  assert.deepStrictEqual(r.auto.map(function (x) { return x.k + '=' + x.v; }), ['tecnicas.a.cond=imobilizado']);
  assert.deepStrictEqual(r.avisos, []);
  assert.ok(R.conferir(ficha()).avisos.some(function (x) { return /sem nome/.test(x); }));
});

t('Velocidade agora e penalidade de teste pelas condições do livro', function () {
  assert.deepStrictEqual([R.velAtual({ cond: { caido: true } }, 12), R.velAtual({ cond: { caido: true, atordoado: true } }, 12), R.velAtual({ cond: { invisivel: true } }, 12)], [9, 5, 16]);
  assert.strictEqual(R.velAtual({ cond: { imobilizado: true, invisivel: true } }, 12), 0);
  assert.strictEqual(R.velAtual({ cond: { caido: true } }, 2), 0);
  assert.strictEqual(R.velAtual({}, 12), 12);
  assert.deepStrictEqual([R.penal({ cond: { amedrontado: true, envenenado: true } }, 'fisico'), R.penal({ cond: { amedrontado: true, envenenado: true } }, 'intelecto'), R.penal({ cond: { cego: true } }, 'intelecto'), R.penal({}, 'fisico')], [-3, -1, -2, 0]);
  var tv = R.travas({ cond: { premorte: true } });
  assert.deepStrictEqual([tv.mover, tv.agir, tv.reagir], [true, true, true]);
});

t('técnica: todos os presos, junto com o golpe, área e Liberação Máxima', function () {
  var d = ficha(function (x) {
    x.equip = { k: { nome: 'Marreta', dado: '1d10' } };
    x.tecnicas = {
      e: { id: 'e', nome: 'Aperto', texto: 'Uma ordem: todas as correntes apertam.', dado: '3d6' },
      s: { id: 's', nome: 'Inversão', texto: 'Passa pela arma.', dado: '2d6', comGolpe: 'arma' },
      m: { id: 'm', nome: 'Na marreta', comGolpe: 'k' },
      z: { id: 'z', nome: 'Sem arma', comGolpe: 'abc' },
      f: { id: 'f', nome: 'Brasa', dado: '2d6', cond: 'queimando', condT: 2, area: 10, centro: 'eu', nEfeitos: 3, alcance: 1, duracao: 1 },
      a: { id: 'a', nome: 'Aperto em área', texto: 'Todas as correntes apertam.', area: 4 }
    };
  });
  assert.strictEqual(R.detectar(d.tecnicas.e, d).presos, true);
  var e = R.tecAlvo(d.tecnicas.e, d), s = R.tecAlvo(d.tecnicas.s, d), f = R.tecAlvo(d.tecnicas.f, d);
  assert.deepStrictEqual([e.presos, e.ataque, s.comGolpe, s.ataque, R.tecAlvo(d.tecnicas.m, d).comGolpe, R.tecAlvo(d.tecnicas.z, d).comGolpe], [true, true, 'arma', true, 'k', '']);
  assert.strictEqual(R.tecAlvo(d.tecnicas.a, d).presos, false);
  assert.deepStrictEqual([f.area, f.centro, f.condT], [10, 'eu', 2]);
  assert.ok(R.conferir(d).auto.some(function (x) { return x.k === 'tecnicas.e.presos' && x.v === true; }));
  var t1 = R.tecnica(d.tecnicas.f), t2 = R.tecnica(d.tecnicas.f, { limax: true });
  assert.deepStrictEqual([t2.alcance, t2.duracao], [t1.alcance * 2, t1.duracao * 2]);
  d.combate = { limax: true };
  var fl = R.tecAlvo(d.tecnicas.f, d);
  assert.deepStrictEqual([fl.area, fl.condT], [20, 4]);
});

t('golpe de Arte Marcial: Físico, dado do golpe ou o soco, condição de 1 turno e múltiplos alvos', function () {
  var d = ficha();
  var a = R.marcial({ nome: 'Jab', dado: '2d10', texto: '' }, d, '4d4');
  assert.deepStrictEqual([a.dado, a.atk, a.cond, a.area], ['2d10', 'fisico', '', 0]);
  var b = R.marcial({ nome: 'Rasteira', dado: '', texto: 'Deixa o alvo Derrubado.' }, d, '4d4');
  assert.deepStrictEqual([b.dado, b.cond, b.condT], ['4d4', 'caido', 1]);
  var m = R.marcial({ nome: 'Giro', dado: '1d8', texto: 'Múltiplos Alvos: acerta todos em volta.' }, d, '4d4');
  assert.deepStrictEqual([m.area, m.centro], [2, 'eu']);
});

t('equipamento: espaço na bagagem, mochila, dinheiro começa em 0', function () {
  var d = ficha(function (x) { x.attr.fisico = 2; });
  assert.strictEqual(d.dinheiro, 0);
  d.equip = { a: { nome: 'Velho', q: 2 }, b: { nome: 'Lança', q: 1, espaco: 2 }, c: { nome: 'Agulhas', q: 3, espaco: 0 } };
  var c = R.calc(d);
  assert.deepStrictEqual([c.carga, c.bagagem], [4, 5]);
  d.equip.m = { nome: 'Mochila', q: 1, espaco: 0, bagagem: 4 };
  c = R.calc(d);
  assert.deepStrictEqual([c.carga, c.bagagem, c.avisos.some(function (a) { return /bagagem/.test(a); })], [4, 9, false]);
  d.equip.b.q = 4;
  assert.ok(R.calc(d).avisos.some(function (a) { return /Carregando 10 de 9/.test(a); }));
});

t('arma: dano com melhoria, dado do Forjador e bônus amaldiçoado; alcance, branca e iene', function () {
  assert.strictEqual(R.armaDado({ dado: '2d8+4' }), '2d8+4');
  assert.strictEqual(R.armaDado({ dado: '2d8+4', grau: 'g3', mais: 1, melh: { a: { dano: '+2' } } }), '3d8+4+2+1d4');
  assert.strictEqual(R.armaDado({ dado: '10', grau: 'g1' }), '10+2d8');
  assert.strictEqual(R.armaDado({ dado: '2d6', grau: 'semi' }), '2d6');
  assert.strictEqual(R.alcanceArma({ nome: 'Lança', texto: 'Arremesso até 4 m.', alcance: 0 }), 0);
  assert.strictEqual(R.alcanceArma({ nome: 'Pistola' }), 20);
  assert.strictEqual(R.alcanceArma({ nome: 'Arco', alcance: 8 }), 8);
  assert.deepStrictEqual([R.armaBranca({ dado: '2d6', alcance: 6, branca: true }), R.armaBranca({ dado: '2d6' }), R.armaBranca({ nome: 'Pistola', dado: '10' })], [true, true, false]);
  assert.deepStrictEqual([R.iene(17000), R.iene(0), R.iene(2500000)], ['17.000¥', '0¥', '2.500.000¥']);
});

t('manuseio: arma pesada sem Físico, amaldiçoada acima do grau, Forjador, melhoria de acerto, Restrição', function () {
  var d = ficha(function (x) { x.grau = 1; x.attr.fisico = 3; });
  var c = R.calc(d);
  assert.strictEqual(R.manuseio({ pesada: true }, c, d).atk, -3);
  assert.strictEqual(R.manuseio({ grau: 's2' }, c, d).atk, 0);
  assert.strictEqual(R.manuseio({ grau: 'g2' }, c, d).atk, -2);
  assert.strictEqual(R.manuseio({ grau: 'g1' }, c, d).atk, -6);
  assert.strictEqual(R.manuseio({ melh: { a: { atk: 1 } } }, c, d).atk, 1);
  assert.deepStrictEqual([R.podeGrau('s2', c), R.podeGrau('g2', c), R.podeGrau('semi', c)], [true, false, true]);
  d.espec = 'Forjador de Armas';
  assert.deepStrictEqual([R.manuseio(null, c, d).atk, R.manuseio({ nome: 'Faca' }, c, d).atk, R.manuseio({ grau: 'g4' }, c, d).atk], [-2, -2, 0]);
  var rc = ficha(function (x) { x.grau = 1; x.pec = 'rac'; });
  var crc = R.calc(rc);
  assert.deepStrictEqual([R.manuseio({ grau: 'g1' }, crc, rc).atk, R.podeGrau('g1', crc)], [0, true]);
});

t('Domínio Simples ligado trava técnica (golpe pode)', function () {
  var d = R.nova(); d.combate = { domSimples: true };
  var tv = R.travas(d);
  assert.ok(tv.tec && !tv.agir && !tv.mover && tv.por.indexOf('domsimples') >= 0);
  d.combate = {}; assert.ok(!R.travas(d).tec);
});
t('shikigami: golpe Físico d4, ação pré-definida custa 1 PE por efeito e lê a condição', function () {
  var sc = R.shikigami({ estagio: 1, attr: { jujutsu: 1, fisico: 3, agilidade: 1 }, pre: { a: { nome: 'Mordida', efeitos: 2, dado: '2d6', texto: 'deixa Envenenado' }, b: { nome: 'Uivo', tipo: 'encantada', efeitos: 1, alcance: 6 }, c: { nome: 'Outro', tipo: 'encantada' } } });
  assert.strictEqual(sc.golpe, '3d4'); assert.strictEqual(sc.pv, 26); assert.strictEqual(sc.vel, 11);
  var m = sc.pre.filter(function (x) { return x.id === 'a'; })[0], u = sc.pre.filter(function (x) { return x.id === 'b'; })[0];
  assert.ok(m.custo === 2 && m.atk === 'fisico' && m.cond === 'envenenado' && m.ataque);
  assert.ok(u.custo === 1 && u.atk === 'jujutsu' && u.alcance === 6 && !u.ataque);
  assert.ok(sc.avisos.some(function (a) { return /uma ação encantada/.test(a); }) && sc.avisos.some(function (a) { return /3 ações pré-definidas/.test(a); }));
});
t('catálogo da loja: todo dano rola, preço e espaço em todos, melhorias com preço', function () {
  var L = globalThis.ITENS;
  assert.ok(L.lista.length >= 85);
  var ids = {};
  L.lista.forEach(function (it) {
    assert.ok(!ids[it.id], 'id repetido: ' + it.id); ids[it.id] = true;
    assert.ok(!it.dado || R.rolar(it.dado), 'dano não rola: ' + it.id);
    assert.ok(it.preco > 0 && it.espaco >= 0, 'preço ou espaço: ' + it.id);
    Object.keys(it.melh).forEach(function (k) { assert.ok(it.melh[k].preco > 0 && it.melh[k].nome); });
  });
  assert.strictEqual(L.salarios.g3, 17000);
  assert.ok(L.lista.filter(function (it) { return it.cat === 'fogo'; }).every(function (it) { return !it.branca && it.alcance > 0; }));
});
t('Expansão de Domínio: custo, recarga, raio, colisão e Barreiras pelo livro', function () {
  var d = R.nova(); d.maestria.barreiras = 4;
  var x = R.dominio({ tipo: 'terreno', dado: '4d10', cond: 'imobilizado', condT: 2 }, d);
  assert.ok(x.pea === 22 && x.pe === 6 && x.por === 'rodada' && x.rec === 8 && x.raio === 40 && x.mod === 0 && x.garantido && x.pronto && x.pode && x.dado === '4d10' && x.cond === 'imobilizado' && x.condT === 2);
  var im = R.dominio({ tipo: 'imediato', incompleto: true }, d);
  assert.ok(im.pea === 20 && im.pe === 10 && im.garantido && !im.pronto && im.precisa === 3);
  var ti = R.dominio({ tipo: 'terreno', incompleto: true, raio: 80 }, d);
  assert.ok(ti.pea === 25 && ti.pe === 14 && ti.raio === 20 && ti.mod === 2 && !ti.garantido);
  var nl = R.dominio({ tipo: 'naoletal', incompleto: true, dado: '2d6' }, d);
  assert.ok(nl.pea === 20 && nl.pe === 4 && nl.rec === 6 && !nl.letal && !nl.garantido && !nl.incompleto);
  assert.strictEqual(R.dominio({ raio: 10 }, d).mod, 5); assert.strictEqual(R.dominio({ raio: 100 }, d).mod, -2); assert.strictEqual(R.dominio({ raio: 190 }, d).mod, -5);
  d.maestria.barreiras = 3; assert.ok(R.dominio({}, d).incompleto && R.dominio({}, d).pode && R.dominio({}, d).raio === 20 && !R.dominio({ tipo: 'naoletal' }, d).pode);
  d.maestria.barreiras = 2; assert.ok(!R.dominio({ incompleto: true }, d).pode && !R.dominio({}, d).incompleto);
  d.combate = { domRec: 3 }; assert.ok(R.travas(d).tec && R.travas(d).por.indexOf('domrec') >= 0);
  d.combate.dominio = { em: 1 }; assert.ok(!R.travas(d).tec);
});

t('Ações da vez, recarga, Carregamento, Concentração e Imprecisão pelo livro', function () {
  // Principal + Complementar, ou 2 Complementares, ou 1 Completa; Andar mais conta como Complementar e Correr como Completa
  assert.ok(R.acCabe({}, 'p') && R.acCabe({}, 'k') && R.acCabe({ p: 1 }, 'c') && !R.acCabe({ p: 1 }, 'p') && !R.acCabe({ p: 1 }, 'k'));
  assert.ok(R.acCabe({ c: 1 }, 'c') && !R.acCabe({ c: 2 }, 'p') && !R.acCabe({ k: 1 }, 'c') && R.acCabe({ k: 1 }, 'l'));
  assert.ok(!R.acCabe({ mov: 'comp', c: 1 }, 'p') && !R.acCabe({ mov: 'correr' }, 'p') && R.acCabe({}, 'pc') && !R.acCabe({ c: 1 }, 'pc'));
  assert.strictEqual(R.acFalta({}), '1 Principal + 1 Complementar, ou 2 Complementares, ou 1 Completa');
  assert.strictEqual(R.acFalta({ p: 1 }), '1 Complementar'); assert.strictEqual(R.acFalta({ k: 1 }), '');
  // recarga: usou na rodada 1 com 2 turnos, volta na 4
  var rc = { r: 1, ate: 4 };
  assert.deepStrictEqual([1, 2, 3, 4].map(function (x) { return R.recargaFalta(rc, x); }), [2, 2, 1, 0]);
  assert.strictEqual(R.recargaFalta(null, 3), 0);
  // Carregamento: cada rodada sobe uma categoria do dano
  assert.strictEqual(R.subirDano('2d6', 2), '3d8'); assert.strictEqual(R.subirDano('3d12', 1), '4d10');
  assert.strictEqual(R.subirDano('3d12+2', 2), '4d12+2'); assert.strictEqual(R.subirDano('1d8', 1), '2d8');
  var d = R.nova();
  var tc = R.tecnica({ dado: '2d6', lim: { concentracao: 2, imprecisao: 1 } }, d);
  assert.ok(tc.conc === 2 && tc.imprecisao === 1);
  var ta = R.tecAlvo({ dado: '2d6', uso: 'ataque', lim: { concentracao: 1 } }, d);
  assert.ok(ta.conc === 1 && ta.ataque);
  assert.strictEqual(R.tecAlvo({ dado: '2d6', efeitos: 'Carregamento x2' }, d).carga, 2);
});

t('Crítico a partir de 18 e Flash Negro na técnica (combinado com o mestre)', function () {
  // dados fixos: 9 + 9 = 18 natural
  var dezOito = seq([0.95, 0.75]); // 10 + 8 = 18, sem par
  assert.ok(!R.teste(3, 0, seq([0.95, 0.75])).critico && R.teste(3, 0, dezOito, 18).critico && R.teste(3, 0, seq([0.95, 0.75]), 18).nat === 18);
  // regra da mesa: 8+8 e 9+9 também são crítico (7+7 não; 1+1 é falha)
  assert.ok(R.teste(0, 0, seq([0.75])).critico && R.teste(0, 0, seq([0.85])).critico && !R.teste(0, 0, seq([0.65])).critico && R.teste(0, 0, seq([0])).falha);
  var d = R.nova();
  var t = { dado: '2d10', uso: 'ataque', comGolpe: 'punho', critMin: 18, flash: true,
    formas: { a: { nome: 'Empurrar', semDano: true, empurra: 3 }, b: { nome: 'Carregada', carrega: true, critMin: 17 }, c: { nome: 'Sem', flash: false } } };
  var i = R.tecAlvo(t, d);
  assert.ok(i.critMin === 18 && i.flash);
  assert.ok(R.tecAlvo(t, d, 'b').critMin === 17 && R.tecAlvo(t, d, 'b').flash);
  assert.ok(!R.tecAlvo(t, d, 'a').flash, 'forma sem dano não tem Flash Negro');
  assert.ok(!R.tecAlvo(t, d, 'c').flash && R.tecAlvo(t, d, 'c').critMin === 18);
  assert.strictEqual(R.tecAlvo({ dado: '2d6' }, d).critMin, 20);
});

t('Propriedade de Aura: Liberação 3, 1 PM, texto e efeito do golpe', function () {
  var d = R.nova(); d.aura = { tipo: 'explosiva', efeito: 'estoura' };
  var c = R.calc(d);
  assert.ok(c.pm.itens.some(function (i) { return i.nome === 'Propriedade de Aura' && i.v === 1; }));
  assert.ok(c.avisos.some(function (a) { return /Liberação 3/.test(a); }) && R.aura(d, c) === null);
  d.maestria.liberacao = 3; c = R.calc(d);
  var a = R.aura(d, c);
  assert.ok(a && a.fx === 'fogo' && /Aura explosiva: estoura/.test(a.txt) && !c.avisos.some(function (x) { return /Liberação 3/.test(x); }) && a.vamp === 0);
  d.aura = { tipo: 'outra', vamp: 50 }; a = R.aura(d, c); assert.ok(a.vamp === 50 && a.fx === 'sangue');
  d.aura.vamp = 150; assert.strictEqual(R.aura(d, c).vamp, 100);
});

t('Energia Reversa: regeneração por espécie, Restrição, Curandeiro e cérebro danificado', function () {
  var d = R.nova(); d.especie = 'mestico';
  var c = R.calc(d); assert.strictEqual(R.regenLimite(d, c), 0, 'mestiço só com Liberação 5');
  d.maestria.liberacao = 5; c = R.calc(d); assert.strictEqual(R.regenLimite(d, c), 20);
  var m = R.nova('npc-maldicao'); m.grau = 1; c = R.calc(m); assert.strictEqual(R.regenLimite(m, c), 15, 'Maldição Grau 3: 15');
  m.grau = 4; c = R.calc(m); assert.strictEqual(R.regenLimite(m, c), Infinity, 'Especial sem limite');
  assert.strictEqual(R.regenLimite(R.nova(), R.calc(R.nova())), 0, 'humano não tem');
  var r = R.nova(); r.pec = 'rac'; c = R.calc(r);
  assert.strictEqual(R.restRegen(r, c), 0, 'PV cheio não regenera');
  r.dano = { pv: 1 }; c = R.calc(r); assert.strictEqual(R.restRegen(r, c), 2);
  r.dano = { pv: c.pv - 1 }; c = R.calc(r); assert.strictEqual(R.restRegen(r, c), 4, 'abaixo da metade: 4');
  r.dano = { pv: c.pv }; c = R.calc(r); assert.strictEqual(R.restRegen(r, c), 0, 'zerado não regenera');
  r.pec = 'rai'; r.dano = { pv: 1 }; c = R.calc(r); assert.strictEqual(R.restRegen(r, c), 1, 'Inativa: metade');
  var u = R.nova(); u.ear = true; u.espec = 'Curandeiro'; assert.strictEqual(R.curandeiro(u), '1d12');
  u.especAv = true; assert.strictEqual(R.curandeiro(u), '1d20'); u.ear = false; assert.strictEqual(R.curandeiro(u), '');
  var q = R.nova(); q.combate = { revQueima: 7 }; assert.ok(R.travas(q).tec && R.travas(q).por.indexOf('revq') >= 0);
  q.combate.revQueima = 6; assert.ok(!R.travas(q).tec, 'depois de 12 turnos volta a técnica (o domínio espera os 18)');
});

t('Anti-Domínio: o que cada nível abre, Saque Rápido pelo grau e travas', function () {
  var d = R.nova(); d.maestria.antidominio = 2;
  assert.ok(R.anti(d, 'domSimples') && R.anti(d, 'saque') && !R.anti(d, 'lua') && !R.anti(d, 'amplif'));
  d.maestria.antidominio = 3; d.antidom = { a3: 'amplif', a6: 'cesta' };
  assert.ok(R.anti(d, 'amplif') && !R.anti(d, 'cesta'), 'a do nível 6 só no 6');
  d.maestria.antidominio = 6; assert.ok(R.anti(d, 'cesta') && R.anti(d, 'luar'));
  d.antidom.a3 = 'petala'; assert.ok(!R.anti(d, 'petala'), 'Pétala só com clã Zenin, Gojo ou Kamo'); d.cla = 'Kamo'; assert.ok(R.anti(d, 'petala'));
  var c = R.calc(d); assert.deepStrictEqual(R.saque(d, c), { m: 2, cortes: '1', crit: false }, 'Grau 4: 2 m, 1 corte');
  d.grau = 1; c = R.calc(d); assert.deepStrictEqual(R.saque(d, c), { m: 3, cortes: '1', crit: true });
  d.grau = 5; c = R.calc(d); assert.deepStrictEqual(R.saque(d, c), { m: 5, cortes: '1d8', crit: false }, 'Grau 1');
  d.maestria.antidominio = 7; assert.deepStrictEqual(R.saque(d, c), { m: 15, cortes: '1d6', crit: true }, 'potencial máximo');
  var q = R.nova(); q.combate = { amplif: true }; assert.ok(R.travas(q).tec && !R.travas(q).agir);
  q.combate = { cesta: true }; assert.ok(R.travas(q).agir && !R.travas(q).mover);
  q.combate = { petala: true }; assert.ok(R.travas(q).mover && !R.travas(q).tec);
});

t('Barreiras: custo, raio e DT pra romper; Barreira Simples muda de tamanho', function () {
  var d = R.nova();
  assert.deepStrictEqual([R.barreira(d, 'simples').pea, R.barreira(d, 'simples').m, R.barreira(d, 'simples').dt], [4, 5, 15]);
  d.combate = { barM: 2 }; assert.deepStrictEqual([R.barreira(d, 'simples').pea, R.barreira(d, 'simples').dt], [1, 18], '3 m a menos: +3 DT, −3 PEA');
  d.combate = { barM: 1 }; assert.strictEqual(R.barreira(d, 'simples').dt, 18, 'no máximo +3');
  d.combate = { barM: 8 }; assert.deepStrictEqual([R.barreira(d, 'simples').pea, R.barreira(d, 'simples').dt], [7, 12]);
  assert.deepStrictEqual([R.barreira(d, 'cortina').pea, R.barreira(d, 'cortina').dt, R.barreira(d, 'pura').pe, R.barreira(d, 'vazia').m], [6, 18, 4, 0]);
  d.combate.barreira = 'pura'; assert.strictEqual(R.barreira(d).id, 'pura'); assert.strictEqual(R.barreira(R.nova()), null);
});

t('Manobras: requisito de atributo (Restrição usa todas), Reforçar pelo teste, Reflexão Pré-Morte e Hipervelocidade', function () {
  var d = R.nova(); d.attr = { jujutsu: 1, fisico: 4, agilidade: 4, intelecto: 1, carisma: 1 };
  var g = R.manobras(d, R.calc(d), 'g');
  assert.ok(g.indexOf('decepar') >= 0 && g.indexOf('repulsao') >= 0 && g.indexOf('atordoamento') < 0, 'Físico 4: Decepar e Repulsão, não Atordoamento');
  assert.deepStrictEqual(R.manobras(d, R.calc(d), 'l'), ['hiper', 'fantasma']);
  d.pec = 'rac'; assert.strictEqual(R.manobras(d, R.calc(d)).length, Object.keys(R.MANOBRAS).length, 'Restrição Amaldiçoada usa qualquer manobra');
  var v0 = R.calc(R.nova()).vel; d = R.nova(); d.combate = { hiper: true };
  assert.deepStrictEqual([R.calc(d).attr.agilidade, R.calc(d).vel], [2, v0 + 6], 'Hipervelocidade: +1 Agilidade e Velocidade +5');
  assert.deepStrictEqual(R.reforco({ total: 10 }, 15, 30, 40), { pea: 5, tira: 5, lim: 5, mult: 1 }, 'abaixo do ataque: até 5');
  assert.strictEqual(R.reforco({ total: 15 }, 15, 30, 40).tira, 10, 'empatado: até 10');
  assert.deepStrictEqual(R.reforco({ total: 18 }, 15, 12, 40), { pea: 12, tira: 12, lim: 20, mult: 1 }, 'acima: gasta só o que o dano pede');
  assert.deepStrictEqual(R.reforco({ total: 20, critico: true }, 25, 30, 40), { pea: 15, tira: 30, lim: 25, mult: 2 }, 'crítico: cada PEA tira 2');
  assert.strictEqual(R.reforco({ total: 18 }, 10, 30, 3).pea, 3, 'não passa do PEA livre');
  assert.strictEqual(R.reforco({ total: 2, falha: true }, 10, 30, 40).tira, 0, 'falha crítica não reforça');
  d = R.nova(); d.especie = 'humano'; assert.ok(R.reflexao(d));
  d.reflexao = true; assert.ok(!R.reflexao(d), 'só uma vez');
  d = R.nova(); d.especie = 'maldicao'; assert.ok(!R.reflexao(d), 'Maldição não tem');
});

t('Condições que faltavam: Sem perna, Sem braço, Selado, Molhado com fogo, raio e gelo', function () {
  var d = R.nova(); d.cond = { semperna: true };
  assert.strictEqual(R.velAtual(d, 13), 7, 'Sem perna: metade, pra cima');
  d.cond.caido = true; assert.strictEqual(R.velAtual(d, 13), 5, 'desconta antes de dividir');
  d.cond = { sembraco: true, envenenado: true }; assert.strictEqual(R.penal(d, 'fisico'), -5);
  d.cond = { selado: true }; var tv = R.travas(d); assert.ok(tv.mover && tv.agir && tv.reagir);
  d.cond = { molhado: true };
  assert.deepStrictEqual([R.molhado(d, 'fogo', 15).v, R.molhado(d, 'raio', 15).v, R.molhado(d, 'gelo', 10).v, R.molhado(d, 'corte', 10).v], [7, 22, 15, 10]);
  assert.strictEqual(R.molhado(R.nova(), 'fogo', 15).v, 15, 'seco não muda');
  assert.ok(globalThis.DADOS.CONDICOES.some(function (c) { return c.id === 'confuso' && c.inicio && c.inicio.dt === 14 && c.inicio.d6; }));
});

console.log('\n' + certos + ' certos, ' + errados + ' errados');
process.exit(errados ? 1 : 0);
