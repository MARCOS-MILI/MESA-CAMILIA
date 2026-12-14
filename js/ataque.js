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
  function nomeCond(id) { var c = D.CONDICOES.filter(function (x) { return x.id === id; })[0]; return c ? c.nome : id; }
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
  function escreve(aid) { var f = APP.ficha(aid), p = !f && tokDe(aid); return f ? APP.pode(f) : !!p && (APP.gm || p.t.dono === eu()); }
  APP.temCond = temCond;

  /* quem aplica o golpe nesta ficha: o dono da ficha (jogador) ou, no NPC, o mestre que criou */
  function autoridade(aid) {
    var f = APP.ficha(aid), p = !f && tokDe(aid);
    if (p) return local() || p.t.dono === eu();
    if (!f || !APP.pode(f)) return false;
    return local() || f.dono === eu();
  }
  /* reagir conta como estava antes do golpe (o Imobilizado que ele mesmo pôs não impede a reação) */
  function podeReagir(aid, k) {
    var f = APP.ficha(aid); if (!f) return false;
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
  function contDe(s) {
    var p = String(s || '').split('|'); if (p.length < 3 || !R.rolar(p[1])) return null;
    return { nome: p[0] || 'Dano por turno', dado: p[1], t: Math.max(1, Math.min(20, n(p[2]))) };
  }
  function temEfeito(r) { return !!(r.danoTxt || r.cond || r.cont || n(r.emp)); }
  /* proteção ligada na ficha (Armadura, Orbe): {nome, t (turnos, 0 = até desligar), usos (0 = sem limite), o} */
  function protecao(aid) {
    var f = APP.ficha(aid); if (!f) return null;
    var l = R.lista(f.d.protecao); return l.length ? l[0] : null;
  }
  APP.protecao = protecao;
  APP.protecaoLigar = function (id, tid, o) {
    var f = APP.ficha(id), t = f && f.d.tecnicas && f.d.tecnicas[tid]; if (!t) return;
    var info = R.tecAlvo(t, f.d);
    o['d.protecao.' + tid] = { nome: String(t.nome || 'Proteção').slice(0, 40), t: info.protT, usos: info.protUsos, o: Date.now() };
    return info;
  };

  /* ---------- atacar ---------- */
  function dtPara(ator, aid) {
    var a = APP.alvoDe && APP.alvoDe(ator);
    if (a && a.id === aid) return a.dt;
    return APP.dtDe(aid);
  }
  function pub(aid) { var a = (APP.alvos(null) || []).filter(function (x) { return x.id === aid; })[0]; return a ? a.pub : nomeF(aid); }
  /* s: {tipo: 'golpe', qual, flash} | {tipo: 'tec', id} | {tipo: 'fisica', id} */
  APP.atacar = function (ator, aid, s) {
    var E = APP.estado, f = APP.ficha(ator), c = APP.c(ator); if (!f || !APP.pode(f) || !aid) return null;
    var tv = R.travas(f.d);
    if (tv.agir) { APP.toast(APP.nome(f, ator) + ' está ' + nomeCond(tv.por[0]) + ': não pode agir agora.'); return null; }
    var lm = !!(f.d.combate && f.d.combate.limax), preso = temCond(aid, 'imobilizado');
    var G = { titulo: 'Ataque', attr: 'fisico', expr: '', bonus: 0, dobrar: false, flash: false, extra: '', cond: '', condT: 0, cont: '', emp: 0, fx: '', efeito: '', fisica: '' };
    if (s.tipo === 'golpe') {
      var gp = APP.golpePrep(ator, s.qual, s.flash); if (!gp) return null;
      if (!APP.pagarFort(ator, c)) return null;
      G.titulo = gp.nome; G.expr = preso ? R.maisDados(gp.expr, 1) : gp.expr; G.bonus = gp.bonus; G.dobrar = lm; G.flash = !!s.flash;
      G.extra = gp.extra + (preso ? ' +1 dado: alvo Imobilizado.' : '');
      G.attr = (E.atkAttr || {})[ator] || 'fisico';
    } else if (s.tipo === 'tec') {
      var t = f.d.tecnicas && f.d.tecnicas[s.id]; if (!t) return null;
      if (tv.tec) { APP.toast(APP.nome(f, ator) + ' está ' + nomeCond(tv.por[0]) + ': não usa técnica agora.'); return null; }
      var info = R.tecAlvo(t, f.d); if (!info.ataque) return null;
      if (info.precisa && !temCond(aid, info.precisa)) { APP.toast((t.nome || 'Técnica') + ' só funciona em alvo ' + nomeCond(info.precisa) + '.'); return null; }
      var p = APP.pagarTec(ator, s.id); if (p.erro) { APP.toast(p.erro); return null; }
      APP.mexer(ator, p.o);
      G.titulo = t.nome || 'Técnica'; G.attr = info.atk; G.expr = info.dado; G.dobrar = lm; G.extra = p.extra;
      G.cond = info.cond; G.condT = info.condT; G.emp = info.empurra; G.fx = t.fx || ''; G.efeito = APP.efeitoTec(f, t); G.tec = true; G.vamp = info.vamp;
      if (info.cont) G.cont = [info.cont.nome, info.cont.dado, info.cont.t].join('|');
    } else if (s.tipo === 'fisica') {
      var a = D.FISICAS.filter(function (x) { return x.id === s.id; })[0]; if (!a) return null;
      G.titulo = a.nome; G.attr = 'fisico'; G.cond = a.cond || ''; G.condT = a.condT || 0; G.fx = 'impacto'; G.fisica = a.id;
    } else return null;
    var dt = dtPara(ator, aid), res = R.teste(c.attr[G.attr], n(f.d.combate && f.d.combate.bonus));
    var dtUsada = dt === null || dt === undefined ? 0 : dt;
    var ok = res.falha ? false : res.critico ? true : res.total >= dtUsada;
    var nomeAt = (D.ATRIBUTOS.filter(function (x) { return x.id === G.attr; })[0] || {}).curto || G.attr;
    res.texto = 'Acerto (' + nomeAt + '): ' + res.texto;
    var opt = { acao: 'ataque', alvo: { id: aid, nome: pub(aid), dt: dtUsada }, fx: G.fx, efeito: G.efeito, extra: G.extra, flash: G.flash };
    if (ok) {
      if (G.expr) {
        var rd = R.rolar(G.expr);
        if (rd) {
          var txt = rd.texto;
          if (G.bonus) { rd.total += G.bonus; txt = txt.replace(/ = -?\d+$/, '') + ' + ' + G.bonus + ' = ' + rd.total; }
          if (G.dobrar) { rd.total *= 2; txt += ' × 2 = ' + rd.total; }
          opt.dano = Math.max(0, rd.total); opt.danoTxt = txt;
        }
      }
      if (G.fisica === 'empurrar') G.emp = Math.max(1, Math.min(4, 1 + Math.floor((res.total - dtUsada) / 5)));
      if (G.cond) { opt.cond = G.cond; opt.condT = G.condT; }
      if (G.cont) opt.cont = G.cont;
      if (G.tec) opt.tec = true;
      if (G.vamp) opt.vamp = G.vamp;
      /* quem ataca e pode gravar no alvo (mestre, ou a ficha é dele) já aplica na hora; o aparelho do alvo só mostra a reação */
      if (escreve(aid)) opt.ap = true;
      if (G.emp) opt.emp = G.emp;
    }
    return APP.rolagem(ator, G.titulo, res, opt);
  };

  /* ---------- resolver: quem manda na ficha do alvo aplica na hora e ainda pode reagir (se der, desfaz) ---------- */
  var pend = {}, feito = {};
  function marca(r) { return APP.marca(r); }
  function levou(aid, k) {
    var f = APP.ficha(aid); if (f) return f.levou && f.levou[k];
    var p = tokDe(aid); return p && p.t.levou && p.t.levou[k];
  }
  APP.resolver = function (r, proprio) {
    if (r && r.acao === 'vamp') return curarDe(r);
    if (!r || r.acao !== 'ataque' || !r.ok || !r.alvoId) return;
    var k = marca(r), f = APP.ficha(r.alvoId);
    if (pend[k] || feito[k] || (!f && !tokDe(r.alvoId))) return;
    if (levou(r.alvoId, k)) { feito[k] = true; return; }
    if (Date.now() - n(r.em) > 120000) return;
    if (r.secreta) { if (escreve(r.alvoId)) aplicar(r, 'levou'); return; }
    var aut = autoridade(r.alvoId), aplica = proprio ? !!r.ap || aut : !r.ap && aut;
    if (!aplica && !aut) {
      /* reserva: o mestre aplica se ninguém aplicou (o dono pode estar sem o site aberto) */
      if (!r.ap && APP.gm && escreve(r.alvoId) && temEfeito(r)) {
        var atraso = 8000 + (parseInt(String(eu()).replace(/\W/g, '').slice(-4), 36) || 0) % 4000;
        setTimeout(function () { if (!levou(r.alvoId, k) && !feito[k] && !pend[k]) aplicar(r, 'levou'); }, atraso);
      }
      return;
    }
    var reage = aut && podeReagir(r.alvoId, k) && !(r.tec && protecao(r.alvoId));
    if (aplica) aplicar(r, 'levou');
    if (!reage) return;
    pend[k] = { r: r, t: setTimeout(function () { if (pend[k]) { delete pend[k]; APP.render(); } }, 25000) };
    if (proprio && APP.palcoFixar) APP.palcoFixar(k);
  };
  APP.pendente = function (r) { return !!(r && pend[marca(r)]); };
  function fim(k) { var p = pend[k]; if (p) { clearTimeout(p.t); delete pend[k]; } return p && p.r; }
  APP.reacaoHtml = function (r) {
    if (!r || r.acao !== 'ataque' || !r.ok || !r.alvoId) return '';
    var k = marca(r), f = APP.ficha(r.alvoId), p = !f && tokDe(r.alvoId), nome = f ? APP.nome(f, r.alvoId) : p ? p.t.nome || r.alvo : r.alvo, lv = levou(r.alvoId, k);
    var st = !lv ? '' : n(lv.v) === -2 ? h(lv.p || 'A proteção') + ' de ' + h(nome) + ' anulou a técnica.' :
      h(nome) + (n(lv.v) < 0 ? ' se livrou do golpe.' : ' levou o golpe' + (n(lv.v) > 0 ? ': −' + n(lv.v) + ' PV' : '') + (lv.c ? ', ' + h(nomeCond(lv.c)) : '') + '.');
    if (!pend[k] || !f) return st ? '<p class="nota reagiu">' + st + '</p>' : feito[k] ? '<p class="nota reagiu">' + h(nome) + ' já reagiu.</p>' : '';
    var c = APP.c(r.alvoId), res = APP.golpeResumo(r), ja = lv && n(lv.v) >= 0;
    return '<div class="reage">' + (st ? '<p class="reagiu">' + st + '</p>' : '') + '<p><b>' + h(nome) + '</b> ainda pode reagir. Precisa de ' + n(r.total) + ' ou mais.' +
      (res ? (ja ? ' Se der, desfaz: ' : ' Se não der: ') + '<b>' + h(res) + '</b>.' : '') + '</p><div class="linha">' +
      '<button class="bt" data-a="reagir" data-v="desviar" data-n="' + h(k) + '">Desviar <small>2d10+' + c.attr.agilidade + '</small></button>' +
      '<button class="bt" data-a="reagir" data-v="bloquear" data-n="' + h(k) + '">Bloquear <small>2d10+' + c.attr.fisico + '</small></button></div>' +
      '<button class="bt link" data-a="nao-reagir" data-n="' + h(k) + '">' + (ja ? 'Deixar assim' : 'Não reagir') + '</button>' +
      '<p class="nota mini">Dá pra reagir por 25 segundos.</p></div>';
  };
  A.reagir = function (qual, k) {
    var r = fim(k); if (!r) return;
    var f = APP.ficha(r.alvoId), c = APP.c(r.alvoId), at = qual === 'bloquear' ? 'fisico' : 'agilidade';
    APP.fecharPop && APP.fecharPop(k);
    var rr = APP.rolarTeste(r.alvoId, qual === 'bloquear' ? 'Bloquear' : 'Desviar', c.attr[at], n(f.d.combate && f.d.combate.bonus),
      { acao: 'reacao', alvo: { id: r.ficha, nome: r.quem, dt: n(r.total) } });
    if (rr && rr.ok) desfazer(r); else if (levou(r.alvoId, k)) APP.toast('Não deu: fica como está.');
    if (APP.estado.folha && APP.estado.folha.tipo === 'rolagem') APP.estado.folha.de = null;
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
    var pr = como !== 'desviou' && r.tec ? protecao(aid) : null;
    o['levou.' + k] = pr ? { em: n(r.em), v: -2, p: pr.nome } : { em: n(r.em), v: como === 'desviou' ? -1 : n(r.dano) };
    podar(f, o);
    if (pr) {
      if (n(pr.usos) === 1) o['d.protecao.' + pr.id] = null; else if (n(pr.usos) > 1) o['d.protecao.' + pr.id + '.usos'] = n(pr.usos) - 1;
      gravar(aid, o); APP.toast(nome + ': ' + pr.nome + ' anulou ' + (r.titulo || 'a técnica') + '.'); APP.efeito('gasto'); return;
    }
    if (como === 'desviou') {
      gravar(aid, o); APP.toast(nome + ' se livrou do golpe.'); return;
    }
    /* o que entrou fica anotado na marca, pra desfazer se a reação der */
    var lv = o['levou.' + k], d = f.d;
    if (r.danoTxt && n(r.dano) > 0 && !c.semPV) {
      var m = R.mudar(f.d, c, 'pv', -n(r.dano), false);
      o['d.dano.pv'] = m.dano; lv.dp = m.dano - n(d.dano && d.dano.pv); msg.push('−' + n(r.dano) + ' PV (' + m.atual + '/' + c.pv + ')');
      if (m.eventos.indexOf('premorte') >= 0 && !(d.cond && d.cond.premorte)) { o['d.cond.premorte'] = true; lv.pm = true; msg.push('Pré-Morte'); }
      if (m.eventos.indexOf('morte') >= 0) msg.push('golpe de 60 ou mais: morte');
      /* Vampirismo: o preso (de antes deste golpe) ou o próprio golpe que rouba vida sem condição */
      var vs = !r.cond && n(r.vamp) && r.ficha ? { fid: r.ficha, vamp: n(r.vamp), de: r.quem } : null;
      var vp = vampiro(aid, lv.dp, o, vs);
      if (vp) { lv.vf = vp.fid; lv.vq = vp.q; msg.push(vp.nome + ' recupera ' + vp.q + ' PV'); }
    } else lv.v = 0;
    if (r.cond && condDe(r.cond)) {
      if (!(d.cond && d.cond[r.cond])) lv.c = r.cond;
      o['d.cond.' + r.cond] = true;
      o['d.condT.' + r.cond] = { t: Math.max(0, Math.min(20, n(r.condT))), de: String(r.quem || '').slice(0, 40), por: String(r.titulo || '').slice(0, 60), dt: n(r.total) };
      if (n(r.vamp) && r.ficha) { o['d.condT.' + r.cond].fid = String(r.ficha).slice(0, 40); o['d.condT.' + r.cond].vamp = n(r.vamp); }
      msg.push(nomeCond(r.cond) + (n(r.condT) ? ' por ' + n(r.condT) + ' turnos' : ''));
    }
    var ct = contDe(r.cont);
    if (ct) {
      lv.e = R.novoId();
      o['d.efeitos.' + lv.e] = { nome: ct.nome, dado: ct.dado, t: ct.t, de: String(r.quem || '').slice(0, 40), desde: rodada(), o: Date.now() };
      msg.push(ct.nome + ' ' + ct.dado + ' por turno');
    }
    var pc = n(r.emp) && APP.empurrar && APP.pecaDe && APP.pecaDe(aid);
    if (pc) { lv.px = n(pc.t.x); lv.py = n(pc.t.y); }
    gravar(aid, o);
    if (pc) { var e = APP.empurrar(aid, r.ficha, n(r.emp)); if (e) msg.push('empurrado ' + e + ' quadrado' + (e > 1 ? 's' : '')); }
    APP.toast(nome + ': ' + (msg.join(' · ') || 'levou o golpe') + '.');
    APP.efeito('dano');
  }
  /* peça sem ficha: condição, peça presa e empurrão ficam na peça; PV não tem onde sair */
  function aplicarPeca(r, p, k) {
    feito[k] = true;
    var t = p.t, aid = r.alvoId, nome = t.nome || r.alvo || 'Peça';
    if ((t.levou && t.levou[k]) || !temEfeito(r) || !escreve(aid)) return;
    var o = {}, msg = [];
    o['levou.' + k] = { em: n(r.em), v: n(r.dano) };
    Object.keys(t.levou || {}).sort(function (a, b) { return n(t.levou[a].em) - n(t.levou[b].em); }).slice(0, -11).forEach(function (x) { o['levou.' + x] = null; });
    if (r.cond && condDe(r.cond)) {
      var ja = t.cond && t.cond[r.cond];
      o['cond.' + r.cond] = { t: Math.max(0, Math.min(20, n(r.condT))), de: String(r.quem || '').slice(0, 40), por: String(r.titulo || '').slice(0, 60), dt: n(r.total), dtAntes: ja ? n(ja.dtAntes) : typeof t.dt === 'number' ? t.dt : null };
      if (r.cond === 'imobilizado') { o.preso = true; o.dt = 0; }
      msg.push(nomeCond(r.cond) + (n(r.condT) ? ' por ' + n(r.condT) + ' turnos' : ''));
    }
    Object.keys(o).forEach(function (x) { APP.banco && por(t, x, o[x]); });
    APP.banco.token(p.tk, o).catch(function () { });
    if (n(r.emp) && APP.empurrar) { var e = APP.empurrar(aid, r.ficha, n(r.emp)); if (e) msg.push('empurrado ' + e + ' quadrado' + (e > 1 ? 's' : '')); }
    var semPV = n(r.dano) > 0 || contDe(r.cont);
    APP.toast(nome + ': ' + (msg.join(' · ') || 'levou o golpe') + '.' + (semPV ? ' É peça sem ficha: não tem PV pra tirar. Pra ter PV, crie um NPC na Mesa e ponha a peça dele.' : ''));
    APP.efeito('dano'); APP.render();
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
      return '<li class="cd-i" data-key="tc' + h(c) + '"><div><b>' + h(nomeCond(c)) + '</b>' + (n(x.t) ? ' <span class="tag">' + n(x.t) + ' turno' + (n(x.t) > 1 ? 's' : '') + '</span>' : '') +
        (x.por ? '<small>por ' + h(x.por) + (x.de ? ', de ' + h(x.de) : '') + '</small>' : '') + '</div>' +
        (pode ? '<button class="bt mini menos" data-a="tk-cond-tirar" data-v="' + h(c) + '" data-n="' + h(tk) + '" aria-label="Tirar">×</button>' : '') + '</li>';
    }).join('') + '</ul>';
  };
  function tirarCondPeca(tk, c) {
    var t = (APP.estado.tokens || {})[tk]; if (!t || !t.cond || !t.cond[c]) return;
    var o = {}; o['cond.' + c] = null;
    if (c === 'imobilizado') { o.preso = false; var d0 = t.cond[c].dtAntes; o.dt = typeof d0 === 'number' ? d0 : null; }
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
        if (n(x.t) <= 1) tirarCondPeca(tk, c);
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
  function desfazer(r) {
    var aid = r.alvoId, f = APP.ficha(aid), k = marca(r), lv = levou(aid, k); if (!f || !APP.pode(f)) return;
    var nome = APP.nome(f, aid), o = {};
    o['levou.' + k] = { em: n(r.em), v: -1 };
    if (!lv || n(lv.v) < 0) { gravar(aid, o); APP.toast(nome + ' se livrou do golpe.'); return; }
    var c = APP.c(aid);
    /* devolve só o que o golpe tirou de fato (se já estava em 0, não cura nada) */
    var dp = lv.dp !== undefined ? n(lv.dp) : n(lv.v);
    if (dp > 0 && !c.semPV) o['d.dano.pv'] = Math.max(0, n(f.d.dano && f.d.dano.pv) - dp);
    if (lv.pm) o['d.cond.premorte'] = null;
    if (lv.c) { o['d.cond.' + lv.c] = null; o['d.condT.' + lv.c] = null; }
    if (lv.e) o['d.efeitos.' + lv.e] = null;
    gravar(aid, o);
    if (lv.vf && n(lv.vq) > 0 && escreve(lv.vf)) curarPV(lv.vf, -n(lv.vq));
    var pc = lv.px !== undefined && APP.pecaDe && APP.pecaDe(aid);
    if (pc) { pc.t.x = n(lv.px); pc.t.y = n(lv.py); APP.banco.token(pc.tk, { x: n(lv.px), y: n(lv.py) }).catch(function () { }); }
    APP.toast(nome + ' se livrou: o golpe foi desfeito.');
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
  /* rolagem 'vamp' de outro aparelho: quem manda na ficha de quem usou cura (o mestre, de reserva) */
  function curarDe(r) {
    var k = marca(r), g = r.ficha && APP.ficha(r.ficha); if (!g || feito[k] || !(n(r.dano) > 0)) return;
    feito[k] = true;
    var nome = APP.nome(g, r.ficha), msg = nome + ' recupera ' + n(r.dano) + ' PV (Vampirismo).';
    if (r.ap) { if (autoridade(r.ficha)) APP.toast(msg); return; }
    if (Date.now() - n(r.em) > 120000) return;
    var vai = function () { var x = APP.ficha(r.ficha); if (!x || (x.levou || {})[k]) return; curarPV(r.ficha, n(r.dano), k, r.em); APP.toast(msg); };
    if (autoridade(r.ficha)) vai();
    else if (APP.gm && escreve(r.ficha)) setTimeout(vai, 8000 + (parseInt(String(eu()).replace(/\W/g, '').slice(-4), 36) || 0) % 4000);
  }

  /* ---------- turnos: condições acabam e o dano por turno rola (o mestre, no Próximo turno) ---------- */
  function tiqueFicha(id, rod) {
    var f = APP.ficha(id); if (!f || !APP.pode(f)) return;
    var d = f.d, o = {}, fim = [], total = 0, textos = [], temas = [];
    Object.keys(d.condT || {}).forEach(function (k) {
      var x = d.condT[k]; if (!x || !n(x.t) || !(d.cond && d.cond[k])) return;
      var t = n(x.t) - 1;
      if (t <= 0) { o['d.cond.' + k] = null; o['d.condT.' + k] = null; fim.push(nomeCond(k)); } else o['d.condT.' + k + '.t'] = t;
    });
    Object.keys(d.protecao || {}).forEach(function (k) {
      var x = d.protecao[k]; if (!x || !n(x.t)) return;
      if (n(x.t) <= 1) { o['d.protecao.' + k] = null; fim.push(x.nome || 'Proteção'); } else o['d.protecao.' + k + '.t'] = n(x.t) - 1;
    });
    Object.keys(d.efeitos || {}).forEach(function (k) {
      var e = d.efeitos[k]; if (!e || n(e.desde) >= rod) return;
      var rr = R.rolar(e.dado); if (!rr) return;
      total += rr.total; textos.push(e.nome + ': ' + rr.texto); temas.push(e.nome);
      var t = n(e.t) - 1;
      if (t <= 0) { o['d.efeitos.' + k] = null; fim.push(e.nome); } else o['d.efeitos.' + k + '.t'] = t;
    });
    if (!Object.keys(o).length) return;
    var c = APP.c(id);
    var vp = null;
    if (total > 0 && !c.semPV) {
      var m = R.mudar(d, c, 'pv', -total, false);
      o['d.dano.pv'] = m.dano;
      if (m.eventos.indexOf('premorte') >= 0) o['d.cond.premorte'] = true;
      vp = vampiro(id, m.dano - n(d.dano && d.dano.pv), o);
      if (vp) textos.push(vp.nome + ' recupera ' + vp.q + ' PV (Vampirismo)');
    }
    gravar(id, o);
    if (total > 0) {
      var tema = /venen/i.test(temas[0]) ? 'veneno' : /sangr/i.test(temas[0]) ? 'sangue' : /fogo|queim/i.test(temas[0]) ? 'fogo' : /espinh/i.test(temas[0]) ? 'espinho' : '';
      APP.rolagem(id, 'Sofreu ' + temas.join(' e '), { total: total, texto: (textos.join(' · ') + (fim.length ? ' · acabou: ' + fim.join(', ') : '')).slice(0, 300) }, { acao: 'dano', fx: tema, quieto: true });
    } else if (fim.length) APP.toast(APP.nome(f, id) + ': acabou ' + fim.join(', ') + '.');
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
      var trava = [tv.mover ? 'não se move' : '', tv.agir ? 'não ataca nem usa técnica' : tv.tec ? 'não usa técnica nem Jujutsu' : '', tv.reagir ? 'não reage' : '', cd.dt0 ? 'acerto nele é automático' : '', cd.maisDado ? 'dano nele +1 dado' : ''].filter(Boolean);
      l.push('<li class="cd-i" data-key="cd' + cd.id + '"><div><b>' + h(cd.nome) + '</b>' + (n(x.t) ? ' <span class="tag">' + n(x.t) + ' turno' + (n(x.t) > 1 ? 's' : '') + '</span>' : '') +
        (x.por ? '<small>por ' + h(x.por) + (x.de ? ', de ' + h(x.de) : '') + '</small>' : '') +
        (trava.length ? '<small class="cd-trava">' + h(trava.join(' · ')) + '</small>' : '') + '</div>' +
        (cd.soltar ? '<button class="bt mini" data-a="soltar" data-v="' + cd.id + '">Se soltar <small>Físico contra ' + (n(x.dt) || DT_SOLTAR) + '</small></button>' : '') + '</li>');
    });
    R.lista(d.efeitos).forEach(function (e) {
      l.push('<li class="cd-i ef" data-key="ef' + h(e.id) + '"><div><b>' + h(e.nome) + '</b> <span class="tag">' + h(e.dado) + ' por turno · ' + n(e.t) + ' turno' + (n(e.t) > 1 ? 's' : '') + '</span>' +
        (e.de ? '<small>de ' + h(e.de) + (n(e.desde) ? ', começa na rodada ' + (n(e.desde) + 1) : '') + '</small>' : '') + '</div>' +
        '<button class="bt mini" data-a="efeito-rolar" data-v="' + h(e.id) + '">Rolar</button><button class="bt mini menos" data-a="efeito-tirar" data-v="' + h(e.id) + '" aria-label="Tirar">×</button></li>');
    });
    R.lista(d.protecao).forEach(function (p) {
      l.push('<li class="cd-i pr" data-key="pr' + h(p.id) + '"><div><b>' + h(p.nome) + '</b> <span class="tag">' + (n(p.t) ? n(p.t) + ' turno' + (n(p.t) > 1 ? 's' : '') : 'até desligar') + '</span>' +
        '<small>Anula técnica de Jujutsu que acertar' + (n(p.usos) ? ' (' + (n(p.usos) === 1 ? 'uma vez' : n(p.usos) + ' vezes') + ')' : '') + '.</small></div>' +
        '<button class="bt mini" data-a="protecao-tirar" data-v="' + h(p.id) + '">Desligar</button></li>');
    });
    return l.length ? '<ul class="cds">' + l.join('') + '</ul><p class="nota mini">No combate, o Próximo turno do mestre conta os turnos e rola o dano por turno sozinho.</p>' : '';
  };
  APP.travaHtml = function (id) {
    var f = APP.ficha(id), tv = R.travas(f.d); if (!tv.por.length) return '';
    var o = [tv.mover ? 'não se move' : '', tv.agir ? 'não ataca nem usa técnica' : tv.tec ? 'não usa técnica' : '', tv.reagir ? 'não reage' : ''].filter(Boolean).join(', ');
    var sol = tv.por.filter(function (k) { var cd = condDe(k); return cd && cd.soltar; })[0], ct = sol && (f.d.condT || {})[sol] || {};
    return '<p class="trava" data-key="trava"><b>' + h(tv.por.map(nomeCond).join(' e ')) + '</b>: ' + h(o) + '.' +
      (sol ? ' <button class="bt mini" data-a="soltar" data-v="' + sol + '">Se soltar <small>Físico contra ' + (n(ct.dt) || DT_SOLTAR) + '</small></button>' : '') + '</p>';
  };
  /* Se soltar: teste contra a DT de quem prendeu (12 se não ficou anotada). Todo mundo vê "se soltou" ou "continua preso" */
  var DT_SOLTAR = 12;
  A.soltar = function (k, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), c = APP.c(id), cd = condDe(k); if (!f || !APP.pode(f) || !cd || !cd.soltar) return;
    var ct = (f.d.condT || {})[k] || {}, dt = n(ct.dt) || DT_SOLTAR, nome = APP.nome(f, id);
    var r = APP.rolarTeste(id, 'Se soltar (' + cd.nome + ')', c.attr[cd.soltar], n(f.d.combate && f.d.combate.bonus),
      { acao: 'soltar', fx: 'corrente', de: null, alvo: { id: '', nome: String(ct.de || ct.por || cd.nome).slice(0, 40), dt: dt } });
    if (!r) return;
    if (r.ok) {
      var o = {}; o['d.cond.' + k] = null; o['d.condT.' + k] = null; gravar(id, o);
      APP.toast(nome + ' conseguiu se soltar: não está mais ' + cd.nome + '.');
    } else APP.toast('Não deu: ' + nome + ' continua ' + cd.nome + ' (precisava de ' + dt + ').');
    APP.render();
  };
  A['efeito-rolar'] = function (eid, x, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id), e = f && (f.d.efeitos || {})[eid]; if (!e) return;
    var c = APP.c(id), rr = R.rolar(e.dado); if (!rr) return;
    var o = {}, t = n(e.t) - 1;
    if (t <= 0) o['d.efeitos.' + eid] = null; else o['d.efeitos.' + eid + '.t'] = t;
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
