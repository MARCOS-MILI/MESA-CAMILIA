/* Contas da ficha do Camellia 2.1. Funções puras: rodam no navegador e no node (testes/regras.test.js).
   O resumo das regras está em docs/REGRAS-DO-SISTEMA.md. */
(function (g) {
  'use strict';
  var D = g.DADOS || (typeof require === 'function' ? (require('./dados.js'), g.DADOS) : null);

  function n(v, def) { v = Number(v); return isFinite(v) ? v : (def === undefined ? 0 : def); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function novoId() { return Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 7); }
  function obj(o) { return o && typeof o === 'object' && !Array.isArray(o); }

  /* mapa {id: item} vira lista ordenada (campo o, depois id) */
  function lista(m) {
    return Object.keys(m || {}).filter(function (k) { return obj(m[k]); })
      .map(function (k) { return Object.assign({ id: k }, m[k]); })
      .sort(function (a, b) { return n(a.o) - n(b.o) || (a.id < b.id ? -1 : 1); });
  }

  function nova(tipo) {
    var npc = tipo === 'npc' || tipo === 'npc-maldicao';
    var r = {
      v: 1,
      nome: npc ? (tipo === 'npc-maldicao' ? 'Maldição' : 'NPC') : '',
      jogador: '', foto: '',
      especie: tipo === 'npc-maldicao' ? 'maldicao' : 'humano',
      grau: 0, pec: 'nenhuma', escola: '', cla: '', espec: '', especAv: false,
      ear: false, nucleos: 1,
      attr: { jujutsu: 1, fisico: 1, agilidade: 1, intelecto: 1, carisma: 1 },
      gemeo: { morto: false, pea: 0 },
      trocas: { pv: 0, pea: 0, pe: 0 },
      ajuste: { pv: 0, pea: 0, pe: 0, vel: 0, pm: 0, pa: 0, pt: 0 },
      alma: 0,
      dano: { pv: 0, pea: 0, pe: 0 },
      cond: {}, condExtra: '',
      maestria: { liberacao: 1, antidominio: 0, barreiras: 0, shikigami: 0 },
      inata: { nome: '', texto: '' },
      tecnicas: {}, marcial: {}, votos: {}, repertorio: {}, equip: {}, shikigamis: {}, mechas: {},
      almaVis: { reforcar: false, contorno: false }, encarnacao: false,
      combate: { fort: 0, limax: false, arma: '' },
      dinheiro: 0,
      notas: ''
    };
    if (tipo === 'npc-maldicao') r.malTipo = 'vingativo';
    return r;
  }

  /* completa o que faltar com o padrão e troca listas por mapas com id */
  function normalizar(d) {
    var base = nova(d && d.especie === 'maldicao' ? 'npc-maldicao' : 'pj');
    delete base.malTipo;
    function fundir(alvo, fonte) {
      Object.keys(fonte).forEach(function (k) {
        var v = fonte[k];
        if (v === null || v === undefined) return;
        if (Array.isArray(v)) {
          var m = {};
          v.forEach(function (it, i) { if (it !== null && it !== undefined) m[novoId() + i] = obj(it) ? Object.assign({ o: i }, it) : { t: String(it), o: i }; });
          alvo[k] = m;
        } else if (obj(v) && obj(alvo[k])) fundir(alvo[k], v);
        else alvo[k] = v;
      });
    }
    if (obj(d)) fundir(base, d);
    if (!D.ESPECIES[base.especie]) base.especie = 'humano';
    if (!D.PECULIARIDADES[base.pec]) base.pec = 'nenhuma';
    return base;
  }

  function contexto(d) {
    var esp = D.ESPECIES[d.especie] || D.ESPECIES.humano;
    if (esp.tipos) {
      var tp = esp.tipos[d.malTipo];
      esp = Object.assign({}, esp, tp ? { base: tp.base, grau: tp.grau, tipo: tp } : { semTipo: true });
    }
    var pec = D.PECULIARIDADES[d.pec] || D.PECULIARIDADES.nenhuma;
    var graus = esp.maldicao ? D.GRAUS_MALDICAO : D.GRAUS;
    var gi = clamp(Math.round(n(d.grau)), 0, graus.length - 1);
    return { esp: esp, pec: pec, graus: graus, gi: gi, grau: graus[gi] };
  }

  function custoEscada(qtd, primeiro, depois) { return qtd > 0 ? primeiro + depois * (qtd - 1) : 0; }

  /* custo e números de uma técnica. opt: {seisolhos, limax} */
  function tecnica(t, opt) {
    opt = opt || {};
    var L = t.lim || {};
    var c = n(L.custo), e = n(L.exaustao), dr = n(L.drenagem), r = n(L.recarga), o = n(L.outras), cc = n(L.concentracao), im = n(L.imprecisao);
    var mel = n(t.melhorias);
    var r0 = {
      pea: 10 + custoEscada(c, 4, 2),
      pe: 1 + custoEscada(e, 2, 1),
      drenagem: custoEscada(dr, 2, 1),
      recarga: custoEscada(r, 2, 1),
      alcance: 2 + 2 * n(t.alcance),
      duracao: 2 + 2 * n(t.duracao),
      limitacoes: c + e + dr + r + o + cc + im,
      efeitos: 2 + c + e + dr + r + o + cc + im + mel,
      /* Concentração: só solta N turnos depois; Imprecisão: no 1d6, até N falha */
      conc: clamp(Math.round(cc), 0, 5), imprecisao: clamp(Math.round(im), 0, 5),
      usados: n(t.nEfeitos) + n(t.alcance) + n(t.duracao),
      pt: (t.max ? 2 : 1) + mel + (t.reversao ? 1 : 0)
    };
    if (t.max) { r0.pea += 8; r0.pe += 3; r0.recarga += 6; r0.efeitos += 4; }
    /* custo de PEA combinado com o mestre (ex.: técnica paga em PV); vazio segue a conta */
    if (t.peaFixo !== undefined && t.peaFixo !== null && String(t.peaFixo).trim() !== '' && isFinite(Number(t.peaFixo))) r0.pea = Math.max(0, Number(t.peaFixo));
    if (opt.seisolhos) { r0.pea = Math.ceil(r0.pea / 2); r0.drenagem = Math.ceil(r0.drenagem / 2); }
    /* Liberação Máxima: dobra o custo e todos os valores (alcance e duração também; o dano dobra no ataque) */
    if (opt.limax) { r0.pea *= 2; r0.pe *= 2; r0.drenagem *= 2; r0.alcance *= 2; r0.duracao *= 2; }
    return r0;
  }

  function shikigami(s) {
    var e = clamp(Math.round(n(s.estagio)), 0, 2);
    var A = s.attr || {};
    var a = { jujutsu: n(A.jujutsu, 1), fisico: n(A.fisico, 1), agilidade: n(A.agilidade, 1) };
    var zerados = 0, gasto = 0, avisos = [];
    Object.keys(a).forEach(function (k) {
      a[k] = clamp(a[k], 0, 99);
      if (a[k] === 0) zerados++; else gasto += a[k] - 1;
      if (a[k] > 3) avisos.push('Atributo acima de 3.');
    });
    if (zerados > 1) avisos.push('Só dá pra zerar um atributo.');
    var paTotal = 3 + (e >= 1 ? 1 : 0) + (zerados ? 1 : 0);
    if (gasto > paTotal) avisos.push('Gastou ' + gasto + ' PA de ' + paTotal + '.');
    var F = a.fisico, Ag = a.agilidade;
    var pv = 8 + 4 * F + (e >= 1 ? 3 + F : 0) + (e >= 2 ? 5 + F : 0);
    var pe = 4 + Ag + (e >= 1 ? 2 : 0) + (e >= 2 ? 3 : 0);
    var dn = s.dano || {};
    var S = D.SHIKIGAMI;
    /* ações pré-definidas: uma no Simples, +1 por estágio; só uma encantada (Jujutsu), o resto é física */
    var pre = lista(s.pre).map(shAcao);
    if (pre.length > S.acoes[e]) avisos.push('Tem ' + pre.length + ' ações pré-definidas; ' + D.SHIKIGAMI.estagios[e] + ' tem ' + S.acoes[e] + '.');
    if (pre.filter(function (x) { return x.encantada; }).length > 1) avisos.push('Só pode ter uma ação encantada.');
    return {
      estagio: e, attr: a, pa: { total: paTotal, gasto: gasto },
      pv: pv, pe: pe, vel: 10 + Ag,
      /* golpe simples: dano padrão do livro (Físico d4), não é ação pré-definida e não gasta PE */
      golpe: Math.max(1, F) + 'd4', pre: pre,
      atual: { pv: clamp(pv - n(dn.pv), 0, pv), pe: clamp(pe - n(dn.pe), 0, pe) },
      invocar: { pea: S.invocarPEA[e], pe: S.invocarPE[e], parcialPEA: Math.ceil(S.invocarPEA[e] / 2), parcialPE: Math.ceil(S.invocarPE[e] / 2) },
      acoes: S.acoes[e], avisos: avisos
    };
  }

  /* ação pré-definida do shikigami: custa em PE o número de efeitos. Física acerta com Físico, encantada com Jujutsu.
     Dano: o dado dela (vazio = sem dano). Condição, dano por turno e empurrão saem do texto, como na técnica. */
  function shAcao(a) {
    a = a || {};
    var det = detectar(a, null), enc = a.tipo === 'encantada';
    var cond = D.CONDICOES.some(function (c) { return c.id === det.cond; }) ? det.cond : '';
    var cont = det.contDado && rolar(det.contDado) ? { nome: String(det.contNome || 'Dano por turno').slice(0, 20), dado: det.contDado, t: clamp(Math.round(n(det.contT)) || 1, 1, 20), ate: '' } : null;
    var dado = a.dado && rolar(a.dado) ? String(a.dado) : '', emp = clamp(Math.round(n(det.empurra)), 0, 10);
    return { id: a.id, nome: String(a.nome || 'Ação'), custo: clamp(Math.round(n(a.efeitos, 1)), 1, 9), atk: enc ? 'jujutsu' : 'fisico', encantada: enc,
      dado: dado, cond: cond, condT: cond ? clamp(Math.round(n(det.condT)) || 1, 1, 20) : 0, cont: cont, empurra: emp,
      alcance: clamp(Math.round(n(a.alcance)), 0, 60), ataque: !!(dado || cond || cont || emp), texto: String(a.texto || '') };
  }

  function mecha(m) {
    var M = D.MECHA;
    var nv = clamp(Math.round(n(m.nivel, 1)), 1, 3);
    var pot = n(m.pot, 1), mob = n(m.mob, 1);
    var lim = M.limites[nv - 1], altura = M.altura[nv - 1];
    var avisos = [];
    var pontos = 4 * nv, gasto = (pot - 1) + (mob - 1);
    if (gasto > pontos) avisos.push('Gastou ' + gasto + ' pontos de ' + pontos + '.');
    if (pot > lim || mob > lim) avisos.push('Limite do nível ' + nv + ' é ' + lim + '.');
    var armas = lista(m.armas), soma = 0;
    var maxArmas = 1 + n(m.membros);
    var calcArmas = armas.map(function (a) {
      var p = Math.max(0, n(a.pot, 1)); soma += p;
      var dado = a.tipo === 'corpo' ? mob + 'd6+' + p : a.tipo === 'longa' ? p + 'd6-' + altura : p + 'd8';
      return { id: a.id, nome: a.nome, tipo: a.tipo, pot: p, dado: dado };
    });
    if (soma > pot) avisos.push('As armas dividem ' + soma + ' de Potência, mas o mecha tem ' + pot + '.');
    if (armas.length > maxArmas) avisos.push('Cabem ' + maxArmas + ' armas (1 + membros).');
    var modulos = 2 + n(m.torso) + (nv - 1) * Math.floor(mob / 2);
    if (lista(m.modulos).length > modulos) avisos.push('Cabem ' + modulos + ' módulos.');
    return {
      nivel: nv, pot: pot, mob: mob, limite: lim, pontos: pontos, gasto: gasto,
      altura: altura, resistencia: M.resistencia[nv - 1], modulos: modulos, maxArmas: maxArmas,
      armas: calcArmas, pm: 3 + (nv - 1), ativarModulo: 15, avisos: avisos
    };
  }

  function calc(d) {
    var cx = contexto(d), esp = cx.esp, pec = cx.pec, G = cx.grau, gi = cx.gi;
    var avisos = [];
    if (esp.semTipo) avisos.push('Escolha a classificação da maldição: PV, PEA e PE do livro dependem dela.');
    if (esp.semPec && d.pec && d.pec !== 'nenhuma') avisos.push(esp.nome + ' não tem peculiaridade.');
    if (pec.soHumano && d.especie !== 'humano') avisos.push(pec.nome + ' só pode ser Humano.');

    /* atributos efetivos e limites */
    var a = {}, lim = {}, paGasto = 0, acima = 0;
    var zera = pec.zera || [], bonus = pec.bonus || {};
    D.ATRIBUTOS.forEach(function (at) {
      var k = at.id, bruto = Math.max(1, n(d.attr && d.attr[k], 1));
      var l = D.LIMITE_NATURAL;
      if (esp.limites[k] !== undefined) l = esp.limites[k];
      if (pec.limites && pec.limites[k] !== undefined) l = pec.limites[k];
      lim[k] = l;
      if (pec.fixos) bruto = 1;
      else paGasto += bruto - 1;
      var v = bruto + n(bonus[k]);
      if (zera.indexOf(k) >= 0) v = 0;
      a[k] = v;
      if (l && v > l) acima += v - l;
    });
    if (acima > (d.ear ? 1 : 0)) avisos.push('Atributo acima do limite.');

    /* PA */
    var paExtra = 0, cheios = 0, semis = 0;
    for (var i = 1; i <= gi; i++) { if (cx.graus[i].cheio) cheios++; if (cx.graus[i].semInata) semis++; }
    if (d.pec === 'gemeo') paExtra += d.gemeo && d.gemeo.morto ? 1 : -1;
    if (d.pec === 'rac') paExtra += cheios;
    if (d.pec === 'rf') paExtra += 2 * gi;
    if (d.pec === 'seminata') paExtra += 2;
    if (esp.nucleos && n(d.nucleos, 1) === 1) paExtra += 2;
    var earPermitida = !esp.semEAR && !pec.semEAR;
    var paTotal = pec.fixos ? 0 : G.pa + paExtra + n(d.ajuste && d.ajuste.pa) + (d.ear && earPermitida ? 1 : 0);
    if (paGasto > paTotal) avisos.push('Gastou ' + paGasto + ' PA de ' + paTotal + '.');
    if (d.ear && !earPermitida) avisos.push((pec.semEAR ? pec.nome : esp.nome) + ' não aprende Energia Reversa.');

    /* PV, PEA, PE */
    var aj = d.ajuste || {}, tr = d.trocas || {}, gr = esp.grau, m = gi;
    var pv = esp.base[0] + 8 * a.fisico + m * (gr.pv[0] + a[gr.pv[1]]) + D.TROCA.pv * n(tr.pv) + n(aj.pv) - n(d.alma);
    var pea = esp.base[1] + 6 * a.jujutsu + m * (gr.pea[0] + a[gr.pea[1]]) + D.TROCA.pea * n(tr.pea) + n(aj.pea);
    var pe = esp.base[2] + a.agilidade + 2 * a.intelecto + 2 * a.carisma + m * (gr.pe[0] + a[gr.pe[1]]) + D.TROCA.pe * n(tr.pe) + n(aj.pe);
    var gem = d.gemeo || {};
    if (d.pec === 'rac') pea = 0;
    if (d.pec === 'absurdo') pea = esp.base[1] + n(aj.pea);
    if (d.pec === 'gemeo') pea = gem.morto ? pea * 2 : n(gem.pea) > 0 ? Math.ceil((pea + n(gem.pea)) / 2) : pea;
    if (d.pec === 'rai') pea = Math.floor(n(gem.pea) / 2) + n(aj.pea);
    if (d.pec === 'seisolhos') pea += 40;
    if (d.pec === 'rf') pv = 1;
    if (esp.semPV) pv = 0;
    pv = Math.max(0, pv); pea = Math.max(0, pea); pe = Math.max(0, pe);
    /* 120% de potencial (primeiro Flash Negro da cena, ou Expansão de Domínio): +1 em todos os atributos pros testes, golpes e Velocidade.
       PV, PEA e PE totais não mudam (ver docs). Atributo zerado fixo (Restrição) continua zero. */
    var potencial = !!(d.combate && d.combate.potencial);
    if (potencial) D.ATRIBUTOS.forEach(function (at) { if (zera.indexOf(at.id) < 0) a[at.id] += 1; });
    /* Estado de Hipervelocidade (manobra): +1 de Agilidade pra tudo e Velocidade +5 */
    var hiper = !!(d.combate && d.combate.hiper);
    if (hiper) a.agilidade += 1;

    /* equipamento */
    /* cada item ocupa o espaço dele vezes a quantidade (sem espaço = 1); mochila soma espaços na bagagem */
    var equip = lista(d.equip), carga = 0, pesada = false, mochila = 0;
    equip.forEach(function (it) {
      var q = Math.max(0, n(it.q, 1));
      carga += q * espacoDe(it);
      if (n(it.bagagem) > 0 && q > 0) mochila = Math.max(mochila, n(it.bagagem));
      if (it.pesada) pesada = true;
    });
    carga = Math.round(carga * 10) / 10;
    var bagagem = 3 + a.fisico + mochila;
    if (carga > bagagem) avisos.push('Carregando ' + carga + ' de ' + bagagem + ' na bagagem.');
    var lento = pesada && a.fisico < 5;
    var vel = 10 + a.agilidade + n(aj.vel) - (lento ? 2 : 0) + (hiper ? 5 : 0);

    /* maestria e PM */
    var ma = d.maestria || {};
    var libIni = pec.semMaestria ? 0 : d.pec === 'seisolhos' ? 2 : 1;
    var lib = pec.semMaestria ? 0 : Math.max(n(ma.liberacao), libIni);
    var itensPM = [];
    function pm(nome, v) { if (v) itensPM.push({ nome: nome, v: v }); return v; }
    var pmGasto = pm('Liberação', lib - libIni) + pm('Anti-Domínio', n(ma.antidominio)) + pm('Barreiras', n(ma.barreiras)) + pm('Shikigamis', n(ma.shikigami));
    pmGasto += pm('Especialização avançada', d.especAv ? 2 : 0);
    lista(d.mechas).forEach(function (me) { pmGasto += pm('Mecha ' + (me.nome || ''), 3 + clamp(Math.round(n(me.nivel, 1)), 1, 3) - 1); });
    lista(d.marcial).forEach(function (gm) { pmGasto += pm('Golpe ' + (gm.nome || ''), 2 + n(gm.melhorias)); });
    /* Propriedade de Aura: abre na Liberação 3 e custa 1 PM */
    pmGasto += pm('Propriedade de Aura', d.aura && d.aura.tipo ? 1 : 0);
    if (d.aura && d.aura.tipo && lib < 3) avisos.push('Propriedade de Aura pede Liberação 3.');
    pmGasto += pm('Trocas', n(tr.pv) + n(tr.pea) + n(tr.pe));
    var pmTotal = G.pm + (d.pec === 'seminata' ? semis : 0) + n(aj.pm);
    if (pmGasto > pmTotal) avisos.push('Gastou ' + pmGasto + ' PM de ' + pmTotal + '.');
    if (pec.semMaestria && (n(ma.liberacao) > 1 || n(ma.antidominio) + n(ma.barreiras) + n(ma.shikigami) > 0)) avisos.push(pec.nome + ' não tem maestria.');
    if (d.especAv && G.nivel < 4) avisos.push('Especialização avançada só a partir do Semi-Grau 1.');
    D.MAESTRIAS.forEach(function (tr0) {
      var nv = tr0.id === 'liberacao' ? lib : n(ma[tr0.id]);
      tr0.niveis.forEach(function (lv, i) {
        if (i >= nv) return;
        var falta = [];
        if (lv.grau && G.nivel < lv.grau) falta.push(D.GRAUS[lv.grau].nome);
        if (lv.jujutsu && a.jujutsu < lv.jujutsu) falta.push('Jujutsu ' + lv.jujutsu);
        if (falta.length) avisos.push(tr0.nome + ' ' + (i + 1) + ' (' + lv.t + ') pede ' + falta.join(' e ') + '.');
      });
    });

    /* técnicas e PT */
    var opt = { seisolhos: d.pec === 'seisolhos', limax: !!(d.combate && d.combate.limax) };
    var tecs = {}, ptGasto = 0, maximas = 0;
    lista(d.tecnicas).forEach(function (t) {
      var c = tecnica(t, opt);
      tecs[t.id] = c; ptGasto += c.pt;
      if (t.max) maximas++;
      if (c.usados > c.efeitos) avisos.push((t.nome || 'Técnica') + ': usa ' + c.usados + ' efeitos de ' + c.efeitos + '.');
      if (t.reversao && !(d.ear && earPermitida)) avisos.push((t.nome || 'Técnica') + ': reversão precisa de Energia Reversa.');
    });
    if (maximas && lib < 6) avisos.push('Técnica Máxima pede Liberação 6.');
    if (maximas > 1) avisos.push('Só pode ter uma Técnica Máxima.');
    var ptTotal = lib + n(aj.pt);
    if (ptGasto > ptTotal) avisos.push('As técnicas gastam ' + ptGasto + ' PT de ' + ptTotal + '.');
    if (opt.limax && lib < 4) avisos.push('Liberação Máxima pede Liberação 4.');

    /* shikigamis */
    var shs = lista(d.shikigamis), shCalc = {};
    var nvSh = n(ma.shikigami);
    shs.forEach(function (s, i) {
      var c = shikigami(s); shCalc[s.id] = c;
      var pede = D.SHIKIGAMI.maestria[c.estagio][Math.min(i, 1)];
      if (i > 1) avisos.push('Só cabem dois shikigamis.');
      else if (nvSh < pede) avisos.push((s.nome || 'Shikigami') + ' (' + D.SHIKIGAMI.estagios[c.estagio] + ') pede Shikigamis ' + pede + '.');
    });

    var dn = d.dano || {};
    var restrito = !!pec.restricao || !!esp.livreDoMinimo;
    var fort = clamp(n(d.combate && d.combate.fort), 0, 18);
    return {
      esp: esp, pec: pec, grau: G, gi: gi, graus: cx.graus,
      attr: a, limites: lim, semPV: !!esp.semPV,
      pv: pv, pea: pea, pe: pe, vel: vel,
      atual: { pv: clamp(pv - n(dn.pv), 0, pv), pea: clamp(pea - n(dn.pea), 0, pea), pe: clamp(pe - n(dn.pe), 0, pe) },
      pa: { total: paTotal, gasto: paGasto },
      pm: { total: pmTotal, gasto: pmGasto, itens: itensPM },
      pt: { total: ptTotal, gasto: ptGasto },
      lib: lib, libIni: libIni, earPermitida: earPermitida, ear: !!d.ear && earPermitida,
      livreDoMinimo: restrito,
      bagagem: bagagem, carga: carga, lento: lento,
      fort: fort, potencial: potencial,
      desarmado: Math.max(1, a.fisico) + Math.floor(fort / 6) + 'd4', soco: Math.max(1, a.fisico) + 'd4',
      flash: (3 * lib + fort) * 2,
      tecnicas: tecs, shikigamis: shCalc,
      avisos: avisos
    };
  }

  /* soma delta a PV, PEA ou PE. gasto: é custo (PEA não passa de 1). Devolve o novo dano e o que aconteceu. */
  function mudar(d, c, rec, delta, gasto) {
    var total = c[rec], atual = c.atual[rec];
    var res = { eventos: [], erro: '' };
    if (gasto && delta < 0 && rec === 'pea' && !c.livreDoMinimo && atual + delta < 1) {
      res.erro = 'Não dá: o PEA não pode ficar abaixo de 1 ao gastar.';
      res.atual = atual; res.dano = total - atual;
      return res;
    }
    if (gasto && delta < 0 && atual + delta < 0) {
      res.erro = 'Não tem ' + rec.toUpperCase() + ' suficiente.';
      res.atual = atual; res.dano = total - atual;
      return res;
    }
    var novo = clamp(atual + delta, 0, total);
    if (rec === 'pv' && !gasto && -delta >= 60) res.eventos.push('morte');
    if (rec === 'pv' && novo === 0 && atual > 0) res.eventos.push('premorte');
    if (rec === 'pe' && novo === 0 && atual > 0) res.eventos.push('desmaio');
    res.atual = novo; res.dano = total - novo;
    return res;
  }

  /* rolagem: "2d10+4", "3d4", "1d6-2+1d8". rng devolve [0, 1). */
  function rolar(expr, rng) {
    rng = rng || Math.random;
    var s = String(expr || '').replace(/\s+/g, '').toLowerCase();
    if (!s || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(s)) return null;
    var partes = [], total = 0, textos = [];
    s.match(/[+-]?[^+-]+/g).forEach(function (tk, i) {
      var sinal = tk[0] === '-' ? -1 : 1;
      var corpo = tk.replace(/^[+-]/, '');
      var md = corpo.match(/^(\d*)d(\d+)$/);
      var txt;
      if (md) {
        var q = clamp(md[1] === '' ? 1 : n(md[1]), 0, 100), f = clamp(n(md[2]), 1, 1000);
        var vals = [];
        for (var j = 0; j < q; j++) vals.push(1 + Math.floor(rng() * f));
        var soma = vals.reduce(function (x, y) { return x + y; }, 0);
        partes.push({ sinal: sinal, q: q, f: f, vals: vals, soma: soma });
        total += sinal * soma;
        txt = q + 'd' + f + ' (' + (vals.join(', ') || '0') + ')';
      } else {
        var v = n(corpo);
        partes.push({ sinal: sinal, v: v });
        total += sinal * v;
        txt = String(v);
      }
      textos.push((i === 0 ? (sinal < 0 ? '-' : '') : (sinal < 0 ? ' - ' : ' + ')) + txt);
    });
    return { expr: s, total: total, partes: partes, texto: textos.join('') + ' = ' + total };
  }

  /* acrescenta dados ao primeiro NdM da expressão */
  function maisDados(expr, extra) {
    if (!extra) return expr;
    return String(expr).replace(/(\d*)d(\d+)/, function (x, q, f) { return ((q === '' ? 1 : n(q)) + extra) + 'd' + f; });
  }
  /* Carregamento (livro): cada turno carregando sobe o Dano Direto uma categoria (2d6, 2d10, 3d8, 3d12, 4d10, 4d12, 5d12).
     Dado fora da lista ganha +1 dado por nível. */
  var CAT_DANO = ['2d6', '2d10', '3d8', '3d12', '4d10', '4d12', '5d12'];
  function subirDano(expr, k) {
    var e = String(expr || '').replace(/\s+/g, ''); k = Math.max(0, Math.round(n(k)));
    if (!e || !k) return e;
    var m = e.match(/^(\d+d\d+)(.*)$/i), i = m ? CAT_DANO.indexOf(m[1].toLowerCase()) : -1;
    if (i < 0) return maisDados(e, k);
    var j = Math.min(CAT_DANO.length - 1, i + k), x = CAT_DANO[j] + m[2];
    return i + k > j ? maisDados(x, i + k - j) : x;
  }

  /* ---------- ações da vez (livro): 1 Principal + 1 Complementar, ou 2 Complementares, ou 1 Completa. Livres não contam ----------
     ac = {p, c, k, mov}: quantas Principais, Complementares e Completas já foram; mov 'comp' (Andar mais) conta Complementar e 'correr' conta Completa.
     t: 'p', 'c', 'k', 'pc' (Principal + Complementar, o golpe fortificado) ou 'l' (livre) */
  function acUsado(ac) { ac = ac || {}; return { p: n(ac.p), c: n(ac.c) + (ac.mov === 'comp' ? 1 : 0), k: n(ac.k) + (ac.mov === 'correr' ? 1 : 0) }; }
  function acCabe(ac, t) {
    var u = acUsado(ac);
    if (!t || t === 'l') return true;
    if (u.k) return false;
    if (t === 'k' || t === 'pc') return !u.p && !u.c;
    if (t === 'p') return !u.p && u.c <= 1;
    if (t === 'c') return u.p + u.c < 2;
    return true;
  }
  function acFalta(ac) {
    var u = acUsado(ac);
    if (u.k || u.p + u.c >= 2) return '';
    if (u.p) return '1 Complementar';
    if (u.c) return '1 Principal ou 1 Complementar';
    return '1 Principal + 1 Complementar, ou 2 Complementares, ou 1 Completa';
  }
  /* Tempo de Recarga: rc = {r, ate}, usada na rodada r, volta na rodada ate. Devolve quantos turnos faltam (0 = pode usar) */
  function recargaFalta(rc, rodada) {
    rodada = n(rodada);
    if (!rc || !n(rc.ate) || !rodada || rodada < n(rc.r) || rodada >= n(rc.ate)) return 0;
    return Math.max(1, n(rc.ate) - rodada - (rodada === n(rc.r) ? 1 : 0));
  }

  /* regeneração sem teste: Mestiço com Liberação 5 converte até 20 PEA em PV; Maldição, pelo grau (Especial sem limite). 0 = não tem */
  var REGEN_MAL = { g4: 5, g3: 15, g2: 20, g1: 25 };
  function regenLimite(d, c) {
    if (d.especie === 'mestico') return c.lib >= 5 ? 20 : 0;
    if (d.especie === 'maldicao') return REGEN_MAL[c.grau && c.grau.id] || Infinity;
    return 0;
  }
  /* Restrição Amaldiçoada regenera sozinha no começo da vez: 2 PV de 50% pra cima, 4 abaixo; a Inativa 1 e 2 */
  function restRegen(d, c) {
    var k = d.pec === 'rac' ? 1 : d.pec === 'rai' ? 0.5 : 0, a = c.atual.pv;
    return k && !c.semPV && a > 0 && a < c.pv ? (a * 2 >= c.pv ? 2 : 4) * k : 0;
  }
  /* Curandeiro: a cura com energia positiva ganha esse dado de graça (avançada: 1d20) */
  function curandeiro(d) { return d.ear && /curandeir/i.test(d.espec || '') ? (d.especAv ? '1d20' : '1d12') : ''; }

  /* Anti-Domínio: o que fica ligado (PEA e PE por rodada, na vez de quem usa). Nos níveis 3 e 6 a pessoa escolhe uma (d.antidom.a3, a6) */
  var ANTI = {
    domSimples: { nome: 'Domínio Simples', pea: 8, pe: 2 },
    amplif: { nome: 'Amplificação de Domínio', pea: 10, pe: 2, txt: 'técnica que encosta em você é anulada (Grau Especial: só metade); você não usa técnica' },
    cesta: { nome: 'Cesta de Vime Vazia', pea: 8, pe: 2, txt: 'o ataque da expansão completa não te pega (os golpes do dono ainda acertam); não ataca nem usa técnica' },
    petala: { nome: 'Emoção da Pétala Decadente', pea: 10, pe: 3, txt: 'técnica com acerto garantido de domínio é anulada (Grau Especial: só metade); não sai do lugar', cla: /zen.?in|gojo|kamo/i }
  };
  function anti(d, id) {
    var nv = n(d && d.maestria && d.maestria.antidominio), e = (d && d.antidom) || {};
    if (id === 'domSimples') return nv >= 1;
    if (id === 'saque') return nv >= 2;
    if (id === 'lua') return nv >= 4;
    if (id === 'luar') return nv >= 5;
    if (ANTI[id] && ANTI[id].cla && !ANTI[id].cla.test(d.cla || '')) return false;
    return (nv >= 3 && e.a3 === id) || (nv >= 6 && e.a6 === id);
  }
  /* Técnicas de Barreira (fora o domínio): custo por turno, raio e DT pra romper. Uma ligada por vez (d.combate.barreira).
     Barreira Simples muda de tamanho (d.combate.barM): cada metro a menos +1 DT e −1 PEA (até 2 m), a mais −1 DT e +1 PEA (até 15 m) */
  var BARR = {
    simples: { nome: 'Barreira Simples', nv: 1, pea: 4, pe: 0, m: 5, dt: 15, txt: 'protege quem está dentro' },
    cortina: { nome: 'Cortina', nv: 2, pea: 6, pe: 0, m: 30, dt: 18, txt: 'esconde a área e faz noite (lado fraco: DT 12)' },
    vazia: { nome: 'Barreira Vazia', nv: 5, pea: 16, pe: 2, m: 0, dt: 0, txt: 'dimensão paralela que você molda (Jujutsu DT 18)' },
    pura: { nome: 'Barreira Pura', nv: 6, pea: 25, pe: 4, m: 100, dt: 0, txt: 'dano de maldição dentro cai pela metade' }
  };
  function barreira(d, tipo) {
    var k = tipo || (d.combate && d.combate.barreira), B = BARR[k]; if (!B) return null;
    var x = Object.assign({ id: k }, B);
    if (k === 'simples') { var m = clamp(n(d.combate && d.combate.barM) || 5, 2, 15); x.m = m; x.dt = 20 - m; x.pea = m - 1; }
    return x;
  }
  /* Manobras do livro: atributo mínimo e PE. Restrição Amaldiçoada usa qualquer uma.
     k: g = muda o próximo golpe físico; r = junto da reação; l = liga no Status; a = ação no Status. rec: turnos de recarga */
  var MANOBRAS = {
    decepar: { nome: 'Decepar', req: { fisico: 3 }, pe: 5, k: 'g', txt: 'DT 18 pra acertar; acertando, Sangrando até estancar' },
    repulsao: { nome: 'Golpe de Repulsão', req: { fisico: 4 }, pe: 3, k: 'g', txt: 'lança o alvo 1d6 + Físico metros' },
    incapacitador: { nome: 'Golpe Incapacitador', req: { fisico: 4 }, pe: 3, k: 'g', txt: 'Lento (Velocidade -2) por 4 turnos' },
    atordoamento: { nome: 'Golpe de Atordoamento', req: { fisico: 5 }, pe: 3, k: 'g', txt: '+metade do dano; Inconsciente 2 turnos em grau abaixo ou no crítico' },
    sismico: { nome: 'Impacto Sísmico', req: { fisico: 5 }, pe: 4, k: 'g', txt: 'o dano do golpe em todos a Físico metros' },
    arremesso: { nome: 'Arremesso Brutal', req: { fisico: 5 }, pe: 4, k: 'g', txt: 'lança a Físico × 3 metros, dano igual aos metros' },
    decapitar: { nome: 'Decapitar', req: { fisico: 5 }, pe: 8, k: 'g', txt: 'arma cortante e alvo preso (ou você oculto): Intelecto DT 18 e Físico DT 20 zeram o PV' },
    blitz: { nome: 'SpeedBlitz', req: { fisico: 5, agilidade: 5 }, pe: 12, k: 'g', uso1: true, txt: 'Agilidade DT 18 e o golpe vira ataque de oportunidade; uma vez por combate' },
    salto: { nome: 'Super Salto', req: { fisico: 4 }, pe: 2, k: 'r', txt: '+2 no Desviar' },
    saltos: { nome: 'Saltos no Ar', req: { fisico: 5 }, pe: 5, k: 'r', txt: '+Físico no Desviar' },
    reforco: { nome: 'Reforço Automático', req: { intelecto: 4, agilidade: 3 }, pe: 4, k: 'r', rec: 6, txt: 'sem teste, metade do dano; paga essa metade em PEA' },
    hiper: { nome: 'Hipervelocidade', req: { fisico: 4, agilidade: 4 }, pe: 2, k: 'l', rec: 7, txt: '+1 Agilidade e Velocidade +5; 2 PE por turno' },
    instinto: { nome: 'Instinto Automático', req: { intelecto: 4, agilidade: 4 }, pe: 2, k: 'l', rec: 14, txt: 'até a sua próxima vez nada te acerta, a não ser acerto garantido' },
    fantasma: { nome: 'Passos Fantasma', req: { agilidade: 4 }, pe: 4, k: 'l', rec: 6, txt: 'o primeiro que te atacar fica Confuso' },
    dash: { nome: 'Dash', req: { agilidade: 4 }, pe: 4, k: 'a', rec: 6, txt: 'Agilidade DT 15: anda mais 2d10 + Agilidade metros nesta rodada' }
  };
  function manobras(d, c, k) {
    return Object.keys(MANOBRAS).filter(function (id) {
      var M = MANOBRAS[id]; if (k && M.k !== k) return false;
      return d.pec === 'rac' || Object.keys(M.req).every(function (at) { return n(c.attr[at]) >= M.req[at]; });
    });
  }
  /* Reforçar (reação passiva): x = teste do reforço, y = execução do ataque. Limite de PEA: 5 abaixo, 10 empatado, 20 acima,
     25 no crítico (cada PEA tira 2). Gasta o que precisa pra tirar o dano, até o limite e o PEA livre. Falha crítica não reforça. */
  function reforco(x, y, dano, livre) {
    if (x.falha) return { pea: 0, tira: 0, lim: 0, mult: 1 };
    var mult = x.critico ? 2 : 1, lim = x.critico ? 25 : x.total > y ? 20 : x.total === y ? 10 : 5;
    var pea = Math.max(0, Math.min(lim, Math.ceil(n(dano) / mult), n(livre)));
    return { pea: pea, tira: Math.min(n(dano), pea * mult), lim: lim, mult: mult };
  }
  /* Reflexão Pré-Morte: só Humano e Shimuriano que usam energia (Restrição não), uma vez na vida */
  function reflexao(d) { return (d.especie === 'humano' || d.especie === 'shimuriano') && d.pec !== 'rac' && !d.reflexao; }
  /* Saque Rápido pelo grau (nível 0 a 6): raio em m, quantos cortes e se são críticos. Anti-Domínio 7: 15 m, 1d6 críticos */
  var SAQUE = [[2, '1', false], [3, '1', true], [3, '1', true], [3, '1d4', false], [3, '1d4', false], [5, '1d8', false], [5, '1d8', false]];
  function saque(d, c) {
    if (n(d.maestria && d.maestria.antidominio) >= 7) return { m: 15, cortes: '1d6', crit: true };
    var x = SAQUE[clamp(n(c.grau && c.grau.nivel), 0, 6)];
    return { m: x[0], cortes: x[1], crit: x[2] };
  }

  /* Propriedade de Aura de quem tem Liberação 3: texto e efeito no mapa pro golpe (soco, arma, golpe marcial) */
  function aura(d, c) {
    var a = d && d.aura, t = a && D.AURAS.filter(function (x) { return x.id === a.tipo; })[0];
    if (!t || !c || c.lib < 3) return null;
    var nome = String(a.nome || 'Aura ' + t.nome.toLowerCase()).slice(0, 40), vamp = clamp(Math.round(n(a.vamp)), 0, 100);
    return { nome: nome, fx: vamp && t.id === 'outra' ? 'sangue' : t.fx, vamp: vamp,
      txt: nome + (a.efeito ? ': ' + String(a.efeito).slice(0, 120) : '') + ' (reforço simples não segura).' };
  }

  /* teste de atributo: 2d10 + atributo + bônus. Crítico com 20 natural e, regra da mesa (19/12/2026), também com 8+8 e 9+9
     (3% em vez de 1%); ou a partir de cm, da técnica que tem crítico maior */
  function teste(valor, bonus, rng, cm) {
    var r = rolar('2d10', rng), v = r.partes[0].vals;
    var nat = r.total, mod = n(valor) + n(bonus);
    return {
      nat: nat, mod: mod, total: nat + mod, critico: nat >= (n(cm) || 20) || (v[0] === v[1] && v[0] >= 8), falha: nat === 2, dados: v,
      texto: '2d10 (' + r.partes[0].vals.join(', ') + ')' + (mod ? (mod > 0 ? ' + ' : ' - ') + Math.abs(mod) : '') + ' = ' + (nat + mod)
    };
  }

  /* iniciativa: {rodada, turno, ordem: [{id, nome, vel}]} */
  function ordenar(ordem) {
    return (ordem || []).slice().sort(function (a, b) { return n(b.vel) - n(a.vel) || String(a.nome).localeCompare(String(b.nome)); });
  }
  function proximo(c) {
    var t = n(c.turno) + 1, r = n(c.rodada, 1);
    if (t >= (c.ordem || []).length) { t = 0; r++; }
    return { rodada: r, turno: t, ordem: c.ordem || [] };
  }

  /* ---------- o que a técnica faz no alvo ----------
     Campos da técnica (vazios = o site tenta achar no texto): cond (condição que aplica), condT (turnos; 0 = duração da técnica),
     contDado/contT/contNome (dano por turno), empurra (quadrados), precisa (condição que o alvo precisa ter), atk (atributo do acerto),
     uso ('ataque', 'protege' = anula técnica de Jujutsu que acertar quem usou, 'nada' = só gasta e avisa), protUsos (quantos ataques anula; 0 = sem limite)
     e protT (turnos ligada; 0 = até desligar; vazio = duração da técnica). vamp (%): quem usou recupera essa parte do PV que o alvo perder
     (com condição, enquanto ela durar; sem condição, só do golpe). area (raio em metros, 0 = um alvo) e centro ('eu' = em volta de quem usa,
     'alvo' = no alvo escolhido); na área, empurra pra borda se o texto falar em borda. Proteção: anula ('tec' = só técnica de Jujutsu, 'tudo' = qualquer golpe)
     e contra ('dano' ou id de condição: quem atacou leva o dado da técnica de volta). emSi/emSiT: condição em quem usa, ao usar.
     contAte (id de condição): o dano por turno não conta turno, dura enquanto o alvo tiver essa condição (Espinhos nas correntes). */
  var PALAVRAS_COND = [['imobiliz', 'imobilizado'], ['agarr', 'agarrado'], ['atordo', 'atordoado'], ['caíd', 'caido'], ['caid', 'caido'], ['derrub', 'caido'],
    ['anul', 'anulado'], ['incapacit', 'anulado'], ['ceg', 'cego'], ['envenen', 'envenenado'], ['sangr', 'sangrando'], ['queim', 'queimando'], ['amedront', 'amedrontado'], ['lent', 'lento'],
    ['congel', 'congelado'], ['paralis', 'paralisado'], ['confus', 'confuso'], ['eletrific', 'eletrificado'], ['inconsc', 'inconsciente'], ['molhad', 'molhado'],
    ['surd', 'surdo'], ['invis', 'invisivel'], ['ocult', 'oculto'], ['alucin', 'alucinado'], ['sufoc', 'sufocando'], ['selad', 'selado'], ['selam', 'selado']];
  function condDaPalavra(w) {
    w = String(w || '').toLowerCase();
    for (var i = 0; i < PALAVRAS_COND.length; i++) if (w.indexOf(PALAVRAS_COND[i][0]) === 0) return PALAVRAS_COND[i][1];
    return '';
  }
  var RX_COND = /\b(?:aplica|aplicar|deixa(?:\s+o\s+alvo)?)\s+(?:a\s+)?(?:condi[cç][aã]o\s+)?(?:de\s+)?([a-zà-ú]+)/i;
  var RX_PRECISA = /(?:depend[eê]ncia\s*\(\s*alvo|s[oó]\s+(?:funciona|serve|pega)\s+(?:em|no|com)\s+(?:o\s+)?alvo)\s+([a-zà-ú]+)/i;
  var RX_EMPURRA = /empurr[a-zà-ú]*[^.]*?(\d+)\s*(m\b|metros?|quadrados?)/i;
  var RX_ANULA = /(?:incapacit|impede|impossibilit|bloquei)[a-zà-ú]*\s+(?:o\s+alvo\s+)?(?:de\s+)?(?:usar|utilizar)\s+(?:a\s+|sua\s+)?t[eé]cnica/i;
  var RX_PROTEGE = /\b(?:protege|armadura|escudo|barreira)\b|anula[a-zà-ú]*\s+(?:quaisquer\s+|qualquer\s+|os\s+|o\s+|do\s+|dos\s+)?(?:ataques?|golpes?)\b|desvi[a-zà-ú]*\s+(?:de\s+)?(?:golpes|ataques|proj[eé]teis)|(?:dano|golpe|ataque)\s+(?:ser[aá]?\s+|é\s+)?anulad/i;
  var RX_ATE = /at[eé]\s+[^.]*?(?:desativ|deslig|esgot|cancel)/i;
  var RX_UMA_VEZ = /desfeit|desfaz|se\s+quebra|some\s+depois/i;
  var RX_UTIL = /conjur|convoc|invoc|guard[ao]r?|portal|teleport|\bcur[ao]r?\b/i;
  var RX_FERE = /dano|golpe|ataca|acert|fere|ferir|corta|perfura|explo/i;
  var RX_AREA_M = /(?:campo|[aá]rea|raio|zona|c[ií]rculo|onda|explos[aã]o)[^.\n]{0,45}?(\d+)\s*(?:m\b|metros?)/i;
  var RX_AREA = /\bem\s+[aá]rea\b|ataque\s+em\s+[aá]rea/i;
  /* Carregamento (efeito) e Concentração (limitação) escritos na técnica: "Carregamento x2", "Concentração" */
  var RX_CARGA = /carregamento(?:\s*(?:x|n[ií]vel|nv\.?)\s*(\d))?/i, RX_CONC = /concentra[çc][ãa]o(?:\s*(?:x|n[ií]vel|nv\.?)\s*(\d))?/i;
  var RX_PRESOS = /todas\s+as\s+correntes|todos\s+(?:os\s+)?(?:alvos\s+)?(?:que\s+(?:est[aã]o\s+)?)?(?:pres[oa]s|imobilizad)/i;
  var RX_AREA_EU = /no\s+centro|centro\s+(?:dele|de\s+si)|(?:em\s+volta|ao\s+redor)\s+(?:dele|de\s+si|d[oe]\s+usu|de\s+quem\s+usa)|\baura\b/i;
  var RX_JOGA = /arremess|lan[cç]a(?:r|do|dos)?\s+(?:o\s+|a\s+)?(?:alvo|inimigo|oponente|pessoa|longe)|joga(?:r|do)?\s+(?:o\s+|a\s+)?(?:alvo|inimigo|oponente|longe)|\btaca(?:r)?\b/i;
  var RX_FOGO = /pe(?:g|gu)(?:a|ar|e|ou)\s+fogo|em\s+chamas|incendei/i;
  var RX_CONTRA = /causador|quem\s+(?:o\s+|te\s+|lhe\s+)?(?:atac|acert|golpe)|o\s+atacante|devolv[ea]\s+o\s+(?:golpe|ataque)/i;
  var RX_SI = /^[\s(.,:-]{0,4}(?:no|em|ao)\s+(?:pr[oó]prio\s+)?(?:[uú]s[uú][aá]rio|si\b|quem\s+usa|usu[aá]rio)/i;
  var RX_VAMP = /vampiris|roub[a-zà-ú]*\s+(?:a\s+)?vida|recuper[a-zà-ú]*\s[^.\n]*?(?:metade|\d+\s*%)[^.\n]*?dano/i;
  var RX_CONT = /(\d*d\d+)\s+(?:de\s+([a-zà-ú]+)\s+)?(?:de\s+dano\s+)?por\s+turno[^.]*?por\s+(\d+)\s+turnos/i;
  /* "2d6 por turno" sem fim: dura a técnica, ou enquanto o alvo estiver preso (técnica que depende de condição, "permanente", "enquanto") */
  var RX_CONT_SO = /(\d*d\d+)\s+(?:de\s+([a-zà-ú]+)\s+)?(?:de\s+dano\s+)?(?:por|a\s+cada|todo)\s+turno/i;
  var RX_SEMPRE = /permanente|pra\s+sempre|para\s+sempre|enquanto\s+(?:o\s+alvo\s+)?(?:estiver|ficar|continuar)|cont[ií]nuo/i;
  function maiuscula(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  /* lê o texto da técnica (e o trecho da inata que ela cita, tipo "Sangue Predador: ...") */
  /* "Imobilização", "Sangramento (no usuário por 1 turno)": nome de condição solto na lista de efeitos (o do usuário vai pra emSi) */
  function condSolta(ef, r) {
    var achou = [];
    PALAVRAS_COND.forEach(function (p) {
      if (p[1] === 'anulado') return;
      var m = new RegExp('(^|[^a-zà-ú])(' + p[0] + '[a-zà-ú]*)', 'i').exec(ef);
      if (m) achou.push({ i: m.index + m[1].length, fim: m.index + m[0].length, c: p[1] });
    });
    achou.sort(function (a, b) { return a.i - b.i; }).forEach(function (a) {
      var depois = ef.slice(a.fim, a.fim + 50), antes = ef.slice(Math.max(0, a.i - 25), a.i);
      if (/alvo\s*$|depend[eê]ncia[^)]*$/i.test(antes)) return;
      if (RX_SI.test(depois)) { if (!r.emSi) { r.emSi = a.c; var tt = depois.match(/por\s+(\d+)\s+turno/i); r.emSiT = tt ? clamp(n(tt[1]), 1, 20) : 1; } }
      else if (!r.cond) r.cond = a.c;
    });
  }
  function detectar(t, d) {
    var txt = String((t && t.texto) || '') + ' ' + String((t && t.efeitos) || ''), r = {}, m;
    if ((m = txt.match(RX_COND)) && condDaPalavra(m[1])) r.cond = condDaPalavra(m[1]);
    if (!r.cond && RX_ANULA.test(txt)) r.cond = 'anulado';
    condSolta(String((t && t.efeitos) || ''), r);
    if (!r.cond && RX_FOGO.test(txt)) r.cond = 'queimando';
    if (RX_CONTRA.test(txt)) { r.contra = /prensad|imobiliz|pres[oa]\b/i.test(txt) ? 'imobilizado' : /derrub|ca[ií]d/i.test(txt) ? 'caido' : 'dano'; if (r.cond === r.contra) delete r.cond; }
    if ((m = txt.match(RX_AREA_M))) r.area = clamp(n(m[1]), 1, 60);
    else if (RX_AREA.test(txt)) r.area = tecnica(t || {}).alcance;
    if (r.area) r.centro = RX_AREA_EU.test(txt) ? 'eu' : 'alvo';
    if (RX_PRESOS.test(txt)) r.presos = true;
    if ((m = txt.match(RX_PRECISA)) && condDaPalavra(m[1])) r.precisa = condDaPalavra(m[1]);
    if (RX_VAMP.test(txt)) { m = txt.match(/(\d{1,3})\s*%[^.\n]*?dano|\b(metade|ter[cç]o|todo)\b[^.\n]*?dano/i); r.vamp = !m ? 50 : m[1] ? clamp(n(m[1]), 1, 100) : /ter/i.test(m[2]) ? 33 : /todo/i.test(m[2]) ? 100 : 50; }
    if ((m = txt.match(RX_EMPURRA))) r.empurra = Math.max(1, Math.min(10, /^q/i.test(m[2]) ? n(m[1]) : Math.ceil(n(m[1]) / 2)));
    else if (RX_JOGA.test(txt)) r.empurra = 3;
    var fontes = [txt], low = txt.toLowerCase();
    String((d && d.inata && d.inata.texto) || '').split(/\n+/).forEach(function (linha) {
      var p = linha.match(/^\s*([^:]{3,40}):\s*(.+)$/);
      if (p && low.indexOf(p[1].trim().toLowerCase()) >= 0) fontes.push(p[2]);
    });
    for (var i = 0; i < fontes.length; i++) {
      if ((m = fontes[i].match(RX_CONT)) && rolar(m[1])) { r.contDado = m[1]; r.contT = n(m[3]); r.contNome = maiuscula(m[2] || 'Dano por turno'); break; }
    }
    if (!r.contDado && (m = txt.match(RX_CONT_SO)) && rolar(m[1])) {
      var cp = r.precisa && D.CONDICOES.filter(function (c) { return c.id === r.precisa; })[0];
      /* alvo preso leva +1 dado (a própria descrição costuma dizer) */
      r.contDado = cp && cp.maisDado ? maisDados(m[1], 1) : m[1];
      r.contNome = maiuscula(m[2] || String((t && t.nome) || '').split(':').pop().replace(/[.\s]+$/, '').trim().slice(0, 20) || 'Dano por turno');
      if (r.precisa && (cp && cp.soltar || RX_SEMPRE.test(txt))) { r.contAte = r.precisa; r.contT = 0; }
      else r.contT = tecnica(t || {}).duracao;
    }
    /* sem nada pra pôr no alvo: técnica que protege, ou que só conjura/convoca */
    if (!r.cond && !r.contDado && !r.empurra && !r.area) {
      if (RX_PROTEGE.test(txt) || r.contra) {
        r.uso = 'protege'; r.anula = /jujutsu/i.test(txt) ? 'tec' : 'tudo';
        if (RX_UMA_VEZ.test(txt) || r.contra) r.protUsos = 1;
        if (RX_ATE.test(txt)) r.protT = 0; else if (/segundos?\b/i.test(txt)) r.protT = 1;
      }
      else if (RX_UTIL.test(txt) && !RX_FERE.test(String((t && t.efeitos) || ''))) r.uso = 'nada';
    }
    if (r.uso !== 'protege') delete r.contra;
    if ((m = String((t && t.efeitos) || '').match(RX_CARGA))) r.carga = clamp(n(m[1]) || 1, 1, 5);
    if ((m = txt.match(RX_CONC))) r.conc = clamp(n(m[1]) || 1, 1, 5);
    return r;
  }
  /* alcance de uma arma em metros (0 = corpo a corpo): o campo alcance, "Alcance de 15 metros", ou arma de tiro sem número (20 m) */
  function alcanceArma(it) {
    if (it && n(it.alcance) > 0) return clamp(Math.round(n(it.alcance)), 1, 200);
    if (it && typeof it.alcance === 'number') return 0;
    var s = String((it && it.nome) || '') + ' ' + String((it && it.texto) || ''), m = s.match(/alcance\s+(?:de\s+)?(\d+)\s*(?:m\b|metros?)/i);
    if (m) return clamp(n(m[1]), 1, 200);
    return /pistola|rev[oó]lver|rifle|fuzil|espingarda|\barco\b|besta|arremess|disparo|tiro/i.test(s) ? 20 : 0;
  }
  /* ---------- equipamento e loja ---------- */
  function espacoDe(it) { return it && it.espaco !== undefined && it.espaco !== '' && it.espaco !== null ? Math.max(0, n(it.espaco)) : 1; }
  /* grau da arma amaldiçoada (DADOS.AMALD), ou null se for comum */
  function armaGrau(it) { var gid = it && it.grau; return gid ? D.AMALD.filter(function (x) { return x.id === gid; })[0] || null : null; }
  /* arma branca soma o Físico no dano: o campo branca manda; sem ele, tudo que não é de longe */
  function armaBranca(it) { return it && typeof it.branca === 'boolean' ? it.branca : !alcanceArma(it); }
  /* dano completo da arma: o dado + dado a mais (Forjador avançado) + melhorias de dano + bônus amaldiçoado do grau */
  function armaDado(it) {
    if (!it || !it.dado || !rolar(it.dado)) return it && it.dado ? String(it.dado) : '';
    var e = maisDados(String(it.dado).replace(/\s+/g, ''), clamp(Math.round(n(it.mais)), 0, 5));
    lista(it.melh).forEach(function (m) { var x = String(m.dano || '').replace(/\s+/g, ''); if (x && rolar(x.replace(/^\+/, ''))) e += (/^[+-]/.test(x) ? '' : '+') + x; });
    var gr = armaGrau(it);
    if (gr && gr.dado) e += '+' + gr.dado;
    return e;
  }
  /* modificador no teste de acerto do golpe com esta arma (qual = 'punho' ou o item): devolve {atk, txt} */
  function manuseio(it, c, d) {
    var atk = 0, txt = [], restr = !!(c && c.pec && c.pec.restricao), forj = /forjador/i.test(String((d && d.espec) || ''));
    if (it && typeof it === 'object') {
      lista(it.melh).forEach(function (m) { if (n(m.atk)) { atk += n(m.atk); txt.push((m.nome || 'Melhoria') + ' ' + (n(m.atk) > 0 ? '+' : '') + n(m.atk)); } });
      if (it.pesada && c && c.attr && c.attr.fisico < 5) { atk -= 3; txt.push('arma pesada com Físico menor que 5: -3'); }
      var gr = armaGrau(it), meu = c && c.grau ? n(c.grau.nivel) : 0;
      if (gr && !restr && gr.nivel - meu > 1) { var p = 2 * (gr.nivel - meu - 1); atk -= p; txt.push('arma ' + gr.nome + ', acima do que ' + (c.grau.nome || 'o grau') + ' maneja: -' + p); }
      if (forj && !gr) { atk -= 2; txt.push('Forjador com arma não amaldiçoada: -2'); }
    } else if (forj) { atk -= 2; txt.push('Forjador desarmado: -2'); }
    return { atk: atk, txt: txt.join('; ') };
  }
  /* pode comprar (e manejar sem penalidade) arma desse grau: até 1 acima do grau de quem compra. Restrição Amaldiçoada maneja qualquer uma */
  function podeGrau(gid, c) {
    var gr = D.AMALD.filter(function (x) { return x.id === gid; })[0];
    if (!gr || (c && c.pec && c.pec.restricao)) return true;
    return gr.nivel <= (c && c.grau ? n(c.grau.nivel) : 0) + 1;
  }
  /* ienes com ponto de milhar: 17000 -> "17.000¥" */
  function iene(v) { var x = Math.round(n(v)); return (x < 0 ? '-' : '') + String(Math.abs(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '¥'; }

  /* forma de usar a técnica (t.formas.{id}): troca só o que acontece no alvo (condição, dano por turno, empurrão, sem dano).
     Dado, alcance, área e custo continuam os da técnica. carrega: gasta e espera uma rodada antes de soltar (ataque.js) */
  function tecForma(t, fid) {
    var fm = fid && t && t.formas && t.formas[fid]; if (!fm) return t;
    var x = Object.assign({}, t);
    x.cond = fm.cond || ''; x.condT = n(fm.condT); x.contDado = fm.contDado || ''; x.contT = n(fm.contT); x.contNome = fm.contNome || ''; x.contAte = '';
    x.empurra = n(fm.empurra);
    if (n(fm.critMin)) x.critMin = fm.critMin;
    if (fm.flash !== undefined) x.flash = fm.flash;
    if (fm.semDano) { x.dado = ''; x.comGolpe = ''; }
    if (!x.uso && (fm.semDano || fm.cond || fm.contDado || n(fm.empurra))) x.uso = 'ataque';
    return x;
  }
  function tecAlvo(t0, d, fid) {
    var t = tecForma(t0, fid);
    var lm = !!(d && d.combate && d.combate.limax), x2 = lm ? 2 : 1;
    var det = detectar(t, d), tc = tecnica(t, { limax: lm });
    function v(k) { return t[k] !== undefined && t[k] !== null ? t[k] : det[k]; }
    var ids = D.CONDICOES.map(function (c) { return c.id; });
    var cond = String(v('cond') || ''), precisa = String(v('precisa') || ''), contDado = String(v('contDado') || '').trim();
    if (ids.indexOf(cond) < 0) cond = '';
    if (ids.indexOf(precisa) < 0) precisa = '';
    var contAte = String(v('contAte') || '');
    if (ids.indexOf(contAte) < 0) contAte = '';
    var cont = contDado && rolar(contDado) ? { nome: String(v('contNome') || 'Dano por turno').slice(0, 20), dado: contDado, t: contAte ? 0 : clamp(n(v('contT')) ? Math.round(n(v('contT'))) * x2 : tc.duracao, 1, 20), ate: contAte } : null;
    var dado = t.dado && rolar(t.dado) ? String(t.dado) : '', emp = clamp(Math.round(n(v('empurra'))), 0, 10);
    var atk = D.ATRIBUTOS.some(function (a) { return a.id === t.atk; }) ? t.atk : 'jujutsu';
    var area = clamp(Math.round(n(v('area'))) * x2, 0, 60), txt = String(t.texto || '') + ' ' + String(t.efeitos || '');
    var presos = !!v('presos'), cg = String(t.comGolpe || '');
    var USOS = ['ataque', 'protege', 'nada'], uso = USOS.indexOf(t.uso) >= 0 ? t.uso : (cond || cont || emp || area || presos || cg) ? 'ataque' : det.uso || (dado ? 'ataque' : 'nada');
    /* Concentração (limitação, ou escrita no texto) e Carregamento (efeito): a técnica gasta agora e só sai depois */
    var L = t.lim || {}, conc = n(L.concentracao) ? clamp(Math.round(n(L.concentracao)), 1, 5) : clamp(n(det.conc), 0, 5), carga = clamp(Math.round(n(v('carga'))), 0, 5);
    var emSi = String(v('emSi') || ''), contra = String(v('contra') || '');
    if (ids.indexOf(emSi) < 0) emSi = '';
    if (contra !== 'dano' && ids.indexOf(contra) < 0) contra = '';
    return { ataque: uso === 'ataque', uso: uso, dado: dado, cond: cond, condT: cond ? clamp(Math.round(n(t.condT)) * x2 || tc.duracao, 1, 20) : 0,
      cont: cont, empurra: emp, precisa: precisa, atk: atk, vamp: clamp(Math.round(n(v('vamp'))), 0, 100),
      area: area, centro: area ? (v('centro') === 'eu' ? 'eu' : 'alvo') : '', borda: !!area && /bordas?\b/i.test(txt),
      anula: v('anula') === 'tudo' ? 'tudo' : 'tec', contra: uso === 'protege' ? contra : '', emSi: emSi, emSiT: emSi ? clamp(Math.round(n(v('emSiT'))) || 1, 1, 20) : 0, protUsos: clamp(Math.round(n(v('protUsos'))), 0, 9),
      protT: v('protT') !== undefined && v('protT') !== '' ? clamp(Math.round(n(v('protT'))), 0, 20) : tc.duracao, duracao: tc.duracao,
      presos: presos && !area, comGolpe: cg === 'punho' || cg === 'arma' || (d && d.equip && d.equip[cg]) ? cg : '',
      conc: conc, carga: carga, imprecisao: tc.imprecisao, recarga: tc.recarga, max: !!t.max,
      /* crítico a partir de (2d10 natural, combinado com o mestre) e Flash Negro no crítico (só se a técnica tem dano) */
      critMin: n(t.critMin) ? clamp(Math.round(n(t.critMin)), 3, 20) : 20, flash: !!t.flash && !!(dado || cg) };
  }
  /* golpe de Arte Marcial (Técnica de Combate do livro): acerta com Físico, não gasta PEA, é corpo a corpo e o efeito dura 1 turno.
     Dano: o dado do golpe (vazio, o soco). Condição e empurrão saem do texto, como na técnica; "múltiplos alvos" pega todos em volta. */
  function marcial(gm, d, desarmado) {
    gm = gm || {};
    var ef = gm.ef || {}, lim = gm.lim || {}, livro = D.MARCIAL_EF.some(function (e) { return n(ef[e.id]) > 0; });
    var nEf = D.MARCIAL_EF.reduce(function (s, e) { return s + clamp(n(ef[e.id]), 0, e.max); }, 0), nLim = D.MARCIAL_LIM.reduce(function (s, l) { return s + clamp(n(lim[l.id]), 0, l.max); }, 0);
    var livres = 2 + n(gm.melhorias), base = { atk: 'fisico', atkMod: 0, bonus: 0, golpes: 1, sr: false, emSi: '', emSiT: 0, cont: null, pe: 0, recarga: 0, imprecisao: 0,
      livro: livro, efeitos: nEf, livres: livres, lims: nLim, falta: Math.max(0, nEf - livres - nLim), notas: [] };
    if (!livro) {
      /* golpe antigo (sem os efeitos marcados): dado escrito e o que o texto disser */
      var det = detectar(gm, d), txt = String(gm.texto || '');
      var cond0 = D.CONDICOES.some(function (c) { return c.id === det.cond; }) ? det.cond : '';
      var area0 = /m[uú]ltiplos\s+alvos|todos\s+(?:em\s+volta|ao\s+redor|[aà]\s+volta)/i.test(txt) ? 2 : 0;
      return Object.assign(base, { dado: gm.dado && rolar(gm.dado) ? String(gm.dado) : String(desarmado || '1d4'),
        cond: cond0, condT: cond0 ? clamp(Math.round(n(det.condT)) || 1, 1, 20) : 0, empurra: clamp(Math.round(n(det.empurra)), 0, 10),
        area: area0, centro: area0 ? 'eu' : '' });
    }
    /* pelo livro: sem Dano Direto não tira PV; cada Dano Direto a mais soma 2; efeito dura 1 turno (+1 por Aumentar Duração) */
    var k = function (id) { var e = D.MARCIAL_EF.filter(function (x) { return x.id === id; })[0]; return clamp(n(ef[id]), 0, e ? e.max : 1); };
    var arma = gm.arma && d && d.equip && d.equip[gm.arma], nd = k('dano'), dur = 1 + k('duracao');
    var dado = nd ? (arma && armaDado(arma) ? armaDado(arma) : String(desarmado || '1d4')) : '';
    var bonus = nd ? 2 * (nd - 1) + (arma && armaBranca(arma) ? n(d.attr && d.attr.fisico) : 0) : 0;
    var cl = [];
    if (k('imobilizar')) cl.push('imobilizado'); if (k('derrubar')) cl.push('caido'); if (k('confusao')) cl.push('confuso'); if (k('desorientar')) cl.push('cego'); if (k('romper')) cl.push('sangrando');
    var cond = cl[0] || '', cont = k('romper') && cond !== 'sangrando' ? { nome: 'Sangrando', dado: '2d6', t: dur, ate: '' } : null;
    var notas = cl.slice(1).filter(function (c) { return c !== 'sangrando'; }).map(function (c) { return 'também ' + (D.CONDICOES.filter(function (x) { return x.id === c; })[0] || {}).nome + ' (o mestre marca)'; });
    if (k('melhoria')) notas.push('Melhoria Física +' + k('melhoria') + ' (o mestre marca)');
    if (k('desarmar')) notas.push('Desarmar ' + k('desarmar') + ' item' + (k('desarmar') > 1 ? 's' : ''));
    if (k('contra')) notas.push('Contra-ataque: pode usar como reação');
    if (k('oculto')) notas.push('termina Oculto');
    if (k('final')) notas.push('no 20 natural pode finalizar');
    if (n(lim.preparacao)) notas.push('Preparação: sai no fim do seu turno seguinte');
    if (n(lim.uso)) notas.push('uma vez por combate');
    if (n(lim.risco)) notas.push('Risco: se errar, o alvo age contra você');
    return Object.assign(base, { dado: dado, bonus: bonus, arma: arma ? gm.arma : '', atkMod: k('quebra') ? -2 : 0, sr: !!k('quebra'), golpes: 1 + k('multi'),
      cond: cond, condT: cond ? dur : 0, cont: cont, empurra: clamp(k('repos'), 0, 10), area: k('area') ? 2 : 0, centro: k('area') ? 'eu' : '',
      emSi: k('imobilizar') ? 'imobilizado' : '', emSiT: k('imobilizar') ? dur : 0,
      pe: n(lim.exaustao) ? 1 + clamp(n(lim.exaustao), 0, 5) : 0, recarga: 2 * clamp(n(lim.recarga), 0, 5), imprecisao: clamp(n(lim.imprecisao), 0, 5), notas: notas });
  }
  /* o que o golpe faz, em pedaços curtos: ["4d4+2 de dano", "2 golpes", "Derrubado 1 turno"...] */
  function marcialTxt(mi) {
    var nomeC = function (c) { return (D.CONDICOES.filter(function (x) { return x.id === c; })[0] || {}).nome || c; };
    var l = [mi.dado ? mi.dado + (mi.bonus ? '+' + mi.bonus : '') + ' de dano' : 'sem dano'];
    if (mi.golpes > 1) l.push(mi.golpes + ' golpes (cada um -4 no acerto)');
    if (mi.cond) l.push(nomeC(mi.cond) + ' ' + mi.condT + ' turno' + (mi.condT > 1 ? 's' : ''));
    if (mi.cont) l.push(mi.cont.nome + ' ' + mi.cont.t + ' turno' + (mi.cont.t > 1 ? 's' : ''));
    if (mi.empurra) l.push('empurra ' + mi.empurra * 2 + ' m');
    if (mi.area) l.push('todos em volta');
    if (mi.sr) l.push('-2 no acerto, sem reação');
    if (mi.emSi) l.push('você também fica ' + nomeC(mi.emSi));
    if (mi.pe) l.push('gasta ' + mi.pe + ' PE');
    if (mi.recarga) l.push('recarga ' + mi.recarga + ' turnos');
    if (mi.imprecisao) l.push('falha no ' + (mi.imprecisao > 1 ? '1 a ' + mi.imprecisao : '1') + ' do 1d6');
    return l.concat(mi.notas || []);
  }
  /* Expansão de Domínio (livro, Domínios): custo por turno ou rodada, recarga da inata, acerto garantido, efeito pronto, raio e modificador da colisão */
  var DOM_TIPOS = {
    imediato: { nome: 'Letal de Efeito Imediato', pea: 16, pe: 4, ipea: 20, ipe: 10, rec: 8, por: 'turno' },
    terreno: { nome: 'Letal de Terreno', pea: 22, pe: 6, ipea: 25, ipe: 14, rec: 8, por: 'rodada' },
    naoletal: { nome: 'Não letal', pea: 20, pe: 4, rec: 6, por: 'rodada' }
  };
  function dominio(dm, d) {
    dm = dm || {};
    /* Barreiras 3 só faz a incompleta (a letal vira incompleta sozinha); a completa e a não letal pedem Barreiras 4 */
    var bar = n(d && d.maestria && d.maestria.barreiras);
    var tp = DOM_TIPOS[dm.tipo] ? dm.tipo : 'terreno', x = DOM_TIPOS[tp], inc = (!!dm.incompleto || bar === 3) && tp !== 'naoletal';
    var raio = inc && tp === 'terreno' ? 20 : clamp(Math.round(n(dm.raio)) || 40, 10, 190);
    var mod = raio <= 10 ? 5 : raio <= 26 ? 2 : raio <= 32 ? 1 : raio <= 40 ? 0 : raio <= 70 ? -1 : raio <= 100 ? -2 : -2 - Math.ceil((raio - 100) / 30);
    var precisa = inc ? 3 : 4;
    var ids = D.CONDICOES.map(function (c) { return c.id; }), cond = ids.indexOf(dm.cond) >= 0 ? dm.cond : '';
    return { tipo: tp, nomeTipo: x.nome + (inc ? ' incompleta' : ''), incompleto: inc, pea: inc ? x.ipea : x.pea, pe: inc ? x.ipe : x.pe, por: x.por, rec: x.rec,
      letal: tp !== 'naoletal', garantido: tp !== 'naoletal' && !(inc && tp === 'terreno'), pronto: tp !== 'naoletal' && !(inc && tp === 'imediato'),
      raio: raio, mod: Math.max(-5, mod), precisa: precisa, pode: bar >= precisa, dado: dm.dado && rolar(dm.dado) ? String(dm.dado) : '',
      cond: cond, condT: cond ? clamp(Math.round(n(dm.condT)) || 1, 1, 20) : 0, todos: !!dm.todos };
  }

  /* condições que travam algo agora: {mover, agir, reagir, por: [ids]} */
  function travas(d) {
    var r = { mover: false, agir: false, reagir: false, tec: false, por: [] };
    D.CONDICOES.forEach(function (c) {
      if (!c.trava || !(d && d.cond && d.cond[c.id])) return;
      ['mover', 'agir', 'reagir', 'tec'].forEach(function (k) { if (c.trava[k]) r[k] = true; });
      r.por.push(c.id);
    });
    if (r.agir) r.tec = true;
    /* Domínio Simples ligado: não usa técnica amaldiçoada (golpe e arma podem) */
    if (d && d.combate && d.combate.domSimples) { r.tec = true; r.por.push('domsimples'); }
    /* depois de desfazer a Expansão de Domínio, a técnica inata fica em recarga */
    if (d && d.combate && n(d.combate.domRec) > 0 && !d.combate.dominio) { r.tec = true; r.por.push('domrec'); }
    /* Energia Reversa que falhou duas vezes ao tirar a recarga: 12 turnos sem técnica (e 18 sem domínio) */
    if (d && d.combate && n(d.combate.revQueima) > 6) { r.tec = true; r.por.push('revq'); }
    /* Anti-Domínio ligado: Amplificação trava técnica, Cesta de Vime trava ataque e técnica, Pétala trava o movimento */
    var cb = (d && d.combate) || {};
    if (cb.amplif) { r.tec = true; r.por.push('amplif'); }
    if (cb.cesta) { r.agir = true; r.tec = true; r.por.push('cesta'); }
    if (cb.petala) { r.mover = true; r.por.push('petala'); }
    return r;
  }
  /* Velocidade agora, com as condições: Imobilizado, Congelado e Paralisado zeram; Derrubado -3, Atordoado -4... É a DT pra acertar. */
  function velAtual(d, vel) {
    var zero = false, mod = 0, meio = false;
    D.CONDICOES.forEach(function (c) {
      if (!(d && d.cond && d.cond[c.id])) return;
      if (c.dt0) zero = true; else mod += n(c.vel);
      if (c.velMeio) meio = true;
    });
    var v = Math.max(0, n(vel) + mod);
    return zero ? 0 : meio ? Math.ceil(v / 2) : v;
  }
  /* Molhado (livro): dano de fogo pela metade, elétrico e gélido +50% */
  function molhado(d, tema, v) {
    if (!(d && d.cond && d.cond.molhado) || !v) return { v: v, txt: '' };
    if (tema === 'fogo') return { v: Math.floor(v / 2), txt: 'Molhado: fogo pela metade' };
    if (tema === 'raio' || tema === 'gelo') return { v: Math.floor(v * 1.5), txt: 'Molhado: +50%' };
    return { v: v, txt: '' };
  }
  /* bônus ou penalidade das condições num teste do atributo (Amedrontado -1 em tudo, Envenenado -2 em Físico) */
  function penal(d, at) {
    var t = 0;
    D.CONDICOES.forEach(function (c) {
      if (!c.teste || !(d && d.cond && d.cond[c.id])) return;
      t += n(c.teste.todos) + n(c.teste[at]);
    });
    return t;
  }
  /* o que dá pra atualizar sozinho na ficha (campo vazio que o texto preenche) e o que vale conferir */
  function conferir(d) {
    var auto = [], avisos = [], nomeC = function (id) { var c = D.CONDICOES.filter(function (x) { return x.id === id; })[0]; return c ? c.nome : id; };
    lista(d.tecnicas).forEach(function (t) {
      var det = detectar(t, d), nm = t.nome || 'Técnica', p = 'tecnicas.' + t.id + '.';
      function por(k, txt) { if (det[k] !== undefined && (t[k] === undefined || t[k] === null)) auto.push({ k: p + k, v: det[k], txt: txt ? nm + ': ' + txt : '' }); }
      por('cond', 'aplica ' + nomeC(det.cond) + ' no alvo');
      por('precisa', 'só funciona em alvo ' + nomeC(det.precisa));
      por('empurra', 'empurra ' + det.empurra + ' quadrado' + (det.empurra > 1 ? 's' : ''));
      por('area', 'ataque em área, ' + det.area + ' m de raio' + (det.centro === 'eu' ? ' em volta de quem usa' : ' em volta do alvo'));
      if (det.area) por('centro', '');
      por('presos', 'uma ordem só pega todos que quem usa prendeu');
      if (det.uso === 'protege') por('anula', '');
      por('contra', 'quem atacou leva o dano de volta' + (det.contra && det.contra !== 'dano' ? ' e fica ' + nomeC(det.contra) : ''));
      por('emSi', 'ao usar, quem usa fica ' + nomeC(det.emSi) + ' por ' + det.emSiT + ' turno' + (det.emSiT > 1 ? 's' : ''));
      if (det.emSi) por('emSiT', '');
      por('vamp', 'Vampirismo, quem usa recupera ' + (det.vamp === 50 ? 'metade' : det.vamp + '%') + ' do PV que o alvo perder' + (det.cond ? ' enquanto estiver ' + nomeC(det.cond) : ''));
      por('uso', det.uso === 'protege' ? 'protege quem usa (anula ' + (det.anula === 'tudo' ? 'qualquer golpe' : 'técnica de Jujutsu') + ' que acertar' + (det.protUsos === 1 ? ', uma vez' : '') + ')' : 'não é ataque (só gasta e avisa a mesa)');
      ['protUsos', 'protT'].forEach(function (k) { if (det[k] !== undefined && (t[k] === undefined || t[k] === null)) auto.push({ k: p + k, v: det[k], txt: '' }); });
      if (det.contDado && (t.contDado === undefined || t.contDado === null)) {
        auto.push({ k: p + 'contDado', v: det.contDado, txt: nm + ': ' + det.contNome + ' ' + det.contDado + ' por turno, ' + (det.contAte ? 'enquanto o alvo estiver ' + nomeC(det.contAte) : det.contT + ' turnos') });
        auto.push({ k: p + 'contT', v: det.contT, txt: '' }); auto.push({ k: p + 'contNome', v: det.contNome, txt: '' });
        if (det.contAte) auto.push({ k: p + 'contAte', v: det.contAte, txt: '' });
      }
      if (/dano\s+(direto|cont[ií]nuo)/i.test(String(t.efeitos || '')) && !(t.dado && rolar(t.dado)) && !(t.contDado || det.contDado)) avisos.push(nm + ': tem efeito de dano, mas está sem Dado de dano.');
    });
    lista(d.equip).forEach(function (it) { if (/arma|espada|katana|faca|lâmina|lança|machado|bast[aã]o|pistola|rev[oó]lver/i.test(it.nome || '') && !(it.dado && rolar(it.dado))) avisos.push((it.nome || 'Arma') + ': sem dado de dano (a Bolsa tem o campo).'); });
    if (!d.nome) avisos.push('Ficha sem nome.');
    return { auto: auto, avisos: avisos };
  }

  function exportar(d, tipo) { return { camellia: 1, tipo: tipo || 'pj', d: d }; }
  function importar(o) {
    var d = o && obj(o.d) ? o.d : o && obj(o.dados) ? o.dados : o;
    if (!obj(d) || (!d.attr && !d.nome)) throw new Error('Esse arquivo não parece uma ficha.');
    d = normalizar(d);
    var avisos = [], c = calc(d);
    if (d.ear && !c.earPermitida) {
      d.ear = false;
      avisos.push('Energia Reversa desmarcada: ' + (c.pec.semEAR ? c.pec.nome : c.esp.nome) + ' não aprende.');
      c = calc(d);
    }
    return { d: d, tipo: o && o.tipo === 'npc' ? 'npc' : 'pj', avisos: avisos.concat(c.avisos) };
  }

  g.REGRAS = {
    nova: nova, normalizar: normalizar, calc: calc, tecnica: tecnica, shikigami: shikigami, shAcao: shAcao, mecha: mecha,
    mudar: mudar, rolar: rolar, teste: teste, aura: aura, ANTI: ANTI, anti: anti, saque: saque, BARR: BARR, barreira: barreira, MANOBRAS: MANOBRAS, manobras: manobras, reforco: reforco, reflexao: reflexao, regenLimite: regenLimite, restRegen: restRegen, curandeiro: curandeiro, maisDados: maisDados, ordenar: ordenar, proximo: proximo,
    exportar: exportar, importar: importar, lista: lista, novoId: novoId, n: n, clamp: clamp, subirDano: subirDano,
    acUsado: acUsado, acCabe: acCabe, acFalta: acFalta, recargaFalta: recargaFalta,
    detectar: detectar, tecAlvo: tecAlvo, marcial: marcial, marcialTxt: marcialTxt, dominio: dominio, travas: travas, velAtual: velAtual, molhado: molhado, penal: penal, conferir: conferir, alcanceArma: alcanceArma,
    espacoDe: espacoDe, armaGrau: armaGrau, armaBranca: armaBranca, armaDado: armaDado, manuseio: manuseio, podeGrau: podeGrau, iene: iene
  };
})(typeof window !== 'undefined' ? window : globalThis);
