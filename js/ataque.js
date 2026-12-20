/* Ataque completo: com alvo, golpe, técnica e ação física rolam o acerto contra a DT e, se acertar, o dano e o resto
   (condição com turnos, dano por turno, empurrão) já entram na ficha do alvo.
   Quem aplica é o aparelho que manda na ficha do alvo: o dono, se for ficha de jogador; o mestre dono, se for NPC.
   Aplica na hora (PV, condição, peça presa) e o alvo ainda pode reagir por 25 s: se o Desviar ou o Bloquear der, desfaz.
   Se quem manda no alvo está sem o site aberto, um mestre aplica de reserva depois de uns 8 s.
   A marca levou.{chave} na ficha impede aplicar duas vezes. No Próximo turno, o mestre conta os turnos das condições e rola o dano por turno.
   Técnica que protege (d.protecao) anula técnica de Jujutsu que acerta quem usou; Anulado não usa técnica.
   Vampirismo (vamp): quem usou recupera parte do PV que o alvo perder enquanto tiver a condição (rolagem 'vamp' avisa e cura). */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, D = g.DADOS, A = APP.acoes, U = APP.ui, h = APP.h, n = R.n;

  function eu() { return APP.estado.user ? APP.estado.user.uid : ''; }
  function local() { return !!APP.banco && APP.banco.tipo === 'local'; }
  function nomeCond(id) { if (id === 'domsimples') return 'em Domínio Simples'; if (id === 'domrec') return 'com a inata em recarga (depois do domínio)'; if (id === 'revq') return 'com o cérebro danificado (Energia Reversa)'; if (R.ANTI[id]) return 'com ' + R.ANTI[id].nome + ' ligada'; var c = D.CONDICOES.filter(function (x) { return x.id === id; })[0]; return c ? c.nome : id; }
  APP.nomeCond = nomeCond;
  function condDe(id) { return D.CONDICOES.filter(function (x) { return x.id === id; })[0]; }
  function rodada() { var c = APP.estado.combate; return c && c.ordem && c.ordem.length ? n(c.rodada, 1) : 0; }
  function nomeF(aid) { var f = APP.ficha(aid); return f ? APP.nome(f, aid) : ((APP.pecaDe && APP.pecaDe(aid) || {}).t || {}).nome || 'Alvo'; }
  /* o alvo tem a condição? (pela ficha; sem ler a ficha, só dá pra saber Imobilizado pela peça) */
  function temCond(aid, k) {
    var f = APP.ficha(aid); if (f) return !!(f.d.cond && f.d.cond[k]);
    var p = APP.pecaDe && APP.pecaDe(aid); if (!p) return false;
    return !!(p.t.cond && p.t.cond[k]) || (k === 'imobilizado' && p.t.preso === true);
  }
  /* peça sem ficha (peça avulsa com foto): a condição fica na própria peça */
  function tokDe(aid) { return !APP.ficha(aid) && String(aid).indexOf('tk:') === 0 && APP.pecaDe ? APP.pecaDe(aid) : null; }
  function escreve(aid) { var f = APP.ficha(aid), p = !f && tokDe(aid); return f ? APP.pode(f) || !!APP.visaoJog : !!p && (APP.gm || APP.visaoJog || p.t.dono === eu()); }
  APP.temCond = temCond;
  /* o alvo está com condição que dá +1 dado no dano (Imobilizado, Paralisado)? E dado extra em quem acerta (Congelado: +1d10)? */
  function maisDadoEm(aid) { var c = D.CONDICOES.filter(function (x) { return x.maisDado && temCond(aid, x.id); })[0]; return c ? c.nome : ''; }
  function maisDanoEm(aid) { var c = D.CONDICOES.filter(function (x) { return x.maisDano && temCond(aid, x.id); })[0]; return c ? { dado: c.maisDano, nome: c.nome } : null; }

  /* quem aplica o golpe nesta ficha: o dono da ficha (jogador) ou, no NPC, o mestre que criou */
  function autoridade(aid) {
    var f = APP.ficha(aid), p = !f && tokDe(aid);
    if (p) return local() || p.t.dono === eu();
    if (!f || !APP.pode(f)) return false;
    return local() || f.dono === eu();
  }
  /* reagir conta como estava antes do golpe (o Imobilizado que ele mesmo pôs não impede a reação) */
  function podeReagir(aid, k) {
    var f = APP.ficha(aid);
    if (!f) { var p = tokDe(aid); return !!(p && p.t.fsh && APP.shDe && APP.shDe(aid) && !travaPeca(p.t, 'reagir')); }
    var lv = k && levou(aid, k), d = f.d;
    if (lv && lv.c) { var c = Object.assign({}, d.cond); delete c[lv.c]; d = Object.assign({}, d, { cond: c }); }
    return !R.travas(d).reagir;
  }

  /* "13 de dano · Imobilizado 4 turnos · Veneno 2d10 por 4 turnos · empurra 2" */
  APP.golpeResumo = function (r) {
    if (r.acao === 'vamp') return n(r.dano) > 0 ? 'recupera ' + n(r.dano) + ' PV' : '';
    var l = [];
    if (r.dano !== undefined && r.dano !== null && r.danoTxt) l.push(n(r.dano) + ' de dano');
    if (r.cond) l.push(nomeCond(r.cond) + (n(r.condT) ? ' ' + n(r.condT) + ' turno' + (n(r.condT) > 1 ? 's' : '') : ''));
    var ct = contDe(r.cont); if (ct) l.push(ct.nome + ' ' + ct.dado + ' por ' + ct.t + ' turno' + (ct.t > 1 ? 's' : ''));
    if (n(r.emp)) l.push('empurra ' + n(r.emp) + ' quadrado' + (n(r.emp) > 1 ? 's' : ''));
    return l.join(' · ');
  };
  /* "Nome|dado|turnos" ou "Nome|dado|0|condição" (dura enquanto o alvo tiver a condição, sem contar turno) */
  function contDe(s) {
    var p = String(s || '').split('|'); if (p.length < 3 || !R.rolar(p[1])) return null;
    var ate = p[3] && condDe(p[3]) ? p[3] : '';
    /* "|div": Punho Divergente, impacto único no começo da próxima vez do alvo, que o Bloquear não desfaz */
    return { nome: p[0] || 'Dano por turno', dado: p[1], t: ate ? 0 : Math.max(1, Math.min(20, n(p[2]))), ate: ate, div: p[3] === 'div' };
  }
  function contTxt(c) {
    var fim = c.ate ? '|0|' + c.ate : '|' + c.t, meio = '|' + c.dado + fim;
    return String(c.nome || '').slice(0, Math.max(1, 40 - meio.length)) + meio;
  }
  function temEfeito(r) { return !!(r.danoTxt || r.cond || r.cont || n(r.emp)); }
  /* proteção ligada na ficha (Armadura, Orbe): {nome, t (turnos, 0 = até desligar), usos (0 = sem limite), o} */
  function protecao(aid) {
    var f = APP.ficha(aid); if (!f) return null;
    var l = R.lista(f.d.protecao); return l.length ? l[0] : null;
  }
  APP.protecao = protecao;
  /* a proteção que vale contra este golpe: a de qualquer golpe (tudo) ou, se veio de técnica, qualquer uma */
  function protecaoPara(aid, r) {
    var f = APP.ficha(aid); if (!f) return null;
    /* Instinto Automático (manobra): nada acerta até a próxima vez de quem usou, a não ser acerto garantido */
    if (f.d.combate && f.d.combate.instinto && !r.sr) return { nome: R.MANOBRAS.instinto.nome, tudo: true };
    var ad = antiDef(aid, r, f.d); if (ad && !ad.metade) return ad;
    return R.lista(f.d.protecao).filter(function (p) { return p.tudo || r.tec; })[0] || null;
  }
  /* Anti-Domínio contra técnica: Amplificação anula (Grau Especial: metade); Luar da Noite desvia dentro da área e corta pela metade fora;
     Pétala Decadente anula a técnica de quem está com o domínio aberto (Grau Especial: metade) */
  function antiDef(aid, r, d) {
    var cb = d.combate || {}; if (!r.tec) return null;
    var ca = r.ficha && APP.ficha(r.ficha) && APP.c(r.ficha), esp = !!(ca && ca.grau && n(ca.grau.nivel) >= 6);
    if (cb.amplif) return { nome: R.ANTI.amplif.nome, metade: esp };
    if (cb.domSimples && cb.luar) {
      var q = APP.distancia ? APP.distancia(r.ficha, aid) : null;
      return { nome: 'Luar da Noite', metade: q === null || q > APP.quadrados(R.saque(d, APP.c(aid)).m) };
    }
    if (cb.petala && APP.dominiosAtivos().some(function (x) { return x.fdom === r.ficha; })) return { nome: R.ANTI.petala.nome, metade: esp };
    return null;
  }
  APP.protecaoLigar = function (id, tid, o) {
    var f = APP.ficha(id), t = f && f.d.tecnicas && f.d.tecnicas[tid]; if (!t) return;
    var info = R.tecAlvo(t, f.d), p = { nome: String(t.nome || 'Proteção').slice(0, 40), t: info.protT, usos: info.protUsos, o: Date.now() };
    if (info.anula === 'tudo') p.tudo = true;
    if (info.contra) p.contra = { c: info.contra, dado: t.dado && R.rolar(t.dado) ? String(t.dado) : '' };
    /* Drenagem: enquanto ligada, gasta PEA todo turno de quem usa; sem PEA, desliga */
    var tc = (APP.c(id).tecnicas || {})[tid];
    if (tc && n(tc.drenagem) > 0) p.dren = n(tc.drenagem);
    o['d.protecao.' + tid] = p;
    emSi(o, f, id, t, info);
    return info;
  };
  /* Crucificação: a proteção anulou e quem atacou leva o dado da técnica (e a condição) de volta, acertando sozinho */
  function contraAtaque(aid, r, pr) {
    var f = APP.ficha(aid), c = APP.c(aid); if (!f || !c || !pr.contra || !r.ficha || r.ficha === aid) return;
    var rd = pr.contra.dado && R.rolar(pr.contra.dado), cd = pr.contra.c !== 'dano' && condDe(pr.contra.c);
    if (!rd && !cd) return;
    var res = R.teste(c.attr.jujutsu, n(f.d.combate && f.d.combate.bonus));
    res.texto = 'Contra-ataque (Jujutsu): ' + res.texto;
    var opt = { acao: 'ataque', alvo: { id: r.ficha, nome: String(r.quem || 'Quem atacou').slice(0, 40), dt: 0 }, fx: 'impacto', tec: true, extra: pr.nome + ' devolve o golpe em ' + (r.quem || 'quem atacou') + '.' };
    if (rd) { opt.dano = rd.total; opt.danoTxt = rd.texto; }
    if (cd) { opt.cond = cd.id; opt.condT = 1; }
    if (escreve(r.ficha)) opt.ap = true;
    APP.rolagem(aid, pr.nome + ': contra-ataque', res, opt);
  }

  /* ---------- atacar ---------- */
  function dtPara(ator, aid) {
    var a = APP.alvoDe && APP.alvoDe(ator);
    if (a && a.id === aid) return a.dt;
    return APP.dtDe(aid);
  }
  function grauAbaixo(a, b) { var ca = APP.c(a), cb2 = APP.ficha(b) && APP.c(b); return !!(ca && cb2 && ca.grau && cb2.grau && n(cb2.grau.nivel) < n(ca.grau.nivel)); }
  function pub(aid) { var a = (APP.alvos(null) || []).filter(function (x) { return x.id === aid; })[0]; return a ? a.pub : nomeF(aid); }
  /* ---------- formas de usar a técnica e carregar ----------
     Técnica com formas (t.formas) vira um botão por forma. Forma que carrega: o primeiro toque paga e marca d.carga.{técnica} = {f, r, em};
     na rodada seguinte o botão vira Soltar, que ataca sem pagar de novo. */
  function nomeForma(t, fm) { return fm ? String(t.nome || 'Técnica').replace(/[.\s]+$/, '') + ': ' + (fm.nome || 'Forma') : (t.nome || 'Técnica'); }
  APP.nomeForma = nomeForma;
  /* livro (Liberação de carga): a técnica carregada sai no começo de qualquer turno depois, sem refazer o teste de execução.
     No combate: pronta quando a vez andou (rodada ou turno depois do que carregou). Fora do combate: pronta logo. */
  function vezAgora() { var cb = APP.estado.combate, r = rodada(); return { r: r, tu: r ? n(cb.turno) : 0 }; }
  /* pronta quando passaram N vezes (N = turnos de Concentração; forma que carrega e Carregamento: 1) */
  function cargaDe(fid, tid, fmid, nT) {
    var f = APP.ficha(fid), cg = f && f.d.carga && f.d.carga[tid];
    if (!cg || (cg.f || '') !== (fmid || '')) return 'carregar';
    var v = vezAgora();
    if (!v.r || !n(cg.r)) return 'pronta';
    var len = Math.max(1, ((APP.estado.combate || {}).ordem || []).length), passos = (v.r - n(cg.r)) * len + (v.tu - n(cg.tu));
    return passos >= 1 + (Math.max(1, n(cg.n) || n(nT) || 1) - 1) * len ? 'pronta' : 'espera';
  }
  /* o que faz a técnica esperar: forma que carrega, Concentração (limitação) ou Carregamento (efeito que sobe o dano) */
  function modoCarga(t, fmid, d) {
    var fm = fmid && t.formas && t.formas[fmid];
    if (fm && fm.carrega) return { n: 1, tipo: 'forma' };
    var info = R.tecAlvo(t, d, fm ? fmid : '');
    if (info.conc) return { n: info.conc, tipo: 'conc' };
    if (info.carga && info.ataque && info.dado) return { n: 1, max: info.carga, tipo: 'carga' };
    return null;
  }
  /* quantas categorias o Carregamento sobe: um por rodada carregando, até o nível */
  function cargaSobe(mc, cg) { var r = rodada(); return Math.min(n(mc.max) || 1, r && n(cg.r) ? Math.max(1, r - n(cg.r)) : 1); }
  APP.cargaEstado = function (fid, tid, fmid) {
    var f = APP.ficha(fid), t = f && f.d.tecnicas && f.d.tecnicas[tid]; if (!t) return null;
    var fm = fmid && t.formas && t.formas[fmid] ? fmid : '', mc = modoCarga(t, fm, f.d);
    return mc ? { modo: mc, estado: cargaDe(fid, tid, fm, mc.n) } : null;
  };
  APP.tecFormas = function (fid, t, tid) {
    var f = APP.ficha(fid), l = R.lista(t.formas); tid = tid || t.id;
    var um = function (v, fmid, nome) { var mc = modoCarga(t, fmid, f.d); return { v: v, forma: fmid, nome: nome, info: R.tecAlvo(t, f.d, fmid), carga: mc ? cargaDe(fid, tid, fmid, mc.n) : '', modo: mc }; };
    if (!l.length) return [um(tid, '', t.nome || 'Técnica')];
    return l.map(function (fm) { return um(tid + ':' + fm.id, fm.id, nomeForma(t, fm)); });
  };
  /* nome do botão e texto curto da técnica que espera */
  APP.cargaVerbo = function (x) { return !x.modo ? '' : x.carga === 'pronta' ? 'Soltar ' : x.carga === 'carregar' ? (x.modo.tipo === 'conc' ? 'Concentrar ' : 'Carregar ') : ''; };
  APP.cargaTxt = function (fid, x) {
    var mc = x.modo || { n: 1, tipo: 'forma' }, nt = mc.n > 1 ? mc.n + ' turnos' : 'a vez';
    if (x.carga === 'carregar') return mc.tipo === 'conc' ? 'Concentração: rola e paga agora, solta depois de ' + (mc.n > 1 ? mc.n + ' vezes' : '1 vez') :
      mc.tipo === 'carga' ? 'Carregamento: paga agora; cada rodada carregando sobe o dano (até ' + mc.max + ')' : 'rola e paga agora, solta depois que a vez passar';
    if (x.carga === 'espera') return (mc.tipo === 'conc' ? 'concentrando' : 'carregando') + ', solta quando passar ' + nt;
    if (x.carga === 'pronta') {
      var cg = APP.ficha(fid).d.carga[x.v.split(':')[0]] || {};
      return 'carregada com ' + n(cg.tot) + ', já paga' + (mc.tipo === 'carga' && x.info.dado ? ' · dano ' + R.subirDano(x.info.dado, cargaSobe(mc, cg)) : '');
    }
    return '';
  };
  /* Imprecisão: no 1d6, até N a ação falha (já pagou). Devolve a rolagem da falha, ou null se saiu */
  function imprecisa(ator, titulo, nI, fx) {
    if (!nI) return null;
    var im = R.rolar('1d6'); if (im.total > nI) return null;
    APP.toast(titulo + ': Imprecisão, saiu ' + im.total + ' no 1d6. Falhou.');
    return APP.rolagem(ator, titulo, { total: 0, texto: 'Imprecisão: saiu ' + im.total + ' no 1d6 (falha até ' + nI + '). Não sai, mas já gastou.' }, { acao: 'uso', fx: fx || '' });
  }
  APP.imprecisa = imprecisa;
  /* carregar: paga e já rola o teste de execução (fica guardado e vale no Soltar) */
  function carregar(ator, f, t, s, fm, mc) {
    mc = mc || { n: 1, tipo: 'forma' };
    var c = APP.c(ator), info = R.tecAlvo(t, f.d, fm ? s.forma : '');
    var p = APP.pagarTec(ator, s.id); if (p.erro) { APP.toast(p.erro); return null; }
    /* técnica feita no soco ou na arma: o Fortificar também paga agora (o Soltar não cobra nada) */
    var fo = (info.comGolpe === 'arma' ? armaDe(f) : info.comGolpe) ? c.fort : 0;
    if (fo) {
      if (c.pea - n(p.o['d.dano.pea']) - fo < (c.livreDoMinimo ? 0 : 1)) { APP.toast('PEA insuficiente: a técnica e o Fortificar pedem ' + (n((c.tecnicas[s.id] || {}).pea) + fo) + (c.livreDoMinimo ? '' : ' e sobrar 1') + '.'); return null; }
      p.o['d.dano.pea'] = n(p.o['d.dano.pea']) + fo; p.extra += ' Fortificou com ' + fo + ' PEA.';
    }
    var nome = nomeForma(t, fm), v = vezAgora();
    if (info.imprecisao) { APP.mexer(ator, p.o); var fl = imprecisa(ator, nome, info.imprecisao, t.fx); if (fl) return fl; p.o = {}; }
    var res = R.teste(c.attr[info.atk], n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, info.atk), null, info.critMin);
    p.o['d.carga.' + s.id] = { f: fm ? s.forma : '', n: mc.n, r: v.r, tu: v.tu, em: Date.now(), tot: n(res.total), crit: !!res.critico, falha: !!res.falha, fo: fo, txt: String(res.texto || '').slice(0, 120) };
    emSi(p.o, f, ator, t, info);
    APP.mexer(ator, p.o);
    var nomeAt = (D.ATRIBUTOS.filter(function (x) { return x.id === info.atk; })[0] || {}).curto || info.atk;
    var quando = !v.r ? 'Solta quando quiser, sem rolar de novo.' : mc.n > 1 ? 'Solta depois de ' + mc.n + ' vezes, sem rolar de novo.' : 'Solta a partir da próxima vez, sem rolar de novo.';
    if (mc.tipo === 'carga') quando += ' Cada rodada carregando sobe o dano (até ' + mc.max + ').';
    var verbo = mc.tipo === 'conc' ? 'concentrando' : 'carregando';
    APP.toast(nome + ': ' + verbo + ' com ' + res.total + '. ' + quando);
    return APP.rolagem(ator, nome + ' (' + verbo + ')', { total: res.total, texto: ('Execução (' + nomeAt + '): ' + res.texto + '. ' + quando + ' ' + (p.extra || '')).trim(), critico: res.critico, falha: res.falha }, { acao: 'uso', fx: t.fx || '' });
  }
  APP.carregarTec = function (ator, s) {
    var f = APP.ficha(ator), t = f && f.d.tecnicas && f.d.tecnicas[s.id]; if (!t) return null;
    var fm = s.forma && t.formas && t.formas[s.forma] || null;
    return carregar(ator, f, t, s, fm, modoCarga(t, fm ? s.forma : '', f.d));
  };
  A['carga-x'] = function (tid, x, el) {
    var id = APP.fichaDe(el), o = {}; if (!id) return;
    o['d.carga.' + tid] = null; APP.mexer(id, o); APP.render();
  };

  /* Preparação (limitação do golpe marcial): paga o PE agora e guarda em d.carga.m{golpe}; o ataque sai na vez seguinte (+1 vez por nível) */
  function prepararMarcial(ator, f, c, gm, mi, s, nP) {
    var o = {}, v = vezAgora(), nome = gm.nome || 'Golpe marcial';
    if (mi.pe) {
      if (c.atual.pe < mi.pe) { APP.toast(nome + ' gasta ' + mi.pe + ' PE (Exaustão) e só tem ' + c.atual.pe + '.'); return null; }
      o['d.dano.pe'] = n(f.d.dano && f.d.dano.pe) + mi.pe; if (c.atual.pe === mi.pe) o['d.cond.desmaiado'] = true;
    }
    o['d.carga.m' + s.id] = { f: '', n: nP, r: v.r, tu: v.tu, em: Date.now(), tot: 0 };
    APP.mexer(ator, o);
    var quando = !v.r ? 'Sai quando quiser.' : nP > 1 ? 'Sai depois de ' + nP + ' vezes.' : 'Sai na próxima vez.';
    APP.toast(nome + ': preparando. ' + quando);
    return APP.rolagem(ator, nome + ' (preparando)', { total: 0, texto: ('Preparação: ' + quando + (mi.pe ? ' Gastou ' + mi.pe + ' PE.' : '')).trim() }, { acao: 'uso', fx: 'impacto' });
  }
  APP.marcialPrep = function (fid, gid) {
    var f = APP.ficha(fid), gm = f && f.d.marcial && f.d.marcial[gid], nP = gm ? R.clamp(n(gm.lim && gm.lim.preparacao), 0, 3) : 0;
    return nP ? cargaDe(fid, 'm' + gid, '', nP) : '';
  };
  /* s: {tipo: 'golpe', qual, flash} | {tipo: 'tec', id, forma} | {tipo: 'fisica', id} */
  APP.atacar = function (ator, aid, s) {
    if (s && s.tipo === 'sh') return atacarSh(ator, aid, s);
    var E = APP.estado, f = APP.ficha(ator), c = APP.c(ator); if (!f || !APP.pode(f) || !s) return null;
    var tv = R.travas(f.d);
    if (tv.agir) { APP.toast(APP.nome(f, ator) + ' está ' + nomeCond(tv.por[0]) + ': não pode agir agora.'); return null; }
    if ((s.tipo === 'rev' || s.tipo === 'cura') && tv.por.indexOf('anulado') >= 0) { APP.toast(APP.nome(f, ator) + ' está Anulado: não usa Energia Reversa.'); return null; }
    if (s.tipo === 'cura') return curarToque(ator, aid, f, c);
    if (s.tipo === 'romper') return APP.romper(ator, aid);
    var bq = s.tipo === 'tec' && APP.domBloqueia(ator);
    if (bq) { APP.toast('Dentro da Expansão de Domínio de ' + bq + ', só o dono usa técnica inata. Soco, arma e Físico ainda dá.'); return null; }
    var domG = domGarantido(ator);
    var t0 = s.tipo === 'tec' && f.d.tecnicas && f.d.tecnicas[s.id], fm0 = t0 && s.forma && t0.formas && t0.formas[s.forma] || null;
    var info0 = t0 ? R.tecAlvo(t0, f.d, fm0 ? s.forma : '') : null, solta = false, cgS = null, mc0 = t0 ? modoCarga(t0, fm0 ? s.forma : '', f.d) : null;
    if (mc0) {
      if (tv.tec) { APP.toast(APP.nome(f, ator) + ' está ' + nomeCond(tv.por[0]) + ': não usa técnica agora.'); return null; }
      var cs = cargaDe(ator, s.id, fm0 ? s.forma : '', mc0.n);
      if (cs === 'carregar') return carregar(ator, f, t0, s, fm0, mc0);
      if (cs === 'espera') { APP.toast(nomeForma(t0, fm0) + ' ainda está ' + (mc0.tipo === 'conc' ? 'em concentração' : 'carregando') + ': solta quando a vez passar.'); return null; }
      solta = true; cgS = Object.assign({}, f.d.carga[s.id]); /* guarda antes: pagar apaga a carga da ficha */
    }
    var gm0 = s.tipo === 'marcial' && f.d.marcial && f.d.marcial[s.id], mi0 = gm0 ? R.marcial(gm0, f.d, c.soco) : null;
    /* Preparação do golpe marcial: o primeiro toque prepara (gasta a ação e o PE); sai na vez seguinte, sem gastar de novo */
    var prep0 = gm0 ? R.clamp(n(gm0.lim && gm0.lim.preparacao), 0, 3) : 0, prepSai = false;
    if (prep0) {
      var ps = cargaDe(ator, 'm' + s.id, '', prep0);
      if (ps === 'carregar') return prepararMarcial(ator, f, c, gm0, mi0, s, prep0);
      if (ps === 'espera') { APP.toast((gm0.nome || 'O golpe') + ' está em preparação: sai quando passar a vez.'); return null; }
      prepSai = true;
    }
    /* manobra escolhida pro próximo golpe (soco, arma ou golpe marcial): só quem cumpre o requisito; gasta PE e sai uma vez */
    var mbId = (s.tipo === 'golpe' || s.tipo === 'marcial') && !s.contra && f.d.combate && f.d.combate.manobra || '', MB = mbId && R.manobras(f.d, c, 'g').indexOf(mbId) >= 0 ? R.MANOBRAS[mbId] : null;
    if (MB) {
      if (c.atual.pe < MB.pe) { APP.toast(MB.nome + ' gasta ' + MB.pe + ' PE e ' + APP.nome(f, ator) + ' tem ' + c.atual.pe + '.'); return null; }
      if (mbId === 'blitz' && APP.recargaTxt && APP.recargaTxt(ator, 'xblitz')) { APP.toast('SpeedBlitz é uma vez por combate e já foi.'); return null; }
      if (mbId === 'decapitar') {
        var itD = s.tipo === 'golpe' && s.qual !== 'punho' && f.d.equip && f.d.equip[s.qual];
        if (!itD || !R.armaBranca(itD)) { APP.toast('Decapitar precisa de arma cortante (arma branca).'); return null; }
        if (!['imobilizado', 'paralisado', 'congelado', 'agarrado', 'inconsciente'].some(function (k) { return temCond(aid, k); }) && !temCond(ator, 'oculto') && !temCond(ator, 'invisivel')) {
          APP.toast('Decapitar: o alvo precisa estar preso ou caído (ou você oculto).'); return null;
        }
      }
    }
    var areaEu = !!(info0 && ((info0.area && info0.centro === 'eu') || info0.presos)) || !!(mi0 && mi0.area) || s.tipo === 'saque' || mbId === 'sismico' && !!MB;
    /* Saque Rápido e Lua Nebulosa: só com o Domínio Simples ligado e uma arma branca na Bolsa */
    var sq = s.tipo === 'saque' || s.tipo === 'lua' ? R.saque(f.d, c) : null, armaS = sq && armaDe(f), itS = armaS && f.d.equip && f.d.equip[armaS];
    if (sq) {
      if (!(f.d.combate && f.d.combate.domSimples) || !R.anti(f.d, s.tipo)) { APP.toast('Precisa do Domínio Simples ligado.'); return null; }
      if (!itS) { APP.toast('Precisa de uma ferramenta cortante (arma branca) na Bolsa.'); return null; }
      if (s.tipo === 'saque' && APP.domBloqueia(ator)) { APP.toast('O Saque Rápido não sai dentro do domínio inimigo.'); return null; }
    }
    if (!aid && !areaEu) return null;
    /* alcance: longe não dá (área em volta de quem usa não precisa de alvo) */
    var lg = aid && !areaEu && APP.longe ? APP.longe(ator, aid, s) : '';
    if (lg) { APP.toast(nomeF(aid) + ' está ' + lg.replace(/^longe: /, 'a ') + '.'); return null; }
    /* área: todo mundo dentro dela (menos quem usa), cada um contra a própria DT; um acerto e um dano pra todos */
    var area = null;
    /* uma ordem pra todas as correntes: pega todo mundo que quem usa prendeu, onde estiver */
    if (info0 && info0.presos && info0.ataque) {
      area = presosDe(ator, info0.precisa || 'imobilizado');
      if (!area.length) { APP.toast('Ninguém preso por ' + APP.nome(f, ator) + ' agora: ' + (t0.nome || 'Técnica') + ' não tem em quem.'); return null; }
    } else if (info0 && info0.area && info0.ataque) {
      area = APP.naArea ? APP.naArea(ator, areaEu ? null : aid, info0.area) : [];
      if (!area.length) { APP.toast('Ninguém na área de ' + (t0.nome || 'Técnica') + ' (' + info0.area + ' m).'); return null; }
    } else if (s.tipo === 'saque') {
      area = APP.naArea ? APP.naArea(ator, null, sq.m) : [];
      if (!area.length) { APP.toast('Ninguém a ' + sq.m + ' m pro Saque Rápido.'); return null; }
    } else if (MB && mbId === 'sismico') {
      area = APP.naArea ? APP.naArea(ator, null, Math.max(1, c.attr.fisico)) : [];
      if (!area.length) { APP.toast('Ninguém a ' + Math.max(1, c.attr.fisico) + ' m pro Impacto Sísmico.'); return null; }
    } else if (mi0 && mi0.area) {
      area = APP.naArea ? APP.naArea(ator, null, mi0.area) : [];
      if (!area.length) { APP.toast('Ninguém em volta pra ' + (gm0.nome || 'o golpe') + '.'); return null; }
    }
    var lm = !!(f.d.combate && f.d.combate.limax), preso = !area ? maisDadoEm(aid) : '', md = !area ? maisDanoEm(aid) : null;
    var G = { titulo: 'Ataque', attr: 'fisico', expr: '', bonus: 0, dobrar: false, flash: false, extra: '', cond: '', condT: 0, cont: '', emp: 0, fx: '', efeito: '', fisica: '' };
    if (s.tipo === 'golpe') {
      var gp = APP.golpePrep(ator, s.qual, false); if (!gp) return null;
      if (!APP.pagarFort(ator, c, gp.imb)) return null;
      G.titulo = gp.nome; G.expr = preso ? R.maisDados(gp.expr, 1) : gp.expr; G.bonus = gp.bonus; G.dobrar = lm; G.atk = n(gp.atk); G.fx = gp.fx || '';
      G.extra = gp.extra + (preso ? ' +1 dado: alvo ' + preso + '.' : '');
      if (gp.div) G.cont = 'Punho Divergente|' + gp.div + '|1|div';
      /* aura que rouba vida: só no golpe fortificado de contato (soco ou arma branca, a corrente de 4 m inclusa; tiro e arremesso não) */
      var auV = R.aura(f.d, c), itV = s.qual !== 'punho' && f.d.equip && f.d.equip[s.qual];
      if (auV && auV.vamp && c.fort > 0 && (!itV || R.armaBranca(itV))) { G.vamp = auV.vamp; G.vampTxt = ' ' + auV.nome + ': rouba ' + (auV.vamp === 50 ? 'metade' : auV.vamp + '%') + ' do dano em PV.'; G.extra += G.vampTxt; }
      G.attr = (E.atkAttr || {})[ator] || 'fisico';
    } else if (s.tipo === 'tec') {
      var t = t0; if (!t) return null;
      if (tv.tec) { APP.toast(APP.nome(f, ator) + ' está ' + nomeCond(tv.por[0]) + ': não usa técnica agora.'); return null; }
      var info = info0; if (!info.ataque) return null;
      if (info.precisa && !area && !temCond(aid, info.precisa)) { APP.toast((t.nome || 'Técnica') + ' só funciona em alvo ' + nomeCond(info.precisa) + '.'); return null; }
      var p = solta ? { o: {}, extra: (mc0.tipo === 'conc' ? 'Concentração solta' : 'Carga solta') + ' (já paga).' } : APP.pagarTec(ator, s.id); if (p.erro) { APP.toast(p.erro); return null; }
      if (solta) p.o['d.carga.' + s.id] = null; else emSi(p.o, f, ator, t, info);
      APP.mexer(ator, p.o);
      if (!solta) { var fl = imprecisa(ator, nomeForma(t, fm0), info.imprecisao, t.fx); if (fl) return fl; }
      /* Carregamento: cada rodada carregando sobe o dano uma categoria */
      var kC = solta && mc0.tipo === 'carga' ? cargaSobe(mc0, cgS) : 0, dadoT = kC ? R.subirDano(info.dado, kC) : info.dado;
      /* +1 dado no alvo preso; técnica que só pega alvo preso já tem esse dado no número dela */
      var cp = info.precisa && D.CONDICOES.filter(function (x) { return x.id === info.precisa; })[0], somaPreso = preso && dadoT && !(cp && cp.maisDado);
      G.titulo = nomeForma(t, fm0); G.attr = info.atk; G.expr = somaPreso ? R.maisDados(dadoT, 1) : dadoT; G.dobrar = lm;
      G.extra = p.extra + (kC ? ' Carregamento: dano sobe ' + kC + (kC > 1 ? ' categorias' : ' categoria') + ' (' + info.dado + ' vira ' + dadoT + ').' : '') + (somaPreso ? ' +1 dado: alvo ' + preso + '.' : '');
      /* técnica feita no soco ou na arma (a inversão na marreta): soma o dano do golpe */
      var gq = info.comGolpe === 'arma' ? armaDe(f) : info.comGolpe, gt = gq && APP.golpePrep(ator, gq, false);
      if (gt) {
        if (!solta && !APP.pagarFort(ator, APP.c(ator))) return null;
        G.expr = G.expr ? G.expr + '+' + gt.expr : gt.expr; G.bonus += gt.bonus;
        G.extra = (G.extra + ' Junto com ' + gt.nome + ' (' + gt.expr + (gt.bonus ? ' + ' + gt.bonus : '') + ').').trim();
      }
      G.cond = info.cond; G.condT = info.condT; G.emp = info.empurra; G.fx = t.fx || ''; G.efeito = APP.efeitoTec(f, t); G.tec = true; G.vamp = info.vamp; G.borda = info.borda; G.cm = info.critMin;
      if (info.cont) G.cont = contTxt(info.cont);
    } else if (s.tipo === 'marcial') {
      if (!mi0) return null;
      /* Técnica de Combate: Físico, sem PEA, ação completa. Exaustão cobra PE; Imprecisão pode falhar antes de tudo */
      G.titulo = gm0.nome || 'Golpe marcial'; G.attr = 'fisico'; G.expr = mi0.dado ? (preso ? R.maisDados(mi0.dado, 1) : mi0.dado) : ''; G.bonus = n(mi0.bonus); G.dobrar = lm;
      G.cond = mi0.cond; G.condT = mi0.condT; G.emp = mi0.empurra; G.fx = 'impacto'; G.atk = n(mi0.atkMod); G.golpes = mi0.golpes; G.sr = mi0.sr;
      if (mi0.cont) G.cont = contTxt(mi0.cont);
      G.extra = ('Arte Marcial (ação completa).' + (preso && mi0.dado ? ' +1 dado: alvo ' + preso + '.' : '') + (mi0.golpes > 1 ? ' ' + mi0.golpes + ' golpes, cada um -4 no acerto.' : '') + (mi0.sr ? ' Quebra de Guarda: -2 no acerto, sem reação.' : '')).trim();
      var auM = R.aura(f.d, c); if (auM) { G.fx = auM.fx; G.extra += ' ' + auM.txt; }
      var oM = {};
      if (prepSai) { oM['d.carga.m' + s.id] = null; G.extra += ' Preparado na vez anterior (já pago).'; }
      else if (mi0.pe) {
        if (c.atual.pe < mi0.pe) { APP.toast((gm0.nome || 'O golpe') + ' gasta ' + mi0.pe + ' PE (Exaustão) e só tem ' + c.atual.pe + '.'); return null; }
        oM['d.dano.pe'] = n(f.d.dano && f.d.dano.pe) + mi0.pe; if (c.atual.pe === mi0.pe) oM['d.cond.desmaiado'] = true;
        G.extra += ' Gastou ' + mi0.pe + ' PE.';
      }
      if (Object.keys(oM).length) APP.mexer(ator, oM);
      if (mi0.imprecisao && !prepSai) {
        var im = R.rolar('1d6');
        if (im.total <= mi0.imprecisao) {
          APP.toast((gm0.nome || 'O golpe') + ': Imprecisão, saiu ' + im.total + ' no 1d6. Falhou.');
          return APP.rolagem(ator, G.titulo, { total: 0, texto: 'Imprecisão: saiu ' + im.total + ' no 1d6 (falha até ' + mi0.imprecisao + '). O golpe não sai.' }, { acao: 'uso', fx: 'impacto' });
        }
      }
    } else if (sq) {
      /* reflexo do Saque Rápido: valor fixo 18 pra reagir, +3 PE, cortes pelo grau; Lua Nebulosa: +10 PEA, acerto normal, arma +10 */
      var custo = s.tipo === 'saque' ? { pe: 3 } : { pea: 10 };
      if (custo.pe && c.atual.pe < 3) { APP.toast('PE insuficiente pro Saque Rápido (3).'); return null; }
      if (custo.pea && c.atual.pea - 10 < (c.livreDoMinimo ? 0 : 1)) { APP.toast('PEA insuficiente pra Lua Nebulosa (10).'); return null; }
      var nC = s.tipo === 'saque' ? R.rolar(sq.cortes).total : 1, dA = R.armaDado(itS), bA = R.armaBranca(itS) ? c.attr.fisico : 0;
      G.titulo = s.tipo === 'saque' ? 'Saque Rápido' : 'Lua Nebulosa'; G.attr = 'fisico'; G.fx = 'corte';
      G.expr = Array(nC + 1).join(dA + '+').slice(0, -1); G.bonus = bA * nC + (s.tipo === 'lua' ? 10 : 0);
      if (s.tipo === 'saque') { G.fixo = 18; G.crit = sq.crit; }
      G.extra = (s.tipo === 'saque' ? 'Reflexo (pra reagir: 18). ' + nC + ' corte' + (nC > 1 ? 's' : '') + (sq.crit ? ' crítico' + (nC > 1 ? 's' : '') : '') + ' com ' + (itS.nome || 'a arma') + '. Gastou 3 PE.' :
        'Avança e corta com ' + (itS.nome || 'a arma') + ' (+10). Gastou 10 PEA.') + ' Depois o Domínio Simples cai e fica 4 turnos em recarga.';
      var oS = {}; if (custo.pe) oS['d.dano.pe'] = c.pe - (c.atual.pe - 3); else oS['d.dano.pea'] = c.pea - (c.atual.pea - 10);
      APP.mexer(ator, oS);
    } else if (s.tipo === 'rev') {
      /* Liberação 5 com Energia Reversa: energia positiva fere quem é feito de energia amaldiçoada (custa o dano em PEA, pago depois de rolar) */
      if (!(c.ear && c.lib >= 5)) return null;
      G.titulo = 'Energia Reversa'; G.attr = 'jujutsu'; G.expr = '2d10'; G.bonus = c.attr.jujutsu; G.fx = 'cura'; G.rev = true;
      G.extra = 'Energia positiva: Maldição leva o dobro, Mestiço 1,5x, quem é vivo não sente.';
    } else if (s.tipo === 'fisica') {
      var a = D.FISICAS.filter(function (x) { return x.id === s.id; })[0]; if (!a) return null;
      G.titulo = a.nome; G.attr = 'fisico'; G.cond = a.cond || ''; G.condT = a.condT || 0; G.fx = 'impacto'; G.fisica = a.id;
    } else return null;
    if (MB) {
      var cM = APP.c(ator), oMb = { 'd.dano.pe': cM.pe - (cM.atual.pe - MB.pe), 'd.combate.manobra': null }, Fm = c.attr.fisico;
      if (cM.atual.pe === MB.pe) oMb['d.cond.desmaiado'] = true;
      if (mbId === 'blitz' && APP.recargaPor) oMb['d.recarga.xblitz'] = APP.recargaPor(1e9);
      APP.mexer(ator, oMb);
      G.titulo = MB.nome + ': ' + G.titulo; G.extra = (MB.nome + ' (' + MB.pe + ' PE): ' + MB.txt + '. ' + G.extra).trim();
      if (mbId === 'decepar') { G.dtFixa = 18; G.cond = 'sangrando'; G.condT = 0; }
      else if (mbId === 'repulsao') { var mR = R.rolar('1d6').total + Fm; G.emp = APP.quadrados ? Math.max(1, APP.quadrados(mR)) : 1; G.extra += ' Lança ' + mR + ' m.'; }
      else if (mbId === 'incapacitador') { G.cond = 'lento'; G.condT = 4; }
      else if (mbId === 'atordoamento') G.meio = true;
      else if (mbId === 'arremesso') { G.expr = String(3 * Fm); G.bonus = 0; G.cont = ''; G.vamp = 0; G.emp = APP.quadrados ? Math.max(1, APP.quadrados(3 * Fm)) : 1; }
      else if (mbId === 'blitz') {
        var tb = R.teste(c.attr.agilidade, R.penal(f.d, 'agilidade'));
        if (tb.falha || !(tb.critico || tb.total >= 18)) {
          APP.toast('SpeedBlitz: Agilidade ' + tb.total + ' contra DT 18, não chegou. Gastou 12 PE.');
          return APP.rolagem(ator, 'SpeedBlitz', { total: tb.total, texto: 'Agilidade ' + tb.texto + ' contra DT 18: não chegou. Gastou 12 PE.', critico: tb.critico, falha: tb.falha }, { acao: 'uso', fx: 'impacto' });
        }
        G.sr = true; G.oport = true; G.extra += ' Agilidade ' + tb.total + ' contra DT 18: chegou. Ataque de oportunidade: sem reação, crítico se acertar.';
      } else if (mbId === 'decapitar') {
        var t1 = R.teste(c.attr.intelecto, R.penal(f.d, 'intelecto')), t2 = R.teste(c.attr.fisico, R.penal(f.d, 'fisico'));
        var k1 = !t1.falha && (t1.critico || t1.total >= 18), k2 = !t2.falha && (t2.critico || t2.total >= 20), tD = 'Intelecto ' + t1.texto + ' (DT 18) e Físico ' + t2.texto + ' (DT 20)';
        if (!k1 && !k2) { APP.toast('Decapitar: errou os dois testes.'); return APP.rolagem(ator, 'Decapitar', { total: t2.total, texto: tD + ': errou os dois, o golpe não sai.', critico: false, falha: true }, { acao: 'uso', fx: 'corte' }); }
        if (k1 && k2) { var cD = APP.ficha(aid) && APP.c(aid); G.decap = { total: t2.total, texto: tD + ': passou nos dois.' }; G.expr = String(cD ? Math.max(1, cD.atual.pv) : 999); G.bonus = 0; G.sr = true; G.dobrar = false; G.extra += ' Passou nos dois testes: o PV vai a 0.'; }
        else G.extra += ' ' + tD + ': passou em um, vira golpe comum.';
      }
    }
    /* contra-ataque (reação ativa): o alvo não reage */
    if (s.contra) { G.sr = true; G.extra = ('Contra-ataque: o alvo não reage.' + (G.extra ? ' ' + G.extra : '')).trim(); }
    /* ataque de oportunidade: quem ataca está Oculto ou Invisível; sem reação e crítico se acertar.
       Alvo Inconsciente: golpe corpo a corpo que acerta é crítico (o +4 já vem da Velocidade) */
    var oport = temCond(ator, 'oculto') || temCond(ator, 'invisivel'), corpo = s.tipo === 'marcial' || s.tipo === 'fisica' || (s.tipo === 'golpe' && (!s.qual || s.qual === 'punho' || !R.alcanceArma((f.d.equip || {})[s.qual])));
    if (oport) { G.sr = true; G.oport = true; G.extra = (G.extra + ' Ataque de oportunidade (' + (temCond(ator, 'oculto') ? 'Oculto' : 'Invisível') + '): sem reação, crítico se acertar.').trim(); }
    else if (!area && aid && corpo && temCond(aid, 'inconsciente')) { G.oport = true; G.extra = (G.extra + ' Alvo inconsciente: corpo a corpo que acerta é crítico.').trim(); }
    if (G.oport && !G.dobrar && !G.flash) G.crit = true;
    /* Passos Fantasma do alvo: o primeiro que ataca fica Confuso antes do teste */
    var fFa = aid && !area && aid !== ator && APP.ficha(aid);
    if (fFa && fFa.d.combate && fFa.d.combate.fantasma) {
      APP.mexer(ator, { 'd.cond.confuso': true, 'd.condT.confuso': { t: 2, de: String(pub(aid)).slice(0, 40), por: R.MANOBRAS.fantasma.nome, desde: rodada() } });
      if (escreve(aid)) gravar(aid, { 'd.combate.fantasma': null });
      G.extra = (G.extra + ' Passos Fantasma de ' + pub(aid) + ': ficou Confuso.').trim();
    }
    var res = cgS ? { total: n(cgS.tot), critico: !!cgS.crit, falha: !!cgS.falha, texto: String(cgS.txt || cgS.tot) + ' (carregado)' } : G.decap ? { total: G.decap.total, critico: false, falha: false, texto: G.decap.texto } : G.fixo ? { total: G.fixo, critico: false, falha: false, texto: G.fixo + ' (fixo)' } : R.teste(c.attr[G.attr], n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, G.attr) + n(G.atk), null, G.cm);
    /* crítico no golpe: fortificado vira Flash Negro (dano no lugar do golpe, já dobrado, sem somar Liberação Máxima);
       sem fortificar, dano dobrado (a Liberação Máxima já dobra, não soma) */
    if (s.tipo === 'golpe' && res.critico) {
      if (c.fort > 0) { var gf = APP.golpePrep(ator, s.qual, true); if (gf) { G.titulo = gf.nome; G.expr = gf.expr; G.bonus = 0; G.flash = true; G.dobrar = false; G.extra = gf.extra + (G.vampTxt || ''); G.cont = ''; } }
      else if (!G.dobrar) G.crit = true;
    }
    if (s.tipo === 'marcial' && res.critico && !G.dobrar) G.crit = true;
    /* técnica com Flash Negro (combinado com o mestre): no crítico, (3 × Liberação + PEA gasto nela e no Fortificar) × 2 no lugar do dano */
    if (s.tipo === 'tec' && res.critico && info.flash) {
      var pa = n((c.tecnicas[s.id] || {}).pea) + (gt ? (cgS ? n(cgS.fo) : c.fort) : 0), fv = (3 * c.lib + pa) * 2;
      G.titulo = 'Flash Negro: ' + G.titulo; G.expr = String(fv); G.bonus = 0; G.flash = true; G.dobrar = false; G.crit = false;
      G.extra = ('Flash Negro (crítico): (3 × Liberação ' + c.lib + ' + ' + pa + ' PEA) × 2 = ' + fv + ', no lugar do dano. O alvo perde 5 PE e quem acertou recupera 5. ' + G.extra).trim();
    }
    if (md && G.expr) { G.expr += '+' + md.dado; G.extra += ' +' + md.dado + ': alvo ' + md.nome + '.'; }
    var nomeAt = (D.ATRIBUTOS.filter(function (x) { return x.id === G.attr; })[0] || {}).curto || G.attr;
    res.texto = 'Acerto (' + nomeAt + '): ' + res.texto;
    function rolarDano() {
      var rd = R.rolar(G.expr); if (!rd) return null;
      var txt = rd.texto;
      if (G.bonus) { rd.total += G.bonus; txt = txt.replace(/ = -?\d+$/, '') + ' + ' + G.bonus + ' = ' + rd.total; }
      if (G.meio) { var mm = Math.floor(rd.total / 2); rd.total += mm; txt += ' + metade ' + mm + ' = ' + rd.total; }
      if (G.dobrar) { rd.total *= 2; txt += ' × 2 = ' + rd.total; }
      else if (G.crit) { rd.total *= 2; txt += ' × 2 (crítico) = ' + rd.total; }
      return { v: Math.max(0, rd.total), txt: txt };
    }
    var dano = G.expr ? rolarDano() : null;
    if (G.rev && dano) {
      var sobraR = c.atual.pea - dano.v;
      if (sobraR < (c.livreDoMinimo ? 0 : 1)) { APP.toast('Energia Reversa custa o dano em PEA (' + dano.v + ') e ' + APP.nome(f, ator) + ' tem ' + c.atual.pea + '.'); return null; }
      APP.mexer(ator, { 'd.dano.pea': c.pea - sobraR }); G.extra += ' Custou ' + dano.v + ' PEA.';
    }
    /* Múltiplos Golpes: um dano por golpe; o golpe i acerta com o total - 4*i */
    var golpes = [];
    if (n(G.golpes) > 1) for (var gi = 0; gi < n(G.golpes); gi++) golpes.push(gi === 0 ? dano : (G.expr ? rolarDano() : null));
    var acertou = false, alvos = area || [{ id: aid, d: 0 }], raioQ = area && APP.quadrados ? APP.quadrados((info0 || mi0 || {}).area) : 0, nomes = [], ultimo = null;
    alvos.forEach(function (x, i) {
      /* Expansão de Domínio letal: o ataque do dono acerta sem rolar e sem reação (Domínio Simples do alvo cancela) */
      var gar = domG && !domSimplesEm(x.id), rx = gar && res.falha ? Object.assign({}, res, { falha: false, texto: res.texto + ' (acerto garantido)' }) : res;
      var dt = dtPara(ator, x.id), dtUsada = gar || G.decap ? 0 : G.dtFixa || (dt === null || dt === undefined ? 0 : dt);
      var ok = rx.falha ? false : rx.critico ? true : rx.total >= dtUsada, dx = dano;
      var opt = { acao: 'ataque', alvo: { id: x.id, nome: pub(x.id), dt: dtUsada }, fx: G.fx, efeito: G.efeito, extra: G.extra, flash: G.flash };
      if (gar) opt.extra = (opt.extra + ' Acerto garantido (Expansão de Domínio).').trim();
      else if (domG) opt.extra = (opt.extra + ' Domínio Simples: sem acerto garantido.').trim();
      if (golpes.length) {
        var acs = golpes.map(function (gd, i) { return gar || (!rx.falha && ((i === 0 && rx.critico) || rx.total - 4 * i >= dtUsada)); });
        var nAc = acs.filter(Boolean).length;
        ok = nAc > 0;
        dx = G.expr ? { v: golpes.reduce(function (sm, gd, i) { return sm + (acs[i] && gd ? gd.v : 0); }, 0),
          txt: golpes.map(function (gd, i) { return (i + 1) + 'º ' + (acs[i] ? (gd ? gd.v : 0) : 'errou'); }).join(', ') } : null;
        opt.extra = (opt.extra + ' Acertou ' + nAc + ' de ' + golpes.length + ' golpes.').trim();
      }
      if (ok) {
        acertou = true;
        if (dx) { opt.dano = dx.v; opt.danoTxt = dx.txt; }
        if (G.sr || gar) opt.sr = true;
        var emp = G.fisica === 'empurrar' ? Math.max(1, Math.min(4, 1 + Math.floor((res.total - dtUsada) / 5))) : area && G.borda ? Math.max(1, Math.min(10, raioQ - x.d)) : G.emp;
        if (G.cond) { opt.cond = G.cond; opt.condT = G.condT; }
        /* Golpe de Atordoamento: Inconsciente 2 turnos em quem é de grau abaixo, ou no crítico */
        if (G.meio && (rx.critico || grauAbaixo(ator, x.id))) { opt.cond = 'inconsciente'; opt.condT = 2; }
        if (G.cont) opt.cont = G.cont;
        if (G.tec) opt.tec = true;
        if (G.vamp) opt.vamp = G.vamp;
        /* quem ataca e pode gravar no alvo (mestre, ou a ficha é dele) já aplica na hora; o aparelho do alvo só mostra a reação */
        if (escreve(x.id)) opt.ap = true;
        if (emp) opt.emp = emp;
      }
      nomes.push(pub(x.id) + (ok ? '' : ' (errou)'));
      /* na área, só o último aparece grande no meio, com a lista de todos */
      if (i < alvos.length - 1) { opt.quieto = true; opt.semPalco = true; }
      else if (area) opt.extra = ((info0 && info0.presos ? 'Em todos os presos: ' : 'Área: ') + nomes.join(', ') + '. ' + (G.extra || '')).trim();
      ultimo = APP.rolagem(ator, G.titulo, rx, opt);
    });
    /* Saque Rápido sai sempre; Lua Nebulosa, quando acerta: o Domínio Simples cai e fica 4 turnos em recarga */
    if (sq && (s.tipo === 'saque' || acertou)) APP.mexer(ator, { 'd.combate.domSimples': null, 'd.combate.luar': null, 'd.combate.domSimplesRec': 4 });
    /* Imobilizar do golpe marcial: quem segura fica preso junto */
    if (mi0 && mi0.emSi && acertou) { var oS = {}; emSi(oS, f, ator, { nome: gm0.nome || 'Golpe marcial' }, { emSi: mi0.emSi, emSiT: mi0.emSiT }); APP.mexer(ator, oS); }
    /* Flash Negro que acerta: quem acertou recupera 5 PE, ganha o 120% e a Visualização (o alvo perde 5 PE no aplicar) */
    if (G.flash && acertou && APP.flashFeito) APP.flashFeito(ator);
    return ultimo;
  };
  /* ---------- shikigami: ator é a peça dele ('tk:ID'), ou a ficha de quem invocou quando rola sem alvo.
     Golpe: Físico, dano Físico d4 (dano padrão do livro), não gasta PE. Ação pré-definida: 1 PE por efeito, Físico ou Jujutsu (encantada). ---------- */
  function travaPeca(t, k) {
    return Object.keys((t && t.cond) || {}).filter(function (c) { var x = condDe(c); return x && x.trava && x.trava[k]; })[0] || '';
  }
  function atacarSh(ator, aid, s) {
    var f = APP.ficha(s.fid), sh = f && f.d.shikigamis && f.d.shikigamis[s.sid]; if (!sh || !APP.pode(f)) return null;
    var sc = R.shikigami(sh), nome = sh.nome || 'Shikigami', p = tokDe(ator);
    if (!sh.invocado || sh.destruido) { APP.toast(nome + ' não está em campo.'); return null; }
    var tv = p && travaPeca(p.t, 'agir');
    if (tv) { APP.toast(nome + ' está ' + nomeCond(tv) + ': não pode agir agora.'); return null; }
    var a = s.acao === 'golpe' ? null : sc.pre.filter(function (x) { return x.id === s.acao; })[0];
    if (s.acao !== 'golpe' && !a) return null;
    if (aid && p) { var lg = APP.longe ? APP.longe(ator, aid, s) : ''; if (lg) { APP.toast(nomeF(aid) + ' está ' + lg.replace(/^longe: /, 'a ') + '.'); return null; } }
    if (a && sc.atual.pe < a.custo) { APP.toast(nome + ' não tem PE pra ' + a.nome + ' (' + a.custo + ' PE, tem ' + sc.atual.pe + ').'); return null; }
    var extra = a ? '−' + a.custo + ' PE de ' + nome + '.' : '';
    if (a) { var o = {}; o['d.shikigamis.' + s.sid + '.dano.pe'] = n(sh.dano && sh.dano.pe) + a.custo; APP.mexer(s.fid, o); }
    var atk = a ? a.atk : 'fisico', expr = a ? a.dado : sc.golpe, titulo = a ? a.nome : 'Golpe', fx = a && a.encantada ? 'energia' : 'impacto';
    if (a && !a.ataque) {
      var ru = R.teste(sc.attr[atk], 0); ru.texto = (a.encantada ? 'Jujutsu' : 'Físico') + ': ' + ru.texto;
      return APP.rolagem(p ? ator : s.fid, (p ? '' : nome + ': ') + titulo, ru, { acao: 'uso', quem: nome, efeito: a.texto, extra: extra, fx: 'energia' });
    }
    var preso = aid ? maisDadoEm(aid) : '', md = aid ? maisDanoEm(aid) : null;
    if (preso && expr) { expr = R.maisDados(expr, 1); extra += ' +1 dado: alvo ' + preso + '.'; }
    var res = R.teste(sc.attr[atk], 0), crit = res.critico && !!expr;
    if (md && expr) { expr += '+' + md.dado; extra += ' +' + md.dado + ': alvo ' + md.nome + '.'; }
    res.texto = 'Acerto (' + (atk === 'jujutsu' ? 'JUJ' : 'FÍS') + '): ' + res.texto;
    var dano = null, rd = expr && R.rolar(expr);
    if (rd) { var txt = rd.texto; if (crit) { rd.total *= 2; txt += ' × 2 (crítico) = ' + rd.total; } dano = { v: Math.max(0, rd.total), txt: txt }; }
    if (!aid) {
      var o0 = { acao: 'teste', quem: nome, extra: extra.trim(), fx: fx, de: null };
      if (dano) { o0.dano = dano.v; o0.danoTxt = dano.txt; }
      return APP.rolagem(p ? ator : s.fid, (p ? '' : nome + ': ') + titulo, res, o0);
    }
    var dt = dtPara(ator, aid), dtU = dt === null || dt === undefined ? 0 : dt, ok = res.falha ? false : res.critico ? true : res.total >= dtU;
    var opt = { acao: 'ataque', alvo: { id: aid, nome: pub(aid), dt: dtU }, fx: fx, quem: nome, efeito: a ? a.texto : '', extra: ('Shikigami de ' + APP.nome(f, s.fid) + '. ' + extra).trim() };
    if (ok) {
      if (dano) { opt.dano = dano.v; opt.danoTxt = dano.txt; }
      if (a && a.cond) { opt.cond = a.cond; opt.condT = a.condT; }
      if (a && a.cont) opt.cont = contTxt(a.cont);
      if (a && a.empurra) opt.emp = a.empurra;
      if (a && a.encantada) opt.tec = true;
      if (escreve(aid)) opt.ap = true;
    }
    return APP.rolagem(p ? ator : s.fid, titulo, res, opt);
  }
  APP.travaPeca = travaPeca;
  /* arma em mãos: a primeira arma branca com dado (ou a primeira com dado) */
  function armaDe(f) {
    var l = R.lista(f.d.equip).filter(function (it) { return it.dado && R.rolar(it.dado); });
    var b = l.filter(function (it) { return !R.alcanceArma(it); })[0] || l[0];
    return b ? b.id : 'punho';
  }
  /* quem esta ficha prendeu (condição k posta por ela): fichas e peças sem ficha, em qualquer lugar do mapa */
  function presosDe(ator, k) {
    var nome = (APP.ficha(ator) || { d: {} }).d.nome;
    return (APP.alvos(ator) || []).filter(function (a) {
      var f = APP.ficha(a.id), x;
      if (f) x = f.d.cond && f.d.cond[k] ? (f.d.condT || {})[k] : null;
      else { var p = APP.pecaDe && APP.pecaDe(a.id); x = p && p.t.cond ? p.t.cond[k] : null; }
      return !!x && (x.pf ? x.pf === ator : !!nome && x.de === nome);
    }).map(function (a) { return { id: a.id, d: 0 }; });
  }
  APP.presosDe = presosDe;
  /* condição em quem usa (ex.: Sangrando 1 turno ao usar) */
  function emSi(o, f, id, t, info) {
    if (!info.emSi || !condDe(info.emSi)) return;
    o['d.cond.' + info.emSi] = true;
    o['d.condT.' + info.emSi] = { t: info.emSiT, de: String(f.d.nome || '').slice(0, 40), por: String(t.nome || 'Técnica').slice(0, 60), dt: 0 };
  }

  /* ---------- resolver: quem manda na ficha do alvo aplica na hora e ainda pode reagir (se der, desfaz) ---------- */
  var pend = {}, feito = {};
  function marca(r) { return APP.marca(r); }
  function levou(aid, k) {
    var f = APP.ficha(aid); if (f) return f.levou && f.levou[k];
    var p = tokDe(aid); return p && p.t.levou && p.t.levou[k];
  }
  APP.resolver = function (r, proprio) {
    if (r && r.acao === 'vamp') return curarDe(r);
    if (r && r.acao === 'teste' && r.ok && r.alvoId && /^Romper /.test(r.titulo || '')) return romperDe(r);
    if (!r || r.acao !== 'ataque' || !r.ok || !r.alvoId) return;
    var k = marca(r), f = APP.ficha(r.alvoId);
    if (pend[k] || feito[k] || (!f && !tokDe(r.alvoId))) return;
    if (levou(r.alvoId, k)) { feito[k] = true; return; }
    if (Date.now() - n(r.em) > 120000) return;
    if (r.secreta) { if (escreve(r.alvoId)) aplicar(r, 'levou'); return; }
    var aut = autoridade(r.alvoId), aplica = proprio ? !!r.ap || aut : !r.ap && aut;
    if (!aplica && !aut) {
      /* reserva: o mestre aplica se ninguém aplicou (o dono pode estar sem o site aberto) */
      if (!r.ap && (APP.gm || APP.visaoJog) && escreve(r.alvoId) && temEfeito(r)) {
        var atraso = 8000 + (parseInt(String(eu()).replace(/\W/g, '').slice(-4), 36) || 0) % 4000;
        setTimeout(function () { if (!levou(r.alvoId, k) && !feito[k] && !pend[k]) aplicar(r, 'levou'); }, atraso);
      }
      return;
    }
    var reage = aut && !r.sr && podeReagir(r.alvoId, k) && !protecaoPara(r.alvoId, r);
    if (aplica) aplicar(r, 'levou');
    if (!reage || (!f && !tokDe(r.alvoId))) return;
    pend[k] = { r: r, t: setTimeout(function () { if (pend[k]) { delete pend[k]; APP.render(); } }, 25000) };
    if (proprio && APP.palcoFixar) APP.palcoFixar(k);
  };
  APP.pendente = function (r) { return !!(r && pend[marca(r)]); };
  function fim(k) { var p = pend[k]; if (p) { clearTimeout(p.t); delete pend[k]; } return p && p.r; }
  APP.reacaoHtml = function (r) {
    if (!r || r.acao !== 'ataque' || !r.ok || !r.alvoId) return '';
    var k = marca(r), f = APP.ficha(r.alvoId), p = !f && tokDe(r.alvoId), nome = f ? APP.nome(f, r.alvoId) : p ? p.t.nome || r.alvo : r.alvo, lv = levou(r.alvoId, k);
    var st = !lv ? '' : n(lv.v) === -2 ? h(lv.p || 'A proteção') + ' de ' + h(nome) + ' anulou o golpe.' :
      h(nome) + (n(lv.v) < 0 ? ' se livrou do golpe.' : ' levou o golpe' + (n(lv.v) > 0 ? ': −' + n(lv.v) + ' PV' : '') + (lv.c ? ', ' + h(nomeCond(lv.c)) : '') + '.');
    var sh = !f && p && p.t.fsh && APP.shDe ? APP.shDe(r.alvoId) : null;
    if (!pend[k] || (!f && !sh)) return st ? '<p class="nota reagiu">' + st + '</p>' : feito[k] ? '<p class="nota reagiu">' + h(nome) + ' já reagiu.</p>' : '';
    var c = f ? APP.c(r.alvoId) : { attr: sh.sc.attr }, res = APP.golpeResumo(r), ja = lv && n(lv.v) >= 0;
    return '<div class="reage">' + (st ? '<p class="reagiu">' + st + '</p>' : '') + '<p><b>' + h(nome) + '</b> ainda pode reagir. Precisa de ' + n(r.total) + ' ou mais.' +
      (res ? (ja ? ' Se der, desfaz: ' : ' Se não der: ') + '<b>' + h(res) + '</b>.' : '') + '</p><div class="linha">' +
      '<button class="bt" data-a="reagir" data-v="desviar" data-n="' + h(k) + '">Desviar <small>2d10+' + c.attr.agilidade + '</small></button>' +
      '<button class="bt" data-a="reagir" data-v="bloquear" data-n="' + h(k) + '">Bloquear <small>2d10+' + c.attr.fisico + '</small></button></div>' +
      (f ? maisReacao(r.alvoId, c, lv, k) : '') +
      '<button class="bt link" data-a="nao-reagir" data-n="' + h(k) + '">' + (ja ? 'Deixar assim' : 'Não reagir') + '</button>' +
      '<p class="nota mini">Dá pra reagir por 25 segundos.' + (sh ? ' Shikigami que reage perde a ação no próximo turno.' : '') + '</p></div>';
  };
  /* mais jeitos de reagir: Reforçar (depois que o golpe tirou PV) e as manobras de reação que a ficha cumpre */
  function maisReacao(aid, c, lv, k) {
    var f = APP.ficha(aid), b = '', dn = lv ? n(lv.v) : 0;
    function bt(v, t) { return '<button class="bt" data-a="reagir" data-v="' + v + '" data-n="' + h(k) + '">' + t + '</button>'; }
    if (dn > 0 && c.pea > 0) b += bt('reforcar', 'Reforçar <small>2d10+' + c.attr.jujutsu + ' · PEA tira dano</small>');
    R.manobras(f.d, c, 'r').forEach(function (id) {
      var M = R.MANOBRAS[id];
      if (id === 'reforco' && (dn <= 0 || (APP.recargaTxt && APP.recargaTxt(aid, 'xreforco')))) return;
      b += bt(id, M.nome + ' <small>' + M.pe + ' PE · ' + (id === 'saltos' ? '+' + c.attr.fisico + ' no Desviar' : M.txt) + '</small>');
    });
    return b ? '<div class="linha">' + b + '</div>' : '';
  }
  /* Reforçar (reação passiva): 2d10 + Jujutsu contra a execução do ataque dá o limite de PEA; cada PEA tira 1 de dano (2 no crítico).
     Reforço Automático (manobra): 4 PE, sem teste, tira metade do dano e custa essa metade em PEA. O golpe já entrou: devolve o PV */
  function reforcar(r, k, auto) {
    var aid = r.alvoId, f = APP.ficha(aid), c = APP.c(aid), lv = levou(aid, k); if (!f || !APP.pode(f)) return;
    var dn = lv && n(lv.v) > 0 ? n(lv.v) : 0, livre = Math.max(0, c.atual.pea - (c.livreDoMinimo ? 0 : 1)), o = {}, F, x = null, txt;
    if (auto) {
      F = { tira: Math.floor(dn / 2) }; F.pea = F.tira;
      o['d.dano.pe'] = c.pe - (c.atual.pe - R.MANOBRAS.reforco.pe);
      if (APP.recargaPor) o['d.recarga.xreforco'] = APP.recargaPor(R.MANOBRAS.reforco.rec);
      txt = 'Reforço Automático (4 PE, sem teste): tirou ' + F.tira + ' de ' + dn + ' de dano por ' + F.pea + ' PEA.';
    } else {
      x = R.teste(c.attr.jujutsu, n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, 'jujutsu'));
      F = R.reforco(x, n(r.total), dn, livre);
      txt = 'Jujutsu ' + x.texto + ' contra ' + n(r.total) + ' do ataque. ' + (x.falha ? 'Falha crítica: não reforçou.' :
        'Até ' + F.lim + ' PEA' + (F.mult > 1 ? ' (crítico: cada um tira 2)' : '') + ': gastou ' + F.pea + ' e tirou ' + F.tira + ' de ' + dn + ' de dano.');
    }
    if (F.pea) o['d.dano.pea'] = c.pea - (c.atual.pea - F.pea);
    var dp = lv && lv.dp !== undefined ? n(lv.dp) : dn, volta = Math.min(F.tira, dp);
    if (volta > 0 && !c.semPV) { o['d.dano.pv'] = Math.max(0, n(f.d.dano && f.d.dano.pv) - volta); if (lv.pm) o['d.cond.premorte'] = null; }
    if (F.tira) { o['levou.' + k + '.v'] = dn - F.tira; o['levou.' + k + '.dp'] = Math.max(0, dp - volta); }
    gravar(aid, o);
    APP.toast(APP.nome(f, aid) + ': ' + txt);
    if (APP.estado.folha && APP.estado.folha.tipo === 'rolagem') APP.estado.folha.de = null;
    return APP.rolagem(aid, auto ? 'Reforço Automático' : 'Reforçar', x ? { total: x.total, texto: txt, critico: x.critico, falha: x.falha } : { total: F.tira, texto: txt }, { acao: 'teste', fx: 'energia' });
  }
  A.reagir = function (qual, k) {
    /* manobra junto da reação: confere PE (e o PEA do Reforço Automático) antes de gastar a reação */
    var M = R.MANOBRAS[qual], r0 = pend[k] && pend[k].r, c0 = r0 && APP.ficha(r0.alvoId) && APP.c(r0.alvoId);
    if (M && c0 && c0.atual.pe < M.pe) { APP.toast(M.nome + ' gasta ' + M.pe + ' PE e só tem ' + c0.atual.pe + '.'); return; }
    if (qual === 'reforco' && c0) {
      var lv0 = levou(r0.alvoId, k), q0 = Math.floor(Math.max(0, n(lv0 && lv0.v)) / 2);
      if (c0.atual.pea - q0 < (c0.livreDoMinimo ? 0 : 1)) { APP.toast('Reforço Automático custa ' + q0 + ' PEA e só tem ' + c0.atual.pea + '.'); return; }
    }
    var r = fim(k); if (!r) return;
    var f = APP.ficha(r.alvoId), c = f && APP.c(r.alvoId), at = qual === 'bloquear' ? 'fisico' : 'agilidade';
    APP.fecharPop && APP.fecharPop(k);
    if (!f) {
      var sh = APP.shDe && APP.shDe(r.alvoId); if (!sh) return;
      var rs = APP.rolagem(r.alvoId, qual === 'bloquear' ? 'Bloquear' : 'Desviar', R.teste(sh.sc.attr[at], 0),
        { acao: 'reacao', quem: sh.s.nome || 'Shikigami', alvo: { id: r.ficha, nome: r.quem, dt: n(r.total) }, extra: 'Perde a ação no próximo turno.' });
      if (rs && rs.ok) desfazerSh(r, sh); else if (levou(r.alvoId, k)) APP.toast('Não deu: fica como está.');
      if (APP.estado.folha && APP.estado.folha.tipo === 'rolagem') APP.estado.folha.de = null;
      return;
    }
    if (qual === 'reforcar' || qual === 'reforco') return reforcar(r, k, qual === 'reforco');
    /* Super Salto (+2) e Saltos no Ar (+Físico): pagam o PE e desviam com o bônus */
    var mb = 0;
    if (M) { mb = qual === 'salto' ? 2 : c.attr.fisico; APP.mexer(r.alvoId, { 'd.dano.pe': c.pe - (c.atual.pe - M.pe) }); }
    /* Atordoado: teste de Agilidade contra DT 20 fixa */
    var a20 = at === 'agilidade' && D.CONDICOES.some(function (x) { return x.agi20 && f.d.cond && f.d.cond[x.id]; });
    var rr = APP.rolarTeste(r.alvoId, qual === 'bloquear' ? 'Bloquear' : (M ? M.nome + ': ' : '') + 'Desviar' + (a20 ? ' (Atordoado, DT 20)' : ''), c.attr[at], n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, at) + mb,
      { acao: 'reacao', alvo: { id: r.ficha, nome: r.quem, dt: a20 ? 20 : n(r.total) } });
    if (rr && rr.ok) desfazer(r, qual === 'bloquear'); else if (levou(r.alvoId, k)) APP.toast('Não deu: fica como está.');
    if (APP.estado.folha && APP.estado.folha.tipo === 'rolagem') APP.estado.folha.de = null;
    /* deu: pode contra-atacar (reação ativa) */
    if (rr && rr.ok && APP.contraOferecer) APP.contraOferecer(r.alvoId, r);
  };
  A['nao-reagir'] = function (x, k) {
    var r = fim(k); if (!r) return;
    APP.fecharPop && APP.fecharPop(k);
    if (APP.estado.folha && APP.estado.folha.tipo === 'rolagem') APP.estado.folha = null;
    APP.render();
  };

  /* ---------- aplicar na ficha do alvo ---------- */
  function aplicar(r, como) {
    var aid = r.alvoId, f = APP.ficha(aid), k = marca(r);
    if (!f && tokDe(aid)) return aplicarPeca(r, tokDe(aid), k);
    feito[k] = true;
    if (!f || !APP.pode(f) || levou(aid, k)) return;
    if (!temEfeito(r)) return;
    var c = APP.c(aid), o = {}, msg = [], nome = APP.nome(f, aid);
    var pr = como !== 'desviou' ? protecaoPara(aid, r) : null;
    o['levou.' + k] = pr ? { em: n(r.em), v: -2, p: pr.nome } : { em: n(r.em), v: como === 'desviou' ? -1 : n(r.dano) };
    podar(f, o);
    if (f.d.combate && f.d.combate.fantasma) o['d.combate.fantasma'] = null;
    if (pr) {
      if (n(pr.usos) === 1) o['d.protecao.' + pr.id] = null; else if (n(pr.usos) > 1) o['d.protecao.' + pr.id + '.usos'] = n(pr.usos) - 1;
      gravar(aid, o); APP.toast(nome + ': ' + pr.nome + ' anulou ' + (r.titulo || 'o golpe') + '.'); APP.efeito('gasto');
      if (pr.contra) contraAtaque(aid, r, pr);
      return;
    }
    if (como === 'desviou') {
      gravar(aid, o); APP.toast(nome + ' se livrou do golpe.'); return;
    }
    /* o que entrou fica anotado na marca, pra desfazer se a reação der */
    var lv = o['levou.' + k], d = f.d, dn = n(r.dano);
    /* energia positiva: Maldição leva o dobro, Mestiço 1,5x, quem é vivo (Humano, Shimuriano, Corpo Amaldiçoado) nada */
    if (/^Energia Reversa/.test(String(r.titulo || '')) && dn > 0) {
      dn = Math.floor(dn * (d.especie === 'maldicao' ? 2 : d.especie === 'mestico' ? 1.5 : 0)); lv.v = dn;
      if (!dn) msg.push('energia positiva não fere quem é vivo');
    }
    var mo = R.molhado(d, APP.fxDe ? APP.fxDe(r) : r.fx, dn);
    if (mo.txt) { dn = mo.v; lv.v = dn; msg.push(mo.txt); }
    var fa = r.ficha && APP.ficha(r.ficha);
    if (dn > 0 && fa && fa.d.especie === 'maldicao' && puraSobre(r.ficha)) { dn = Math.floor(dn / 2); lv.v = dn; msg.push('Barreira Pura: metade'); }
    var adM = antiDef(aid, r, d);
    if (adM && adM.metade && dn > 0) { dn = Math.floor(dn / 2); lv.v = dn; msg.push(adM.nome + ': metade'); }
    if (r.danoTxt && dn > 0 && !c.semPV) {
      var m = R.mudar(f.d, c, 'pv', -dn, false);
      o['d.dano.pv'] = m.dano; lv.dp = m.dano - n(d.dano && d.dano.pv); msg.push('−' + dn + ' PV (' + m.atual + '/' + c.pv + ')');
      if (m.eventos.indexOf('premorte') >= 0 && !(d.cond && d.cond.premorte)) { o['d.cond.premorte'] = true; lv.pm = true; msg.push(d.reflexao ? 'já usou a Reflexão Pré-Morte: morte' : 'Pré-Morte'); }
      if (m.eventos.indexOf('morte') >= 0) msg.push('golpe de 60 ou mais: morte');
      /* Inconsciente acorda ao levar dano (Desmaiado e Pré-Morte não) */
      if (d.cond && d.cond.inconsciente) { o['d.cond.inconsciente'] = null; o['d.condT.inconsciente'] = null; msg.push('acordou'); }
      /* Vampirismo: o preso (de antes deste golpe) ou o próprio golpe que rouba vida sem condição */
      var vs = !r.cond && n(r.vamp) && r.ficha ? { fid: r.ficha, vamp: n(r.vamp), de: r.quem } : null, fv = fonteVamp(d);
      if (vs && fv && fv.vamp >= vs.vamp) vs = null;
      /* a aura do golpe não tira vida de quem não tem (maldição, Corpo Amaldiçoado): o mestre decide */
      if (vs && !r.tec && (d.especie === 'maldicao' || d.especie === 'corpo')) { vs = null; if (!fv) msg.push('sem vida pra drenar (o mestre decide)'); }
      var vp = vampiro(aid, lv.dp, o, vs);
      if (vp) { lv.vf = vp.fid; lv.vq = vp.q; msg.push(vp.nome + ' recupera ' + vp.q + ' PV'); }
    } else lv.v = 0;
    /* Flash Negro: o alvo perde 5 PE (guarda quanto saiu de fato, pra desfazer) */
    if (/^Flash Negro/.test(String(r.titulo || '')) && n(r.dano) > 0) {
      var mp = R.mudar(f.d, c, 'pe', -5, false);
      if (mp.dano !== n(d.dano && d.dano.pe)) { o['d.dano.pe'] = mp.dano; lv.pe = mp.dano - n(d.dano && d.dano.pe); msg.push('−5 PE (Flash Negro)'); }
    }
    var ct = contDe(r.cont);
    if (r.cond && condDe(r.cond)) {
      var nv = novaCond(r, d.cond && d.cond[r.cond] ? (d.condT || {})[r.cond] || {} : null);
      /* condição que já dá dano por turno (Queimando, Sangrando...): o dano por turno da técnica vira o dado dela (Queimando 2º grau = 2d10) */
      if (ct && !ct.ate && condDe(r.cond).dano) { nv.dado = ct.dado; ct = null; }
      else if (!nv.dado && x0dado(d, r.cond)) nv.dado = x0dado(d, r.cond);
      /* Congelado em quem está Molhado fica o dobro do tempo */
      if (r.cond === 'congelado' && d.cond && d.cond.molhado && n(nv.t)) nv.t = Math.min(20, n(nv.t) * 2);
      if (!(d.cond && d.cond[r.cond])) lv.c = r.cond;
      else { lv.cc = r.cond; lv.cx = (d.condT || {})[r.cond] || { t: 0 }; }
      o['d.cond.' + r.cond] = true;
      o['d.condT.' + r.cond] = nv;
      msg.push(condMsg(r.cond, nv));
    }
    if (ct) {
      lv.e = R.novoId();
      o['d.efeitos.' + lv.e] = { nome: ct.nome, dado: ct.dado, t: ct.t, de: String(r.quem || '').slice(0, 40), desde: ct.div ? rodada() - 1 : rodada(), o: Date.now() };
      if (ct.ate) o['d.efeitos.' + lv.e].ate = ct.ate;
      if (ct.div) o['d.efeitos.' + lv.e].inev = true;
      msg.push(ct.div ? ct.nome + ': ' + ct.dado + ' no começo da próxima vez' : ct.nome + ' ' + ct.dado + ' por turno' + (ct.ate ? ' enquanto ' + nomeCond(ct.ate) : ''));
    }
    var pc = n(r.emp) && APP.empurrar && APP.pecaDe && APP.pecaDe(aid);
    if (pc) { lv.px = n(pc.t.x); lv.py = n(pc.t.y); }
    gravar(aid, o);
    if (pc) { var e = APP.empurrar(aid, r.ficha, n(r.emp)); if (e) msg.push('empurrado ' + e + ' quadrado' + (e > 1 ? 's' : '')); }
    APP.toast(nome + ': ' + (msg.join(' · ') || 'levou o golpe') + '.');
    APP.efeito('dano');
  }
  /* condição do golpe. Já preso de novo (condição que dá pra soltar): soma uma camada (n), e cada Se soltar tira uma.
     Turnos: o maior dos dois (0 = até soltar). DT: a maior. Vampirismo de antes continua. */
  function x0dado(d, k) { var x = (d.condT || {})[k]; return d.cond && d.cond[k] && x && x.dado ? x.dado : ''; }
  function novaCond(r, x0) {
    var nv = { t: Math.max(0, Math.min(20, n(r.condT))), de: String(r.quem || '').slice(0, 40), por: String(r.titulo || '').slice(0, 60), dt: n(r.total), desde: rodada() };
    if (r.ficha) nv.pf = String(r.ficha).slice(0, 40);
    if (n(r.vamp) && r.ficha) { nv.fid = String(r.ficha).slice(0, 40); nv.vamp = n(r.vamp); }
    if (!x0) return nv;
    if (condDe(r.cond).soltar) {
      nv.n = Math.min(9, (n(x0.n) || 1) + 1);
      nv.dt = Math.max(n(x0.dt), nv.dt);
      nv.t = !n(x0.t) || !nv.t ? 0 : Math.max(n(x0.t), nv.t);
    }
    if (!nv.fid && x0.fid) { nv.fid = x0.fid; nv.vamp = n(x0.vamp); }
    if (x0.vr) nv.vr = n(x0.vr);
    return nv;
  }
  function condMsg(c, nv) {
    var dd = nv.dado || (condDe(c) || {}).dano;
    return nomeCond(c) + (n(nv.n) > 1 ? ' ' + n(nv.n) + ' vezes (precisa se soltar ' + n(nv.n) + ' vezes)' : '') + (dd ? ' (' + dd + ' por turno)' : '') + (n(nv.t) ? ' por ' + n(nv.t) + ' turnos' : '');
  }
  /* peça sem ficha: condição, peça presa e empurrão ficam na peça; PV não tem onde sair */
  function aplicarPeca(r, p, k) {
    feito[k] = true;
    var t = p.t, aid = r.alvoId, nome = t.nome || r.alvo || 'Peça';
    if ((t.levou && t.levou[k]) || !temEfeito(r) || !escreve(aid)) return;
    var o = {}, msg = [];
    o['levou.' + k] = { em: n(r.em), v: n(r.dano) };
    Object.keys(t.levou || {}).sort(function (a, b) { return n(t.levou[a].em) - n(t.levou[b].em); }).slice(0, -11).forEach(function (x) { o['levou.' + x] = null; });
    /* shikigami: o PV sai da ficha de quem invocou; PV 0 (ou invocação parcial, que cai com qualquer golpe) destrói e tira do mapa */
    if (t.fsh && danoSh(t, r, o['levou.' + k], msg)) { APP.toast(nome + ': ' + msg.join(' · ') + '.'); APP.efeito('dano'); APP.render(); return; }
    if (r.cond && condDe(r.cond)) {
      var ja = t.cond && t.cond[r.cond], nc = novaCond(r, ja || null);
      delete nc.fid; delete nc.vamp; delete nc.vr;
      nc.dtAntes = ja ? (typeof ja.dtAntes === 'number' ? ja.dtAntes : null) : typeof t.dt === 'number' ? t.dt : null;
      o['cond.' + r.cond] = nc;
      if (!ja) o['levou.' + k].c = r.cond;
      if (condDe(r.cond).dt0) { o.preso = true; o.dt = 0; }
      msg.push(condMsg(r.cond, nc));
    }
    if (n(r.emp)) { o['levou.' + k].px = n(t.x); o['levou.' + k].py = n(t.y); }
    Object.keys(o).forEach(function (x) { APP.banco && por(t, x, o[x]); });
    APP.banco.token(p.tk, o).catch(function () { });
    if (n(r.emp) && APP.empurrar) { var e = APP.empurrar(aid, r.ficha, n(r.emp)); if (e) msg.push('empurrado ' + e + ' quadrado' + (e > 1 ? 's' : '')); }
    var semPV = !t.fsh && (n(r.dano) > 0 || contDe(r.cont));
    APP.toast(nome + ': ' + (msg.join(' · ') || 'levou o golpe') + '.' + (semPV ? ' É peça sem ficha: não tem PV pra tirar. Pra ter PV, crie um NPC na Mesa e ponha a peça dele.' : ''));
    APP.efeito('dano'); APP.render();
  }
  /* dano no shikigami: devolve true se ele foi destruído (a peça já saiu) */
  function danoSh(t, r, lv, msg) {
    var f = APP.ficha(t.fsh), s = f && f.d.shikigamis && f.d.shikigamis[t.sh]; if (!s || !APP.pode(f)) return false;
    var sc = R.shikigami(s), dn = n(r.dano), antes = n(s.dano && s.dano.pv), o = {}, b = 'd.shikigamis.' + t.sh + '.';
    var novo = Math.min(sc.pv, antes + (r.danoTxt ? dn : 0));
    if (novo !== antes) { o[b + 'dano.pv'] = novo; lv.dp = novo - antes; msg.push('−' + dn + ' PV (' + (sc.pv - novo) + '/' + sc.pv + ')'); }
    var cai = s.parcial || (novo >= sc.pv && sc.pv > 0);
    if (cai) { APP.shDestruido(t.fsh, t.sh, o); msg.push(s.parcial ? 'invocação parcial: qualquer golpe destrói' : 'destruído', 'recarga de 6 turnos'); }
    if (Object.keys(o).length) gravar(t.fsh, o);
    return cai;
  }
  /* a reação do shikigami deu: o PV volta, a condição sai e a peça volta pro lugar */
  function desfazerSh(r, sh) {
    var k = marca(r), lv = levou(r.alvoId, k), t = sh.t, o = {}, b = 'd.shikigamis.' + sh.sid + '.';
    var ot = {}; ot['levou.' + k] = { em: n(r.em), v: -1 }; por(t, 'levou.' + k, ot['levou.' + k]);
    if (lv && n(lv.dp) > 0) { o[b + 'dano.pv'] = Math.max(0, n(sh.s.dano && sh.s.dano.pv) - n(lv.dp)); gravar(sh.fid, o); }
    if (lv && lv.c && t.cond && t.cond[lv.c]) tirarCondPeca(sh.tk, lv.c, true);
    if (lv && lv.px !== undefined) { ot.x = n(lv.px); ot.y = n(lv.py); t.x = ot.x; t.y = ot.y; }
    APP.banco.token(sh.tk, ot).catch(function () { });
    APP.toast((sh.s.nome || 'Shikigami') + ' se livrou: o golpe foi desfeito.');
    APP.render();
  }
  function por(o, cam, v) {
    var p = cam.split('.'), x = o;
    for (var i = 0; i < p.length - 1; i++) { if (!x[p[i]] || typeof x[p[i]] !== 'object') x[p[i]] = {}; x = x[p[i]]; }
    if (v === null) delete x[p[p.length - 1]]; else x[p[p.length - 1]] = v;
  }
  /* condições na peça sem ficha: o mestre vê e tira no painel; contam turno na rodada nova */
  APP.pecaCondHtml = function (tk, t) {
    var l = Object.keys(t.cond || {}); if (!l.length) return '';
    var pode = APP.gm || t.dono === eu();
    return '<ul class="cds">' + l.map(function (c) {
      var x = t.cond[c] || {};
      return '<li class="cd-i" data-key="tc' + h(c) + '"><div><b>' + h(nomeCond(c)) + '</b>' + (n(x.n) > 1 ? ' <span class="tag">' + n(x.n) + ' vezes</span>' : '') + (n(x.t) ? ' <span class="tag">' + n(x.t) + ' turno' + (n(x.t) > 1 ? 's' : '') + '</span>' : '') +
        (x.por ? '<small>por ' + h(x.por) + (x.de ? ', de ' + h(x.de) : '') + '</small>' : '') + '</div>' +
        (pode ? '<button class="bt mini menos" data-a="tk-cond-tirar" data-v="' + h(c) + '" data-n="' + h(tk) + '" aria-label="Tirar">×</button>' : '') + '</li>';
    }).join('') + '</ul>';
  };
  /* tira uma camada (o × do mestre); tudo = acabou o tempo */
  function tirarCondPeca(tk, c, tudo) {
    var t = (APP.estado.tokens || {})[tk]; if (!t || !t.cond || !t.cond[c]) return;
    var o = {};
    if (!tudo && n(t.cond[c].n) > 1) { o['cond.' + c + '.n'] = n(t.cond[c].n) - 1; por(t, 'cond.' + c + '.n', o['cond.' + c + '.n']); APP.banco.token(tk, o).catch(function () { }); return; }
    o['cond.' + c] = null;
    var outra = Object.keys(t.cond).some(function (x) { return x !== c && (condDe(x) || {}).dt0; });
    if ((condDe(c) || {}).dt0 && !outra) { o.preso = false; var d0 = t.cond[c].dtAntes; o.dt = typeof d0 === 'number' ? d0 : null; }
    Object.keys(o).forEach(function (x) { por(t, x, o[x]); });
    APP.banco.token(tk, o).catch(function () { });
  }
  A['tk-cond-tirar'] = function (c, tk) { tirarCondPeca(tk, c); APP.render(); };
  function tiquePecas() {
    var T = APP.estado.tokens || {};
    Object.keys(T).forEach(function (tk) {
      var t = T[tk]; if (t.ficha || !t.cond || !(APP.gm || t.dono === eu())) return;
      Object.keys(t.cond).forEach(function (c) {
        var x = t.cond[c]; if (!x || !n(x.t)) return;
        if (n(x.t) <= 1) tirarCondPeca(tk, c, true);
        else { var o = {}; o['cond.' + c + '.t'] = n(x.t) - 1; por(t, 'cond.' + c + '.t', n(x.t) - 1); APP.banco.token(tk, o).catch(function () { }); }
      });
    });
  }

  /* grava já (sem esperar os 400 ms de juntar escritas) e a peça acompanha na hora (presa, DT) */
  function gravar(id, o) {
    APP.mexer(id, o);
    if (APP.enviar) APP.enviar(id);
    if (APP.pecasJa) APP.pecasJa();
  }
  /* a reação deu: tira o que o golpe pôs (PV volta, condição e dano por turno saem, a peça volta pro lugar) */
  function desfazer(r, bloq) {
    var aid = r.alvoId, f = APP.ficha(aid), k = marca(r), lv = levou(aid, k); if (!f || !APP.pode(f)) return;
    var nome = APP.nome(f, aid), o = {};
    o['levou.' + k] = { em: n(r.em), v: -1 };
    if (!lv || n(lv.v) < 0) { gravar(aid, o); APP.toast(nome + ' se livrou do golpe.'); return; }
    var c = APP.c(aid);
    /* devolve só o que o golpe tirou de fato (se já estava em 0, não cura nada) */
    var dp = lv.dp !== undefined ? n(lv.dp) : n(lv.v);
    if (dp > 0 && !c.semPV) o['d.dano.pv'] = Math.max(0, n(f.d.dano && f.d.dano.pv) - dp);
    if (lv.pm) o['d.cond.premorte'] = null;
    if (n(lv.pe) > 0) o['d.dano.pe'] = Math.max(0, n(f.d.dano && f.d.dano.pe) - n(lv.pe));
    if (lv.c) { o['d.cond.' + lv.c] = null; o['d.condT.' + lv.c] = null; semLigados(f.d, lv.c, o); }
    if (lv.cc && lv.cx) o['d.condT.' + lv.cc] = lv.cx;
    /* o Punho Divergente bloqueado com o corpo ainda chega na vez seguinte */
    var fica = bloq && lv.e && ((f.d.efeitos || {})[lv.e] || {}).inev;
    if (lv.e && !fica) o['d.efeitos.' + lv.e] = null;
    gravar(aid, o);
    if (lv.vf && n(lv.vq) > 0 && escreve(lv.vf)) curarPV(lv.vf, -n(lv.vq));
    var pc = lv.px !== undefined && APP.pecaDe && APP.pecaDe(aid);
    if (pc) { pc.t.x = n(lv.px); pc.t.y = n(lv.py); APP.banco.token(pc.tk, { x: n(lv.px), y: n(lv.py) }).catch(function () { }); }
    APP.toast(nome + ' se livrou: o golpe foi desfeito.' + (fica ? ' O impacto do Punho Divergente ainda vem.' : ''));
    APP.render();
  }

  /* marca levou: guarda só as 12 últimas */
  function podar(f, o) {
    var v = Object.keys(f.levou || {}).sort(function (a, b) { return n(f.levou[a] && f.levou[a].em) - n(f.levou[b] && f.levou[b].em); });
    v.slice(0, Math.max(0, v.length - 11)).forEach(function (x) { o['levou.' + x] = null; });
  }
  /* ---------- Vampirismo ----------
     Enquanto o alvo tem a condição que veio de técnica com vamp (d.condT.X.fid e .vamp), quem usou recupera essa parte de todo PV
     que o alvo perder: golpe de qualquer um, dano por turno ou PV tirado na mão. O que não fecha 1 PV fica guardado (vr).
     Quem pode gravar na ficha de quem usou cura na hora (rolagem com ap); senão, o dono dela cura ao receber (mestre de reserva). */
  function fonteVamp(d) {
    var s = null;
    Object.keys(d.condT || {}).forEach(function (k) {
      var x = d.condT[k]; if (!s && x && n(x.vamp) > 0 && x.fid && d.cond && d.cond[k]) s = { k: k, fid: x.fid, vamp: n(x.vamp), de: x.de, vr: n(x.vr) };
    });
    return s;
  }
  function vampiro(aid, perda, o, src) {
    var f = APP.ficha(aid); if (!f || !(perda > 0)) return null;
    src = src || fonteVamp(f.d); if (!src || src.fid === aid) return null;
    var tot = perda * src.vamp / 100 + n(src.vr), q = Math.floor(tot + 1e-9);
    if (src.k && o && o['d.condT.' + src.k] !== null) o['d.condT.' + src.k + '.vr'] = Math.round((tot - q) * 100) / 100;
    if (q <= 0) return null;
    var g = APP.ficha(src.fid), ja = !!g && escreve(src.fid), nome = (g ? APP.nome(g, src.fid) : src.de) || 'Quem prendeu';
    if (ja) curarPV(src.fid, q);
    APP.rolagem(src.fid, 'Vampirismo', { total: q, texto: (src.vamp === 50 ? 'metade' : src.vamp + '%') + ' de ' + perda + ' PV que ' + nomeF(aid) + ' perdeu' },
      { acao: 'vamp', quieto: true, semPalco: true, de: null, fx: 'sangue', ap: ja, dano: q, danoTxt: String(perda), quem: src.de, alvo: { id: aid, nome: pub(aid) } });
    return { fid: src.fid, nome: nome, q: q };
  }
  APP.vampiro = vampiro;
  /* q > 0 cura; q < 0 tira de novo (golpe desfeito) */
  function curarPV(fid, q, k, em) {
    var g = APP.ficha(fid), c = APP.c(fid); if (!g || !c || c.semPV) return;
    var m = R.mudar(g.d, c, 'pv', q, false), o = { 'd.dano.pv': m.dano };
    if (q > 0 && m.atual > 0 && g.d.cond && g.d.cond.premorte) o['d.cond.premorte'] = null;
    if (k) { o['levou.' + k] = { em: n(em), v: 0, cura: q }; podar(g, o); }
    gravar(fid, o);
  }
  /* Energia Reversa no outro (Liberação 5, ou Curandeiro avançado): 1d20 + Jujutsu pelo toque, o PEA sai de quem cura.
     Vai como a cura do Vampirismo: quem pode gravar no alvo cura na hora; senão, o dono dele ao receber */
  function curarToque(ator, aid, f, c) {
    var cu = R.curandeiro(f.d), g = aid && APP.ficha(aid);
    if (!c.ear || !(c.lib >= 5 || cu === '1d20')) { APP.toast('Curar outra pessoa precisa de Energia Reversa com Liberação 5 (ou Curandeiro avançado).'); return null; }
    if (!g) { APP.toast('Só dá pra curar quem tem ficha.'); return null; }
    var lg = APP.longe ? APP.longe(ator, aid, { tipo: 'cura' }) : '';
    if (lg) { APP.toast(nomeF(aid) + ' está ' + lg.replace(/^longe: /, 'a ') + ': a cura é pelo toque.'); return null; }
    var r = R.rolar('1d20+' + c.attr.jujutsu), bon = cu ? R.rolar(cu) : null, q = r.total + (bon ? bon.total : 0), sobra = c.atual.pea - r.total;
    if (sobra < (c.livreDoMinimo ? 0 : 1)) { APP.toast('PEA insuficiente pra essa cura (' + r.total + ').'); return null; }
    APP.mexer(ator, { 'd.dano.pea': c.pea - sobra });
    var ja = escreve(aid); if (ja) curarPV(aid, q);
    APP.toast(APP.nome(g, aid) + ' recupera ' + q + ' PV (Cura reversa de ' + APP.nome(f, ator) + ').');
    return APP.rolagem(aid, 'Cura reversa', { total: q, texto: 'De ' + APP.nome(f, ator) + ': ' + r.texto + (bon ? ' + Curandeiro ' + bon.texto : '') + ' · custou ' + r.total + ' PEA' },
      { acao: 'vamp', de: null, fx: 'cura', ap: ja, dano: q, danoTxt: String(q), quem: APP.nome(f, ator), alvo: { id: aid, nome: pub(aid) } });
  }
  /* ---------- romper barreira: Físico ou Jujutsu (o maior) contra a DT dela; a DT vem na peça de quem ergueu (bar = 'tipo|quadrados|DT') ---------- */
  APP.romper = function (ator, aid) {
    var f = APP.ficha(ator), c = APP.c(ator), pc = APP.pecaDe && APP.pecaDe(aid), b = pc && String(pc.t.bar || '').split('|');
    if (!f || !c || !b || !n(b[2])) return null;
    var at = c.attr.fisico >= c.attr.jujutsu ? 'fisico' : 'jujutsu', dt = n(b[2]), nm = (R.BARR[b[0]] || {}).nome || 'Barreira';
    var t = R.teste(c.attr[at], n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, at));
    var r = APP.rolagem(ator, 'Romper ' + nm, { total: t.total, texto: (at === 'fisico' ? 'Físico ' : 'Jujutsu ') + t.texto + ' contra DT ' + dt, critico: t.critico, falha: t.falha }, { acao: 'teste', fx: 'impacto', alvo: { id: aid, nome: pub(aid), dt: dt } });
    APP.toast(r.ok ? nm + ' de ' + nomeF(aid) + ' rompida.' : 'A ' + nm + ' aguentou (' + t.total + ' contra DT ' + dt + ').');
    if (r.ok && escreve(aid)) romperJa(aid);
    return r;
  };
  function romperJa(aid) { var f = APP.ficha(aid); if (f && f.d.combate && f.d.combate.barreira) gravar(aid, { 'd.combate.barreira': null }); }
  function romperDe(r) {
    var k = marca(r); if (feito[k] || Date.now() - n(r.em) > 120000) return; feito[k] = true;
    if (autoridade(r.alvoId) || ((APP.gm || APP.visaoJog) && escreve(r.alvoId))) romperJa(r.alvoId);
  }
  /* Barreira Pura: quem está no raio dela (pela peça de quem ergueu) */
  function puraSobre(fid) {
    var T = APP.estado.tokens || {};
    return Object.keys(T).some(function (k) {
      var t = T[k], b = String(t.bar || '').split('|'); if (b[0] !== 'pura' || !t.ficha) return false;
      var q = APP.distancia ? APP.distancia(t.ficha, fid) : null; return q !== null && q <= n(b[1]);
    });
  }
  /* rolagem 'vamp' de outro aparelho: quem manda na ficha de quem usou cura (o mestre, de reserva) */
  function curarDe(r) {
    var k = marca(r), g = r.ficha && APP.ficha(r.ficha); if (!g || feito[k] || !(n(r.dano) > 0)) return;
    feito[k] = true;
    var nome = APP.nome(g, r.ficha), msg = nome + ' recupera ' + n(r.dano) + ' PV (' + (r.titulo || 'Vampirismo') + ').';
    if (r.ap) { if (autoridade(r.ficha)) APP.toast(msg); return; }
    if (Date.now() - n(r.em) > 120000) return;
    var vai = function () { var x = APP.ficha(r.ficha); if (!x || (x.levou || {})[k]) return; curarPV(r.ficha, n(r.dano), k, r.em); APP.toast(msg); };
    if (autoridade(r.ficha)) vai();
    else if ((APP.gm || APP.visaoJog) && escreve(r.ficha)) setTimeout(vai, 8000 + (parseInt(String(eu()).replace(/\W/g, '').slice(-4), 36) || 0) % 4000);
  }

  /* ---------- Expansão de Domínio ----------
     Ficha: d.dominio = {nome, tipo, incompleto, raio, dado, cond, condT, todos, efeito, cor, padrao, img, ajuste}.
     Aberto: d.combate.dominio = {em, r, pot} e uma peça tipo 'dom' (fdom = ficha do dono) que todo mundo lê: o mapa troca pro tema
     e mostra o que ele faz. Fechar: recarga da inata (d.combate.domRec). Peça 'dom' fica fora de APP.estado.tokens (vai em dominios). */
  function domSimplesEm(aid) { var f = APP.ficha(aid); return !!(f && f.d.combate && f.d.combate.domSimples); }
  function domGarantido(fid) {
    var f = APP.ficha(fid), cb = f && f.d.combate; if (!cb || !cb.dominio) return false;
    return R.dominio(f.d.dominio, f.d).garantido;
  }
  APP.domGarantido = domGarantido;
  /* peça de domínio cuja ficha já fechou (ex.: voltou de um mapa guardado) não conta; quem manda na ficha apaga */
  APP.dominiosAtivos = function () {
    var M = APP.estado.dominios || {};
    return Object.keys(M).filter(function (k) {
      var f = APP.ficha(M[k].fdom); if (!f || (f.d.combate && f.d.combate.dominio)) return true;
      if (APP.pode(f) && !velhos[k]) { velhos[k] = 1; APP.banco.apagarToken(k).catch(function () { }); }
      return false;
    }).map(function (k) { return Object.assign({ tk: k }, M[k]); }).sort(function (a, b) { return n(a.em) - n(b.em); });
  };
  var velhos = {};
  /* dentro do domínio de outro, só o dono usa técnica inata: devolve o nome do domínio que trava (ou '') */
  APP.domBloqueia = function (fid) {
    var l = APP.dominiosAtivos().filter(function (x) { return x.fdom !== fid; });
    var f = APP.ficha(fid); if (f && f.d.combate && f.d.combate.dominio) return '';
    return l.length ? (l[l.length - 1].por || 'outro') : '';
  };
  function lado(aid) {
    var f = APP.ficha(aid); if (f) return f.tipo === 'pj' ? 'pj' : 'npc';
    var p = tokDe(aid); if (p && p.t.fsh) { var g2 = APP.ficha(p.t.fsh); return g2 && g2.tipo === 'pj' ? 'pj' : 'npc'; }
    return 'npc';
  }
  /* quem está dentro: todos no raio, menos o dono e os shikigamis dele; sem "pega todos", só o outro lado */
  function dentroDom(fid, info) {
    var meu = lado(fid);
    return (APP.naArea ? APP.naArea(fid, null, info.raio) : []).filter(function (x) {
      var p = tokDe(x.id); if (p && p.t.fsh === fid) return false;
      return info.todos || lado(x.id) !== meu;
    });
  }
  function domEfeitoTxt(f, fid, info, dm) {
    var nm = APP.nome(f, fid), l = [];
    if (info.garantido) l.push('todo ataque de ' + nm + ' acerta sem rolar e sem reação (Domínio Simples cancela)');
    else if (info.letal) l.push('o ataque do domínio rola a cada vez (incompleto)');
    l.push(nm + ' com 120% de potencial');
    if (info.pronto && (info.dado || info.cond)) l.push((info.tipo === 'imediato' ? 'ao abrir' : 'na vez de ' + nm) + ', em quem está dentro: ' + [info.dado, info.cond ? nomeCond(info.cond) + ' ' + info.condT + 't' : ''].filter(Boolean).join(' e '));
    l.push('só ' + nm + ' usa técnica inata aqui');
    return ((dm.efeito ? String(dm.efeito).trim() + ' · ' : '') + l.join(' · ')).slice(0, 300);
  }
  APP.domEfeitoTxt = function (fid) { var f = APP.ficha(fid); if (!f) return ''; return domEfeitoTxt(f, fid, R.dominio(f.d.dominio, f.d), f.d.dominio || {}); };
  function tirarPecasDom(fid) {
    var M = APP.estado.dominios || {};
    Object.keys(M).forEach(function (k) { if (M[k].fdom === fid) { delete M[k]; APP.banco.apagarToken(k).catch(function () { }); } });
  }
  function fimDom(fid, o) {
    var f = APP.ficha(fid), cb = f.d.combate || {}, info = R.dominio(f.d.dominio, f.d);
    o['d.combate.dominio'] = null; o['d.combate.domRec'] = info.rec;
    if (cb.dominio && cb.dominio.pot) o['d.combate.potencial'] = null;
    tirarPecasDom(fid);
  }
  APP.expandir = function (fid) {
    var f = APP.ficha(fid), c = APP.c(fid); if (!f || !APP.pode(f)) return null;
    var d = f.d, dm = d.dominio || {}, info = R.dominio(dm, d), cb = d.combate || {}, nm = APP.nome(f, fid), tv = R.travas(d);
    if (!dm.nome) { APP.toast('Dê um nome pro domínio na aba Técnicas.'); return null; }
    if (tv.agir) { APP.toast(nm + ' está ' + nomeCond(tv.por[0]) + ': não pode expandir agora.'); return null; }
    if (cb.domSimples) { APP.toast('Desligue o Domínio Simples antes de expandir.'); return null; }
    if (cb.dominio) { APP.toast('O domínio de ' + nm + ' já está aberto.'); return null; }
    if (n(cb.domRec) > 0) { APP.toast('A inata está em recarga: faltam ' + n(cb.domRec) + ' turnos pra expandir de novo.'); return null; }
    if (n(cb.revQueima) > 0) { APP.toast('Cérebro danificado pela Energia Reversa: faltam ' + n(cb.revQueima) + ' turnos pra expandir.'); return null; }
    if (!info.pode) { APP.toast('Essa expansão pede Barreiras ' + info.precisa + ' na Maestria (3 faz a incompleta, 4 a completa).'); return null; }
    var minimo = c.livreDoMinimo ? 0 : 1;
    if (c.atual.pea - info.pea < minimo || c.atual.pe < info.pe) { APP.toast('Expandir custa ' + info.pea + ' PEA e ' + info.pe + ' PE (sobrando 1 PEA).'); return null; }
    var res = R.teste(c.attr.jujutsu, n(cb.bonus) + R.penal(d, 'jujutsu')), titulo = 'Expansão de Domínio: ' + String(dm.nome).slice(0, 50);
    var abriu = !res.falha && (res.critico || res.total >= 18);
    if (!abriu) {
      APP.toast('Não abriu: ' + res.total + ' contra DT 18.');
      return APP.rolagem(fid, titulo, { total: res.total, texto: 'Execução (JUJ): ' + res.texto + ' contra DT 18. Não abriu (não gasta).', critico: res.critico, falha: res.falha }, { acao: 'teste', fx: 'energia' });
    }
    var o = {}, r = rodada();
    o['d.dano.pea'] = c.pea - (c.atual.pea - info.pea); o['d.dano.pe'] = c.pe - (c.atual.pe - info.pe);
    if (c.atual.pe - info.pe === 0) o['d.cond.desmaiado'] = true;
    o['d.combate.dominio'] = { em: Date.now(), r: r, pot: !cb.potencial };
    if (!cb.potencial) o['d.combate.potencial'] = true;
    APP.mexer(fid, o); APP.enviar(fid);
    var pc = APP.pecaDe(fid), m = APP.mapaAtual ? APP.mapaAtual() : { w: 20, h: 14 };
    var cor = /^#[0-9a-f]{6}$/i.test(dm.cor || '') ? dm.cor : '#7b3cff', img = /^data:image\//.test(dm.img || '') && dm.img.length < 115000 ? dm.img : '';
    var ef = domEfeitoTxt(f, fid, info, dm);
    var doc = { dono: f.tipo === 'pj' && f.dono ? f.dono : eu(), ficha: '', tipo: 'dom', fdom: fid, nome: String(dm.nome).slice(0, 40), por: String(nm).slice(0, 40), cor: cor,
      padrao: String(dm.padrao || 'abismo').slice(0, 12), foto: img, ajuste: dm.ajuste === 'repetir' ? 'repetir' : 'cobrir', ef: ef, garantido: info.garantido, letal: info.letal,
      tipoDom: info.tipo, inc: info.incompleto, x: pc ? n(pc.t.x) : Math.floor(n(m.w) / 2), y: pc ? n(pc.t.y) : Math.floor(n(m.h) / 2), raio: info.raio, tam: 1, oculto: false, em: Date.now() };
    if (!APP.gm) doc.dono = eu();
    tirarPecasDom(fid);
    APP.banco.criarToken(doc).catch(function (e) { APP.erroBanco && APP.erroBanco(e, 'abrir o domínio'); });
    var out = APP.rolagem(fid, titulo, { total: res.total, texto: 'Execução (JUJ): ' + res.texto + ' contra DT 18. Abriu! Gastou ' + info.pea + ' PEA e ' + info.pe + ' PE. ' + info.nomeTipo + '.', critico: res.critico },
      { acao: 'uso', efeito: ef, fx: 'energia' });
    if (info.tipo === 'imediato' && info.pronto && (info.dado || info.cond)) setTimeout(function () { atacarDom(fid); }, 700);
    APP.render();
    return out;
  };
  APP.domDesfazer = function (fid) {
    var f = APP.ficha(fid); if (!f || !APP.pode(f) || !(f.d.combate && f.d.combate.dominio)) { tirarPecasDom(fid); APP.render(); return; }
    var o = {}; fimDom(fid, o); APP.mexer(fid, o); APP.enviar(fid);
    var info = R.dominio(f.d.dominio, f.d);
    APP.rolagem(fid, 'Desfez a Expansão de Domínio', { total: 0, texto: (f.d.dominio && f.d.dominio.nome ? f.d.dominio.nome + ': ' : '') + 'o mapa volta. Inata em recarga por ' + info.rec + ' turnos.' }, { acao: 'uso', fx: 'energia', quieto: true });
    APP.render();
  };
  /* o efeito pronto em todos dentro (Efeito Imediato ao abrir; Terreno na vez do dono). Garantido: acerta sem rolar e sem reação */
  function atacarDom(fid) {
    var f = APP.ficha(fid), c = APP.c(fid); if (!f || !c) return;
    var dm = f.d.dominio || {}, info = R.dominio(dm, f.d), nm = String(dm.nome || 'Domínio').slice(0, 60);
    var alvos = dentroDom(fid, info); if (!alvos.length) { APP.toast(nm + ': ninguém dentro pra pegar.'); return; }
    /* Cesta de Vime Vazia: o ataque da expansão completa não pega quem está com ela */
    var cesta = function (x) { var g = APP.ficha(x.id); return !info.incompleto && !!(g && g.d.combate && g.d.combate.cesta); }, seg = alvos.filter(cesta).map(function (x) { return pub(x.id); });
    alvos = alvos.filter(function (x) { return !cesta(x); });
    if (!alvos.length) { APP.toast(nm + ': ' + seg.join(', ') + ' segura com a Cesta de Vime Vazia.'); return; }
    var res = R.teste(c.attr.jujutsu, n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, 'jujutsu')), dano = info.dado ? R.rolar(info.dado) : null, nomes = [];
    alvos.forEach(function (x, i) {
      var simples = domSimplesEm(x.id), gar = info.garantido && !simples, dt = gar ? 0 : n(APP.dtDe(x.id));
      var rx = gar ? { total: res.total, texto: 'acerto garantido', critico: false, falha: false } : res;
      var ok = gar || (!res.falha && (res.critico || res.total >= dt));
      var opt = { acao: 'ataque', alvo: { id: x.id, nome: pub(x.id), dt: dt }, fx: 'energia' };
      if (ok) {
        if (dano) { opt.dano = dano.total; opt.danoTxt = dano.texto; }
        if (info.cond) { opt.cond = info.cond; opt.condT = info.condT; }
        if (gar) opt.sr = true;
        if (escreve(x.id)) opt.ap = true;
      }
      nomes.push(pub(x.id) + (ok ? '' : ' (escapou)') + (simples ? ' (Domínio Simples)' : ''));
      if (i < alvos.length - 1) { opt.quieto = true; opt.semPalco = true; }
      else opt.extra = 'Dentro do domínio: ' + nomes.join(', ') + '.' + (seg.length ? ' Cesta de Vime Vazia: ' + seg.join(', ') + '.' : '');
      APP.rolagem(fid, nm, rx, opt);
    });
  }
  APP.atacarDom = atacarDom;
  /* na vez do dono: Efeito Imediato fecha; os outros pagam a manutenção (sem energia, fecha) e o Terreno ataca de novo */
  function domTique(id, f, c0, o, fim) {
    var d = f.d, cb = d.combate || {};
    if (cb.dominio && c0) {
      var info = R.dominio(d.dominio, d);
      if (info.tipo === 'imediato') { fimDom(id, o); fim.push('a Expansão de Domínio (efeito imediato)'); return; }
      var pea = c0.pea - (o['d.dano.pea'] !== undefined ? n(o['d.dano.pea']) : n(d.dano && d.dano.pea));
      var pe = c0.pe - (o['d.dano.pe'] !== undefined ? n(o['d.dano.pe']) : n(d.dano && d.dano.pe));
      if (pea - info.pea < (c0.livreDoMinimo ? 0 : 1) || pe - info.pe < 0) { fimDom(id, o); fim.push('a Expansão de Domínio (sem energia)'); return; }
      o['d.dano.pea'] = c0.pea - (pea - info.pea); o['d.dano.pe'] = c0.pe - (pe - info.pe);
      APP.toast(APP.nome(f, id) + ': Expansão de Domínio −' + info.pea + ' PEA, −' + info.pe + ' PE.');
      if (info.pronto && (info.dado || info.cond)) setTimeout(function () { atacarDom(id); }, 300);
    } else if (n(cb.domRec) > 0) o['d.combate.domRec'] = n(cb.domRec) <= 1 ? null : n(cb.domRec) - 1;
  }

  /* ---------- turnos: condições acabam e o dano por turno rola (o mestre, no Próximo turno) ---------- */
  function tiqueFicha(id, rod) {
    var f = APP.ficha(id); if (!f || !APP.pode(f)) return;
    var d = f.d, o = {}, fim = [], total = 0, textos = [], temas = [], sai = {};
    var c0 = APP.c(id);
    Object.keys(d.condT || {}).forEach(function (k) {
      var x = d.condT[k]; if (!x || !n(x.t) || !(d.cond && d.cond[k])) return;
      var t = n(x.t) - 1;
      if (t <= 0) {
        o['d.cond.' + k] = null; o['d.condT.' + k] = null; fim.push(nomeCond(k)); sai[k] = true;
        /* desmaiou com o PE zerado: acorda com metade do PE (livro) */
        if (k === 'desmaiado' && x.pe && c0) { o['d.dano.pe'] = Math.min(n(d.dano && d.dano.pe), c0.pe - Math.ceil(c0.pe / 2)); fim.push('acordou com ' + Math.ceil(c0.pe / 2) + ' PE'); }
      } else o['d.condT.' + k + '.t'] = t;
    });
    /* condição com teste no começo da vez (a partir da rodada depois de entrar): Confuso (Intelecto DT 14; falhou, o 1d6 diz o que faz),
       Alucinado (Intelecto DT 15), Sufocando (Físico DT 12, +2 a cada teste; 3 falhas, Inconsciente) */
    var inis = [];
    D.CONDICOES.forEach(function (cd) {
      var I = cd.inicio, x = (d.condT || {})[cd.id] || {};
      if (!I || !c0 || !(d.cond && d.cond[cd.id]) || sai[cd.id] || n(x.desde) >= rod) return;
      var k = n(x.k), dt = I.dt + n(I.sobe) * k, t = R.teste(c0.attr[I.at], R.penal(d, I.at)), ok = !t.falha && (t.critico || t.total >= dt), fl = n(x.f) + (ok ? 0 : 1);
      var txt = (I.at === 'fisico' ? 'Físico ' : 'Intelecto ') + t.texto + ' contra DT ' + dt + '. ';
      if (ok) txt += 'Passou: age normal nesta vez.';
      else if (I.d6) { var q = R.rolar('1d6').total; txt += 'Falhou, 1d6 = ' + q + ': ' + (q <= 2 ? 'ataca um aliado.' : q <= 4 ? 'não faz nada.' : 'ataca o inimigo mais perto.'); }
      else if (I.falhas) txt += 'Falhou (' + fl + ' de ' + I.falhas + ').' + (fl >= I.falhas ? ' Desmaia: Inconsciente.' : '');
      else txt += 'Falhou: age de forma errada nesta vez (o mestre decide).';
      if (I.sobe) o['d.condT.' + cd.id + '.k'] = k + 1;
      if (I.falhas && !ok) { o['d.condT.' + cd.id + '.f'] = fl; if (fl >= I.falhas) o['d.cond.inconsciente'] = true; }
      inis.push({ t: cd.nome, r: { total: t.total, texto: txt, critico: t.critico, falha: t.falha } });
    });
    /* PE zerado: Desmaiado por 2 rodadas (conta daqui) */
    if (d.cond && d.cond.desmaiado && !(d.condT && d.condT.desmaiado) && c0 && c0.atual.pe <= 0) o['d.condT.desmaiado'] = { t: 2, de: 'PE zerado', pe: true, desde: rod };
    var dren = 0, drenTxt = [];
    Object.keys(d.protecao || {}).forEach(function (k) {
      var x = d.protecao[k]; if (!x) return;
      if (n(x.dren) > 0 && c0) {
        if (c0.atual.pea - dren < n(x.dren)) { o['d.protecao.' + k] = null; fim.push((x.nome || 'Proteção') + ' (acabou a energia)'); return; }
        dren += n(x.dren); drenTxt.push((x.nome || 'Proteção') + ' −' + n(x.dren) + ' PEA');
      }
      if (!n(x.t)) return;
      if (n(x.t) <= 1) { o['d.protecao.' + k] = null; fim.push(x.nome || 'Proteção'); } else o['d.protecao.' + k + '.t'] = n(x.t) - 1;
    });
    if (dren) { o['d.dano.pea'] = R.mudar(d, c0, 'pea', -dren, true).dano; APP.toast(APP.nome(f, id) + ': ' + drenTxt.join(', ') + ' (drenagem).'); }
    /* Anti-Domínio ligado (Domínio Simples 8 PEA e 2 PE, Luar da Noite +2 PE, Amplificação, Cesta, Pétala): paga na vez do dono;
       sem energia, cai (o Domínio Simples entra na recarga de 2 turnos, 6 com o Luar) */
    var cb = d.combate || {};
    if (c0) {
      var peaJa = c0.atual.pea - dren, peJa = c0.atual.pe, pagos = [];
      Object.keys(R.ANTI).forEach(function (k) {
        if (!cb[k]) return;
        var M = R.ANTI[k], pe = M.pe + (k === 'domSimples' && cb.luar ? 2 : 0);
        if (peaJa - M.pea < (c0.livreDoMinimo ? 0 : 1) || peJa < pe) {
          o['d.combate.' + k] = null; fim.push(M.nome + ' (sem energia)');
          if (k === 'domSimples') { o['d.combate.domSimplesRec'] = cb.luar ? 6 : 2; o['d.combate.luar'] = null; }
          return;
        }
        peaJa -= M.pea; peJa -= pe; pagos.push(M.nome + ' −' + M.pea + ' PEA, −' + pe + ' PE');
      });
      /* barreira ligada (Simples, Cortina, Vazia, Pura): paga junto; sem energia, se desfaz */
      var bz = cb.barreira && R.barreira(d);
      if (bz && (peaJa - bz.pea < (c0.livreDoMinimo ? 0 : 1) || peJa < bz.pe)) { o['d.combate.barreira'] = null; fim.push(bz.nome + ' (sem energia)'); }
      else if (bz) { peaJa -= bz.pea; peJa -= bz.pe; pagos.push(bz.nome + ' −' + bz.pea + ' PEA' + (bz.pe ? ', −' + bz.pe + ' PE' : '')); }
      /* Hipervelocidade: 2 PE por turno; sem PE, cai e entra na recarga */
      if (cb.hiper) {
        if (peJa < 2) { o['d.combate.hiper'] = null; if (APP.recargaPor) o['d.recarga.xhiper'] = APP.recargaPor(R.MANOBRAS.hiper.rec); fim.push('Hipervelocidade (sem PE)'); }
        else { peJa -= 2; pagos.push('Hipervelocidade −2 PE'); }
      }
      if (pagos.length) { o['d.dano.pea'] = c0.pea - peaJa; o['d.dano.pe'] = c0.pe - peJa; APP.toast(APP.nome(f, id) + ': ' + pagos.join(' · ') + '.'); }
    }
    if (!cb.domSimples && n(cb.domSimplesRec) > 0) o['d.combate.domSimplesRec'] = n(cb.domSimplesRec) <= 1 ? null : n(cb.domSimplesRec) - 1;
    domTique(id, f, c0, o, fim);
    if (n(cb.revQueima) > 0) { o['d.combate.revQueima'] = n(cb.revQueima) <= 1 ? null : n(cb.revQueima) - 1; if (n(cb.revQueima) === 7) fim.push('o dano da Energia Reversa nas técnicas'); }
    /* Instinto Automático: dura até a vez seguinte de quem usou; depois, recarga */
    if (cb.instinto && n(cb.instinto) < rod) { o['d.combate.instinto'] = null; if (APP.recargaPor) o['d.recarga.xinstinto'] = APP.recargaPor(R.MANOBRAS.instinto.rec); fim.push('Instinto Automático'); }
    /* Reflexão Pré-Morte (Humano e Shimuriano, uma vez na vida): no começo de cada vez caído, até 3 vezes, Intelecto DT 18 pra voltar com o PV cheio */
    var pmR = null, pmOk = false;
    if (d.cond && d.cond.premorte && c0 && R.reflexao(d)) {
      var tp = R.teste(c0.attr.intelecto, R.penal(d, 'intelecto')), pmN = n(cb.pmT) + 1;
      pmOk = !tp.falha && (tp.critico || tp.total >= 18);
      if (pmOk || pmN >= 3) { o['d.reflexao'] = true; o['d.combate.pmT'] = null; } else o['d.combate.pmT'] = pmN;
      pmR = { total: tp.total, critico: tp.critico, falha: tp.falha, texto: 'Intelecto ' + tp.texto + ' contra DT 18 (' + pmN + 'ª de 3). ' +
        (pmOk ? 'Fabricou energia positiva: volta com o PV cheio.' : pmN >= 3 ? 'Não voltou. Agora é com o mestre.' : 'Ainda não.') };
    }
    var rg = c0 ? R.restRegen(d, c0) : 0;
    /* condição que dá dano sozinha (Queimando 2d6, Envenenado 2d6, Sangrando 2d6, Eletrificado 2d8): no começo da vez, a partir da rodada depois do golpe */
    D.CONDICOES.forEach(function (cd) {
      if (!cd.dano || !(d.cond && d.cond[cd.id])) return;
      var x = (d.condT || {})[cd.id] || {};
      if (n(x.desde) >= rod) return;
      var rr = R.rolar(x.dado || cd.dano); if (!rr) return;
      var mo = R.molhado(d, cd.id === 'queimando' ? 'fogo' : cd.id === 'eletrificado' ? 'raio' : '', rr.total);
      total += mo.v; textos.push(cd.nome + ': ' + rr.texto + (mo.txt ? ' (' + mo.txt + ': ' + mo.v + ')' : '')); temas.push(cd.nome);
    });
    Object.keys(d.efeitos || {}).forEach(function (k) {
      var e = d.efeitos[k]; if (!e) return;
      /* o que dura enquanto o alvo está preso (Espinhos nas correntes) acaba junto com a condição */
      if (e.ate && (!(d.cond && d.cond[e.ate]) || sai[e.ate])) { o['d.efeitos.' + k] = null; fim.push(e.nome); return; }
      if (n(e.desde) >= rod) return;
      var rr = R.rolar(e.dado); if (!rr) return;
      total += rr.total; textos.push(e.nome + ': ' + rr.texto); temas.push(e.nome);
      if (e.ate) return;
      var t = n(e.t) - 1;
      if (t <= 0) { o['d.efeitos.' + k] = null; fim.push(e.nome); } else o['d.efeitos.' + k + '.t'] = t;
    });
    /* shikigami destruído: recarga de 6 turnos, um a cada vez do dono */
    R.lista(d.shikigamis).forEach(function (sh) {
      if (!sh.destruido || !n(sh.recarga)) return;
      var q = 'd.shikigamis.' + sh.id + '.';
      if (n(sh.recarga) <= 1) { o[q + 'recarga'] = null; o[q + 'destruido'] = false; fim.push('a recarga de ' + (sh.nome || 'Shikigami')); }
      else o[q + 'recarga'] = n(sh.recarga) - 1;
    });
    if (!Object.keys(o).length && !total && !rg && !inis.length) return;
    var c = APP.c(id);
    var vp = null;
    if (total > 0 && !c.semPV) {
      var m = R.mudar(d, c, 'pv', -total, false);
      o['d.dano.pv'] = m.dano;
      if (m.eventos.indexOf('premorte') >= 0) o['d.cond.premorte'] = true;
      vp = vampiro(id, m.dano - n(d.dano && d.dano.pv), o);
      if (vp) textos.push(vp.nome + ' recupera ' + vp.q + ' PV (Vampirismo)');
    }
    /* Restrição Amaldiçoada: regenera no começo da vez, se ainda estiver de pé */
    var pvJ = o['d.dano.pv'] !== undefined ? o['d.dano.pv'] : n(d.dano && d.dano.pv);
    var rgT = rg && c.pv - pvJ > 0 ? 'regenerou ' + rg + ' PV (Restrição)' : '';
    if (rgT) { o['d.dano.pv'] = Math.max(0, pvJ - rg); textos.push(rgT); }
    if (pmOk) { o['d.dano.pv'] = 0; o['d.cond.premorte'] = null; }
    gravar(id, o);
    if (pmR) APP.rolagem(id, 'Reflexão Pré-Morte', pmR, { acao: 'teste', fx: 'cura' });
    inis.forEach(function (x) { APP.rolagem(id, x.t + ': começo da vez', x.r, { acao: 'teste' }); });
    if (total > 0) {
      var tema = /venen/i.test(temas[0]) ? 'veneno' : /sangr/i.test(temas[0]) ? 'sangue' : /fogo|queim/i.test(temas[0]) ? 'fogo' : /espinh/i.test(temas[0]) ? 'espinho' : /eletr/i.test(temas[0]) ? 'raio' : '';
      APP.rolagem(id, 'Sofreu ' + temas.join(' e '), { total: total, texto: (textos.join(' · ') + (fim.length ? ' · acabou: ' + fim.join(', ') : '')).slice(0, 300) }, { acao: 'dano', fx: tema, quieto: true });
    } else if (fim.length || rgT) APP.toast(APP.nome(f, id) + ': ' + [fim.length ? 'acabou ' + fim.join(', ') : '', rgT].filter(Boolean).join(' · ') + '.');
  }
  APP.tique = function (p, antes) {
    if (!p || !p.ordem || !p.ordem.length) return;
    var ids = [], o = p.ordem[n(p.turno)], nova = !antes || n(antes.rodada, 1) !== n(p.rodada, 1);
    if (o) ids.push(o.id);
    if (nova) Object.keys(APP.estado.fichas).forEach(function (id) { if (!p.ordem.some(function (x) { return x.id === id; })) ids.push(id); });
    ids.forEach(function (id) { tiqueFicha(id, n(p.rodada, 1)); });
    if (nova) tiquePecas();
  };

  /* ---------- na ficha: o que está travado e por quê, dano por turno, se soltar ---------- */
  APP.condHtml = function (id) {
    var f = APP.ficha(id), d = f.d, l = [];
    D.CONDICOES.forEach(function (cd) {
      if (!(d.cond && d.cond[cd.id])) return;
      var x = (d.condT || {})[cd.id] || {}, tv = cd.trava || {};
      var trava = [tv.mover ? 'não se move' : '', tv.agir ? 'não ataca nem usa técnica' : tv.tec ? 'não usa técnica nem Jujutsu' : '', tv.reagir ? 'não reage' : '', cd.dt0 ? 'Velocidade 0, acerto nele é automático' : '',
        cd.maisDado ? 'dano nele +1 dado' : '', cd.maisDano ? 'quem acerta põe +' + cd.maisDano : '', n(cd.vel) < 0 ? 'Velocidade ' + cd.vel : n(cd.vel) > 0 ? '+' + cd.vel + ' na DT pra acertar' : '',
        cd.dano ? (x.dado || cd.dano) + ' de dano no começo da vez' : '', testeTxt(cd), cd.agi20 ? 'Desviar contra DT 20' : ''].filter(Boolean);
      l.push('<li class="cd-i" data-key="cd' + cd.id + '"><div><b>' + h(cd.nome) + '</b>' + (n(x.n) > 1 ? ' <span class="tag cam">' + n(x.n) + ' vezes</span>' : '') + (n(x.t) ? ' <span class="tag">' + n(x.t) + ' turno' + (n(x.t) > 1 ? 's' : '') + '</span>' : '') +
        (x.por ? '<small>por ' + h(x.por) + (x.de ? ', de ' + h(x.de) : '') + '</small>' : '') +
        (n(x.n) > 1 ? '<small>Preso ' + n(x.n) + ' vezes: precisa se soltar ' + n(x.n) + ' vezes.</small>' : '') +
        (trava.length ? '<small class="cd-trava">' + h(trava.join(' · ')) + '</small>' : '') + '</div>' +
        (cd.dano ? '<button class="bt mini" data-a="cond-rolar" data-v="' + cd.id + '">Rolar</button>' : '') +
        (cd.soltar ? botaoSoltar(cd.id, x) : '') + (cd.levantar ? '<button class="bt mini" data-a="levantar" data-v="' + cd.id + '">Levantar <small>gasta a ação complementar</small></button>' : '') + '</li>');
    });
    var c = APP.c(id), va = R.velAtual(d, c.vel);
    if (va !== c.vel) l.push('<li class="cd-i vel" data-key="cdvel"><div><b>Velocidade agora: ' + va + '</b><small>Era ' + c.vel + '. É a DT pra te acertar.</small></div></li>');
    R.lista(d.efeitos).forEach(function (e) {
      l.push('<li class="cd-i ef" data-key="ef' + h(e.id) + '"><div><b>' + h(e.nome) + '</b> <span class="tag">' + h(e.dado) + ' por turno' + (e.ate ? '' : ' · ' + n(e.t) + ' turno' + (n(e.t) > 1 ? 's' : '')) + '</span>' +
        (e.ate ? '<small>Enquanto estiver ' + h(nomeCond(e.ate)) + '. Sai junto quando soltar.</small>' : '') +
        (e.de ? '<small>de ' + h(e.de) + (n(e.desde) ? ', começa na rodada ' + (n(e.desde) + 1) : '') + '</small>' : '') + '</div>' +
        '<button class="bt mini" data-a="efeito-rolar" data-v="' + h(e.id) + '">Rolar</button><button class="bt mini menos" data-a="efeito-tirar" data-v="' + h(e.id) + '" aria-label="Tirar">×</button></li>');
    });
    R.lista(d.protecao).forEach(function (p) {
      l.push('<li class="cd-i pr" data-key="pr' + h(p.id) + '"><div><b>' + h(p.nome) + '</b> <span class="tag">' + (n(p.t) ? n(p.t) + ' turno' + (n(p.t) > 1 ? 's' : '') : 'até desligar') + '</span>' +
        '<small>Anula ' + (p.tudo ? 'qualquer golpe' : 'técnica de Jujutsu') + ' que acertar' + (n(p.usos) ? ' (' + (n(p.usos) === 1 ? 'uma vez' : n(p.usos) + ' vezes') + ')' : '') +
        (p.contra ? '; quem atacou leva ' + h(p.contra.dado || 'o golpe') + ' de volta' + (p.contra.c !== 'dano' ? ' e fica ' + h(nomeCond(p.contra.c)) : '') : '') + '.' +
        (n(p.dren) ? ' Gasta ' + n(p.dren) + ' PEA por turno; sem PEA, desliga.' : '') + '</small></div>' +
        '<button class="bt mini" data-a="protecao-tirar" data-v="' + h(p.id) + '">Desligar</button></li>');
    });
    /* técnica carregando (forma que carrega): solta na rodada seguinte */
    Object.keys(d.carga || {}).forEach(function (tid) {
      var cg = d.carga[tid], t = d.tecnicas && d.tecnicas[tid]; if (!cg || !t) return;
      var fm = t.formas && t.formas[cg.f], mc = modoCarga(t, cg.f, d) || { n: 1, tipo: 'forma' }, pr = cargaDe(id, tid, cg.f, mc.n) === 'pronta';
      var tg = mc.tipo === 'conc' ? (pr ? 'concentrada' : 'concentrando') : pr ? 'carregada' : 'carregando';
      l.push('<li class="cd-i cg" data-key="cg' + h(tid) + '"><div><b>' + h(nomeForma(t, fm)) + '</b> <span class="tag">' + tg + '</span>' +
        '<small>' + (pr ? 'Pronta com ' + n(cg.tot) + ' na execução: solte pelo botão da técnica (já está paga, soltar é ação livre).' +
          (mc.tipo === 'carga' ? ' Esperar mais uma rodada sobe o dano (até ' + mc.max + ').' : '') :
          'Execução ' + n(cg.tot) + '. Solta ' + (mc.n > 1 ? 'depois de ' + mc.n + ' vezes suas' : 'na sua próxima vez') + '.') + '</small></div>' +
        '<button class="bt mini menos" data-a="carga-x" data-v="' + h(tid) + '" aria-label="Desistir da carga">×</button></li>');
    });
    return l.length ? '<ul class="cds">' + l.join('') + '</ul><p class="nota mini">No combate, o Próximo turno do mestre conta os turnos e rola o dano por turno sozinho.</p>' : '';
  };
  APP.travaHtml = function (id) {
    var f = APP.ficha(id), tv = R.travas(f.d); if (!tv.por.length) return '';
    var o = [tv.mover ? 'não se move' : '', tv.agir ? 'não ataca nem usa técnica' : tv.tec ? 'não usa técnica' : '', tv.reagir ? 'não reage' : ''].filter(Boolean).join(', ');
    var sol = tv.por.filter(function (k) { var cd = condDe(k); return cd && cd.soltar; })[0], ct = sol && (f.d.condT || {})[sol] || {};
    return '<p class="trava" data-key="trava"><b>' + h(tv.por.map(nomeCond).join(' e ')) + '</b>' + (n(ct.n) > 1 ? ' (' + n(ct.n) + ' vezes)' : '') + ': ' + h(o) + '.' +
      (sol ? ' ' + botaoSoltar(sol, ct) : '') + '</p>';
  };
  function testeTxt(cd) {
    if (!cd.teste) return '';
    return Object.keys(cd.teste).map(function (k) {
      var v = cd.teste[k], at = D.ATRIBUTOS.filter(function (a) { return a.id === k; })[0];
      return (v > 0 ? '+' : '−') + Math.abs(v) + ' em ' + (k === 'todos' ? 'todos os testes' : 'teste de ' + (at ? at.nome : k));
    }).join(', ');
  }
  function dtSair(cd, x) { return n(cd.dtSoltar) || n(x.dt) || DT_SOLTAR; }
  function botaoSoltar(k, x) {
    var cd = condDe(k), at = D.ATRIBUTOS.filter(function (a) { return a.id === cd.soltar; })[0];
    return '<button class="bt mini" data-a="soltar" data-v="' + k + '">' + (cd.sair || 'Se soltar') + (n(x.n) > 1 ? ' (falta ' + n(x.n) + ')' : '') + ' <small>' + (at ? at.nome : 'Físico') + ' contra ' + dtSair(cd, x) + '</small></button>';
  }
  /* o que só dura enquanto o alvo tem a condição (Espinhos nas correntes) sai junto com ela */
  function semLigados(d, k, o) {
    Object.keys(d.efeitos || {}).forEach(function (e) { if (d.efeitos[e] && d.efeitos[e].ate === k) o['d.efeitos.' + e] = null; });
  }
  APP.semLigados = semLigados;
  /* Se soltar: teste contra a DT de quem prendeu (12 se não ficou anotada). Todo mundo vê "se soltou" ou "continua preso" */
  var DT_SOLTAR = 12;
  A.soltar = function (k, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), c = APP.c(id), cd = condDe(k); if (!f || !APP.pode(f) || !cd || !cd.soltar) return;
    var ct = (f.d.condT || {})[k] || {}, dt = dtSair(cd, ct), nome = APP.nome(f, id), cam = n(ct.n) || 1;
    if (cd.sair) return estabilizar(id, f, c, cd, dt);
    /* preso mais de uma vez: cada acerto tira uma (a rolagem leva quantas faltam em cond/condT) */
    var opt = { acao: 'soltar', fx: 'corrente', de: null, alvo: { id: '', nome: String(ct.de || ct.por || cd.nome).slice(0, 40), dt: dt } };
    if (cam > 1) { opt.cond = k; opt.condT = cam - 1; }
    var r = APP.rolarTeste(id, 'Se soltar (' + cd.nome + (cam > 1 ? ', ' + cam + ' vezes' : '') + ')', c.attr[cd.soltar], n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, cd.soltar), opt);
    if (!r) return;
    var o = {};
    if (r.ok && cam > 1) {
      o['d.condT.' + k + '.n'] = cam - 1; gravar(id, o);
      APP.toast(nome + ' se soltou de uma: ainda está ' + cd.nome + ', falta ' + (cam - 1) + '.');
    } else if (r.ok) {
      o['d.cond.' + k] = null; o['d.condT.' + k] = null; semLigados(f.d, k, o); gravar(id, o);
      APP.toast(nome + ' conseguiu se soltar: não está mais ' + cd.nome + '.');
    } else APP.toast('Não deu: ' + nome + ' continua ' + cd.nome + ' (precisava de ' + dt + ').');
    APP.render();
  };
  /* Sangrando: Estabilizar com Intelecto DT 16 (ação complementar) */
  function estabilizar(id, f, c, cd, dt) {
    var r = APP.rolarTeste(id, cd.sair + ' (' + cd.nome + ')', c.attr[cd.soltar], n(f.d.combate && f.d.combate.bonus) + R.penal(f.d, cd.soltar),
      { acao: 'teste', de: null, alvo: { id: '', nome: cd.nome, dt: dt } });
    if (!r) return;
    var nome = APP.nome(f, id);
    if (r.ok) { var o = {}; o['d.cond.' + cd.id] = null; o['d.condT.' + cd.id] = null; semLigados(f.d, cd.id, o); gravar(id, o); APP.toast(nome + ': ' + cd.sair.toLowerCase() + ' deu certo, não está mais ' + cd.nome + '.'); }
    else APP.toast('Não deu: ' + nome + ' continua ' + cd.nome + ' (precisava de ' + dt + ').');
    APP.render();
  }
  /* Derrubado: levantar gasta a ação complementar, sem teste */
  A.levantar = function (k, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), cd = condDe(k); if (!f || !APP.pode(f) || !cd || !(f.d.cond && f.d.cond[k])) return;
    var o = {}; o['d.cond.' + k] = null; o['d.condT.' + k] = null; gravar(id, o);
    APP.toast(APP.nome(f, id) + ' se levantou (gastou a ação complementar).');
    APP.render();
  };
  /* dano da condição rolado na mão (fora da iniciativa) */
  A['cond-rolar'] = function (k, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), cd = condDe(k); if (!f || !APP.pode(f) || !cd || !cd.dano || !(f.d.cond && f.d.cond[k])) return;
    var ct = (f.d.condT || {})[k] || {}, c = APP.c(id), rr = R.rolar(ct.dado || cd.dano); if (!rr) return;
    var o = {}, vp = null;
    if (!c.semPV) {
      var m = R.mudar(f.d, c, 'pv', -rr.total, false); o['d.dano.pv'] = m.dano; if (m.eventos.indexOf('premorte') >= 0) o['d.cond.premorte'] = true;
      vp = vampiro(id, m.dano - n(f.d.dano && f.d.dano.pv), o);
    }
    gravar(id, o);
    APP.rolagem(id, 'Sofreu ' + cd.nome, { total: rr.total, texto: rr.texto + (vp ? ' · ' + vp.nome + ' recupera ' + vp.q + ' PV (Vampirismo)' : '') }, { acao: 'dano', fx: /venen/.test(k) ? 'veneno' : /sangr/.test(k) ? 'sangue' : /queim/.test(k) ? 'fogo' : /eletr/.test(k) ? 'raio' : '' });
  };
  A['efeito-rolar'] = function (eid, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), e = f && (f.d.efeitos || {})[eid]; if (!e) return;
    var c = APP.c(id), rr = R.rolar(e.dado); if (!rr) return;
    var o = {}, t = n(e.t) - 1;
    if (!e.ate) { if (t <= 0) o['d.efeitos.' + eid] = null; else o['d.efeitos.' + eid + '.t'] = t; }
    var vp = null;
    if (!c.semPV) {
      var m = R.mudar(f.d, c, 'pv', -rr.total, false); o['d.dano.pv'] = m.dano; if (m.eventos.indexOf('premorte') >= 0) o['d.cond.premorte'] = true;
      vp = vampiro(id, m.dano - n(f.d.dano && f.d.dano.pv), o);
    }
    gravar(id, o);
    APP.rolagem(id, 'Sofreu ' + e.nome, { total: rr.total, texto: rr.texto + (vp ? ' · ' + vp.nome + ' recupera ' + vp.q + ' PV (Vampirismo)' : '') }, { acao: 'dano', fx: /venen/i.test(e.nome) ? 'veneno' : '' });
  };
  A['efeito-tirar'] = function (eid, x, el) { APP.set(APP.fichaDe(el), 'efeitos.' + eid, null); };
  A['protecao-tirar'] = function (k, x, el) { APP.set(APP.fichaDe(el), 'protecao.' + k, null); };

  /* ---------- ficha pra atualizar: o que o texto das técnicas diz e ainda não está nos campos ---------- */
  function pendencias(id) { var f = APP.ficha(id); return f ? R.conferir(f.d) : { auto: [], avisos: [] }; }
  APP.pendencias = pendencias;
  function atualizar(id) {
    var f = APP.ficha(id); if (!f || !APP.pode(f)) return 0;
    var o = {}; pendencias(id).auto.forEach(function (x) { o['d.' + x.k] = x.v; });
    var q = Object.keys(o).length; if (q) APP.mexer(id, o);
    return q;
  }
  APP.atualizarHtml = function (id) {
    var f = APP.ficha(id); if (!f || !APP.pode(f)) return '';
    var p = pendencias(id), itens = p.auto.filter(function (x) { return x.txt; });
    if (!itens.length) return '';
    return U.cartao('新', 'Ficha pra atualizar', '<p class="nota">Agora o ataque aplica sozinho o que a técnica faz no alvo. Achei isto na descrição das técnicas:</p>' +
      '<ul class="at-l">' + itens.map(function (x) { return '<li>' + h(x.txt) + '</li>'; }).join('') + '</ul>' +
      '<button class="bt pri" data-a="ficha-atualizar">Atualizar ficha</button><p class="nota mini">Dá pra mudar depois em Técnicas, no bloco "No alvo, quando acerta".</p>', 'atualizar');
  };
  A['ficha-atualizar'] = function (x, y, el) { if (atualizar(APP.fichaDe(el))) APP.toast('Ficha atualizada.'); };
  /* mestre: todas as fichas de uma vez */
  APP.conferirHtml = function () {
    var E = APP.estado, ids = Object.keys(E.fichas).filter(function (id) { return APP.pode(E.fichas[id]); });
    var linhas = [], total = 0;
    ids.forEach(function (id) {
      var p = pendencias(id), itens = p.auto.filter(function (x) { return x.txt; });
      total += itens.length;
      if (!itens.length && !p.avisos.length) return;
      linhas.push('<li data-key="cf' + h(id) + '"><b>' + h(APP.nome(E.fichas[id], id)) + '</b>' +
        itens.map(function (x) { return '<small class="cf-auto">' + h(x.txt) + '</small>'; }).join('') +
        p.avisos.map(function (a) { return '<small class="cf-av">' + h(a) + '</small>'; }).join('') + '</li>');
    });
    if (!linhas.length) return U.cartao('新', 'Conferir fichas', '<p class="nota">Todas as fichas estão em dia com o ataque automático.</p>', 'conferir');
    return U.cartao('新', 'Conferir fichas', '<ul class="cf">' + linhas.join('') + '</ul>' +
      (total ? '<button class="bt pri" data-a="fichas-atualizar">Atualizar ' + (total === 1 ? '1 coisa' : total + ' coisas') + '</button>' : '') +
      '<p class="nota mini">O que está em cinza dá pra atualizar sozinho (lido da descrição). Em amarelo é pra conferir na mão.</p>', 'conferir');
  };
  A['fichas-atualizar'] = function () {
    var q = 0; Object.keys(APP.estado.fichas).forEach(function (id) { if (atualizar(id)) q++; });
    APP.toast(q ? (q === 1 ? '1 ficha atualizada.' : q + ' fichas atualizadas.') : 'Nada pra atualizar.');
  };
})(window);
