/* Loja (#/loja, #/loja/criar, #/loja/mestre).
   Vitrine: escolhe com qual personagem entra e compra quando o mestre deixa a loja aberta (a compra é na hora).
   Arma amaldiçoada é uma versão de qualquer arma (grau à escolha); grau acima de 1 do personagem fica bloqueado.
   Criar item: o jogador põe um item novo na Bolsa (fica marcado), o Forjador de Armas amaldiçoa arma e o Fabricador faz talismã.
   Mestre: aberta ou fechada, dinheiro e salário, arma amaldiçoada à venda, catálogo (criar, mudar, esconder, apagar, dar).
   Catálogo = ITENS.lista (js/itens.js) com o que o mestre mudou por cima (mesa/loja.itens). Comprar grava só na ficha
   (o jogador só grava na dele) e manda uma rolagem 'compra' pro histórico; o estoque baixa pelo aparelho do mestre. */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, D = g.DADOS, I = g.ITENS, B = g.BANCO, A = APP.acoes, U = APP.ui, h = APP.h, n = R.n;
  var ie = R.iene;

  function L() { return APP.estado.loja || {}; }
  function aberta() { return !!L().aberta; }

  /* ---------- catálogo: o do livro com o que o mestre mudou por cima ---------- */
  var BASE = {};
  I.lista.forEach(function (b) { BASE[b.id] = b; });
  var cache = { de: null, v: null };
  function juntar(b, m) {
    var it = Object.assign({}, b, m || {}), mel = {};
    it.id = b.id;
    var bm = b.melh || {}, mm = (m && m.melh) || {};
    Object.keys(bm).forEach(function (k) { mel[k] = Object.assign({ id: k }, bm[k], mm[k] || {}); });
    Object.keys(mm).forEach(function (k) { if (!mel[k] && mm[k] && typeof mm[k] === 'object') mel[k] = Object.assign({ id: k }, mm[k]); });
    Object.keys(mel).forEach(function (k) { if (mel[k].apagado) delete mel[k]; });
    it.melh = mel;
    return it;
  }
  function catalogo() {
    var mud = L().itens || {};
    if (cache.de === mud) return cache.v;
    var out = {};
    I.lista.forEach(function (b) { out[b.id] = juntar(b, mud[b.id]); });
    Object.keys(mud).forEach(function (id) {
      if (!out[id] && mud[id] && typeof mud[id] === 'object') out[id] = juntar({ id: id, cat: 'outro', dado: '', alcance: 0, espaco: 1, preco: 0, texto: '', o: 9000, meu: true }, mud[id]);
    });
    cache = { de: mud, v: out };
    return out;
  }
  APP.lojaCatalogo = catalogo;
  function visivel(it) { return it && !it.apagado && it.on !== false; }
  function ordem(a, b) { return n(a.o) - n(b.o) || String(a.nome).localeCompare(String(b.nome)); }
  function grausLoja() {
    var m = L().graus || {}, out = {};
    D.AMALD.forEach(function (x) { out[x.id] = Object.assign({}, I.graus[x.id] || { mais: 0, on: false }, m[x.id] || {}); });
    return out;
  }
  function salarios() { return Object.assign({}, I.salarios, L().salarios || {}); }
  function grau(id) { return D.AMALD.filter(function (x) { return x.id === id; })[0] || null; }
  function precoDe(it, v) { return Math.max(0, Math.round(n(it.preco) + (v ? n(grausLoja()[v].mais) : 0))); }
  function nomeVersao(it, v) { if (!v) return it.nome; return it.nome + (v === 'semi' ? ' semi-amaldiçoada' : ' amaldiçoada (' + grau(v).nome + ')'); }

  /* ---------- gravar em mesa/loja (só o mestre): muda na hora aqui e manda 400 ms depois ---------- */
  var fila = {}, tempo = null;
  function gravar(o, ja) {
    var novo = JSON.parse(JSON.stringify(L()));
    Object.keys(o).forEach(function (k) { B.por(novo, k, o[k]); });
    APP.estado.loja = novo;
    Object.keys(o).forEach(function (k) {
      Object.keys(fila).forEach(function (x) { if (x.indexOf(k + '.') === 0) delete fila[x]; });
      var pai = Object.keys(fila).filter(function (x) { return k.indexOf(x + '.') === 0; })[0];
      if (pai) { var v = APP.pegar(novo, pai); fila[pai] = v === undefined ? null : v; } else fila[k] = o[k];
    });
    clearTimeout(tempo); tempo = setTimeout(enviar, ja ? 0 : 400);
    APP.render();
  }
  function enviar() {
    var c = fila; fila = {}; clearTimeout(tempo);
    if (!Object.keys(c).length || !APP.banco || !APP.banco.loja) return;
    APP.banco.loja(c).catch(function (e) { APP.toast('A loja não salvou: ' + (e && (e.code || e.message) || 'erro')); });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') enviar(); });
  /* chegou a loja do banco: o que ainda está na fila daqui vale por cima */
  var carregou = false;
  APP.aoLoja = function () {
    var m = APP.estado.loja;
    Object.keys(fila).forEach(function (k) { B.por(m, k, fila[k]); });
    carregou = true;
    APP.aoCompras(APP.estado.rolagens || []);
  };

  /* ---------- estoque: o aparelho do mestre conta as compras que chegam no histórico ---------- */
  var contei = {};
  APP.aoCompras = function (l) {
    if (!(APP.gm || APP.visaoJog) || !carregou || !APP.banco || !APP.banco.loja || !l || !l.length) return;
    var cont = L().contadas || {}, cat = catalogo(), est = {}, o = {}, mexeu = false, velho = Infinity;
    l.forEach(function (r) {
      velho = Math.min(velho, n(r.em));
      if (r.acao !== 'compra' || !r.alvoId || r.secreta) return;
      var k = APP.marca(r); if (cont[k] || contei[k]) return;
      contei[k] = true; mexeu = true; o['contadas.' + k] = n(r.em);
      var it = cat[r.alvoId];
      if (it && typeof it.estoque === 'number' && !/^Melhoria/.test(String(r.titulo))) est[r.alvoId] = (est[r.alvoId] === undefined ? it.estoque : est[r.alvoId]) - 1;
    });
    if (!mexeu) return;
    Object.keys(est).forEach(function (id) { o['itens.' + id + '.estoque'] = Math.max(0, est[id]); });
    /* marca de compra mais velha que o histórico não volta mais: pode sair */
    Object.keys(cont).forEach(function (k) { if (n(cont[k]) < velho) o['contadas.' + k] = null; });
    gravar(o, true);
  };

  /* ---------- quem entra na loja ---------- */
  function fichas() {
    var E = APP.estado, uid = E.user && E.user.uid;
    return Object.keys(E.fichas).filter(function (id) {
      var f = E.fichas[id]; return APP.pode(f) && (APP.gm || f.tipo === 'pj');
    }).sort(function (a, b) {
      var fa = E.fichas[a], fb = E.fichas[b];
      return (fa.tipo === 'npc') - (fb.tipo === 'npc') || (fb.dono === uid) - (fa.dono === uid) || String(APP.nome(fa, a)).localeCompare(String(APP.nome(fb, b)));
    });
  }
  function quem() {
    var l = fichas(), E = APP.estado, s = '';
    if (E.lojaF && l.indexOf(E.lojaF) >= 0) return E.lojaF;
    try { s = localStorage.getItem('cam:lojaF') || ''; } catch (e) { }
    return l.indexOf(s) >= 0 ? s : l[0] || '';
  }
  function escolher(id) { APP.estado.lojaF = id; try { localStorage.setItem('cam:lojaF', id); } catch (e) { } }
  A['loja-com'] = function (id) { if (id) escolher(id); };
  A['loja-quem'] = function (id) { escolher(id); APP.render(); };
  function seletor(fid) {
    var l = fichas();
    if (!l.length) return '<p class="nota">Você ainda não tem ficha. Crie uma na tela Fichas pra entrar na loja.</p>';
    var f = APP.ficha(fid), c = APP.c(fid);
    return '<div class="lj-quem">' + U.retrato(f.d) +
      '<label class="campo"><span>Entrar na loja com</span><select class="in" data-a-mudar="loja-quem">' + l.map(function (id) {
        return '<option value="' + h(id) + '"' + (id === fid ? ' selected' : '') + '>' + h(APP.nome(APP.ficha(id), id)) + '</option>';
      }).join('') + '</select></label>' +
      '<div class="lj-din"><small>' + h(c.grau.nome) + '</small><b>' + h(ie(f.d.dinheiro)) + '</b></div></div>';
  }

  /* ---------- tela ---------- */
  var ABAS = [['vitrine', 'Comprar'], ['criar', 'Criar item']];
  APP.telas.loja = function (r) {
    var aba = r.aba === 'criar' || (r.aba === 'mestre' && APP.gm) ? r.aba : 'vitrine', fid = quem();
    var abas = ABAS.concat(APP.gm ? [['mestre', 'Mestre']] : []);
    var html = '<div class="loja"><header class="lj-topo"><h1><span class="k" aria-hidden="true">店</span> Loja</h1>' +
      '<span class="tag ' + (aberta() ? 'lj-on' : 'lj-off') + '">' + (aberta() ? 'aberta' : 'fechada') + '</span></header>' +
      '<nav class="seg lj-abas">' + abas.map(function (a) {
        return '<a class="seg-b' + (a[0] === aba ? ' on' : '') + '" href="#/loja/' + a[0] + '">' + a[1] + '</a>';
      }).join('') + '</nav>';
    if (aba === 'mestre') return html + mestreHtml() + '</div>';
    html += seletor(fid);
    if (!fid) return html + '</div>';
    return html + (aba === 'criar' ? criarHtml(fid) : vitrineHtml(fid)) + '</div>';
  };

  /* ---------- vitrine ---------- */
  function catAtual() { var c = APP.estado.lojaCat; return I.cats.some(function (x) { return x.id === c; }) ? c : 'leve'; }
  A['loja-cat'] = function (v) { APP.estado.lojaCat = v; APP.estado.lojaEd = ''; APP.render(); };
  function cats(conta) {
    var at = catAtual();
    return '<div class="chips lj-cats">' + I.cats.map(function (c) {
      var q = conta(c.id);
      return q ? '<button class="chip' + (c.id === at ? ' on' : '') + '" data-a="loja-cat" data-v="' + c.id + '">' + h(c.nome) + ' <small>' + q + '</small></button>' : '';
    }).join('') + '</div>';
  }
  function versao(it) { var v = (APP.estado.lojaV || {})[it.id]; return it.amald && !it.grau && v && grausLoja()[v] && grausLoja()[v].on ? v : ''; }
  A['loja-v'] = function (v) { var p = String(v).split('|'); APP.estado.lojaV = Object.assign({}, APP.estado.lojaV); APP.estado.lojaV[p[0]] = p[1] || ''; APP.render(); };
  /* por que não dá pra comprar ('' = dá) */
  function motivo(it, v, fid, preco) {
    var f = APP.ficha(fid), c = APP.c(fid); if (!f) return 'Escolha o personagem.';
    if (!aberta() && !APP.gm) return 'A loja está fechada.';
    if (typeof it.estoque === 'number' && it.estoque <= 0) return 'Esgotado.';
    var gid = v || it.grau;
    if (gid && !APP.gm && !R.podeGrau(gid, c)) return c.grau.nome + ' não maneja arma ' + grau(gid).nome + '.';
    if (n(f.d.dinheiro) < preco) return 'Falta ' + ie(preco - n(f.d.dinheiro)) + '.';
    return '';
  }
  function alcanceTxt(it) { return it.alcance > 0 ? it.alcance + ' m' : it.dado ? 'corpo a corpo' : ''; }
  function infos(it, v) {
    var gr = grau(v || it.grau), dado = it.dado ? R.armaDado({ dado: it.dado, grau: v || it.grau }) : '';
    return [dado ? 'Dano ' + dado : it.livro ? 'Dano ' + it.livro : '', it.dado && it.branca ? '+ Físico' : '', alcanceTxt(it),
      R.espacoDe(it) + (R.espacoDe(it) === 1 ? ' espaço' : ' espaços'), it.pesada ? 'pesada' : '', it.cap ? it.cap + ' balas' : '', it.area ? 'área ' + it.area + ' m' : '',
      it.tipo && I.tipos[it.tipo] ? I.tipos[it.tipo] : '', it.crit ? 'crítico ' + it.crit : '', gr && gr.habilidade ? 'desperta uma habilidade' : ''].filter(Boolean).join(' · ');
  }
  function donos(fid, itId) { var f = APP.ficha(fid); return f ? R.lista(f.d.equip).filter(function (e) { return e.loja === itId; }) : []; }
  function cartao(it, fid) {
    var f = APP.ficha(fid), c = APP.c(fid), v = versao(it), preco = precoDe(it, v), mot = motivo(it, v, fid, preco);
    var tem = donos(fid, it.id), G = grausLoja();
    var vers = '';
    if (it.amald && !it.grau) {
      var ops = [['', 'Comum', precoDe(it, '')]].concat(D.AMALD.filter(function (x) { return G[x.id].on; }).map(function (x) { return [x.id, x.nome, precoDe(it, x.id)]; }));
      vers = '<label class="campo lj-vsel"><span>Versão</span><select class="in" data-a-mudar="loja-v">' + ops.map(function (o) {
        var bloq = o[0] && !APP.gm && !R.podeGrau(o[0], c), gr = grau(o[0]);
        return '<option value="' + h(it.id + '|' + o[0]) + '"' + (o[0] === v ? ' selected' : '') + (bloq ? ' disabled' : '') + '>' +
          h(o[1] + (gr && gr.dado ? ' (+' + gr.dado + ')' : gr && gr.id === 'semi' ? ' (fere maldição)' : '') + ' · ' + (bloq ? 'acima do seu grau' : ie(o[2]))) + '</option>';
      }).join('') + '</select></label>';
    }
    var est = typeof it.estoque === 'number' ? '<span class="tag' + (it.estoque > 0 ? '' : ' lj-off') + '">' + (it.estoque > 0 ? 'restam ' + it.estoque : 'esgotado') + '</span>' : '';
    var gtag = it.grau ? '<span class="tag lj-am">amaldiçoada ' + h(grau(it.grau) ? grau(it.grau).nome : '') + '</span>' : v ? '<span class="tag lj-am">' + h(v === 'semi' ? 'semi-amaldiçoada' : 'amaldiçoada ' + grau(v).nome) + '</span>' : '';
    var mel = R.lista(it.melh).sort(ordem).map(function (m) {
      var alvo = tem.filter(function (e) { return !(e.melh && e.melh[m.id]); })[0], ja = tem.length && !alvo;
      var mm = !alvo ? '' : !aberta() && !APP.gm ? 'fechada' : n(f.d.dinheiro) < n(m.preco) ? 'falta ' + ie(n(m.preco) - n(f.d.dinheiro)) : '';
      return '<li data-key="m' + h(m.id) + '"><div><b>' + h(m.nome || 'Melhoria') + '</b> <small>' + h(m.efeito || '') + '</small></div>' +
        (ja ? '<span class="tag">já tem</span>' : alvo ? '<button class="bt mini" data-a="loja-mel" data-v="' + h(it.id + '|' + m.id) + '"' + (mm ? ' disabled' : '') + '>' + h(ie(m.preco)) + (mm ? ' <small>' + h(mm) + '</small>' : '') + '</button>'
          : '<span class="nota mini">' + h(ie(m.preco)) + '</span>') + '</li>';
    }).join('');
    return '<article class="lj-it" data-key="it' + h(it.id) + '">' +
      '<div class="lj-cab"><b>' + h(it.nome) + '</b><span class="lj-p">' + h(ie(preco)) + '</span></div>' +
      '<p class="lj-st">' + h(infos(it, v)) + '</p>' +
      (gtag || est || tem.length ? '<div class="chips">' + gtag + est + (tem.length ? '<span class="tag lj-on">você tem ' + tem.reduce(function (s, e) { return s + n(e.q, 1); }, 0) + '</span>' : '') + '</div>' : '') +
      (it.texto || (it.livro && it.livro !== it.dado) ? '<p class="nota mini">' + h([it.livro && it.dado && it.livro !== it.dado ? 'No livro: ' + it.livro + '.' : '', it.texto].filter(Boolean).join(' ')) + '</p>' : '') +
      vers +
      (aberta() || APP.gm ? '<div class="linha lj-compra"><button class="bt pri" data-a="loja-comprar" data-v="' + h(it.id) + '"' + (mot ? ' disabled' : '') + '>Comprar</button>' +
        (mot ? '<span class="nota mini">' + h(mot) + '</span>' : '') + '</div>' : '') +
      (mel ? '<details class="lj-mel"><summary>Melhorias' + (tem.length ? '' : ' (compra depois de ter o item)') + '</summary><ul>' + mel + '</ul></details>' : '') +
      '</article>';
  }
  function vitrineHtml(fid) {
    var cat = catalogo(), lista = Object.keys(cat).map(function (k) { return cat[k]; }).filter(visivel), at = catAtual();
    var html = aberta() ? '' : '<p class="aviso-erro lj-fechada">' + (APP.gm ? 'A loja está fechada pros jogadores. Você, mestre, compra mesmo assim (abra na aba Mestre).' : 'A loja está fechada. Dá pra olhar, mas só compra quando o mestre abrir.') + '</p>';
    html += cats(function (cid) { return lista.filter(function (it) { return it.cat === cid; }).length; });
    var l = lista.filter(function (it) { return it.cat === at; }).sort(ordem);
    html += l.length ? '<div class="lj-l">' + l.map(function (it) { return cartao(it, fid); }).join('') + '</div>' : '<p class="nota">Nada aqui.</p>';
    html += '<p class="nota mini">Arma comum não fere maldição: pra isso precisa de arma amaldiçoada. Ela maneja sem penalidade arma até 1 grau acima do seu; acima disso nem compra. Arma pesada com Físico menor que 5 tira 3 do acerto e 2 da Velocidade.</p>';
    return html;
  }

  /* ---------- comprar ---------- */
  function itemEquip(it, v) {
    var e = { nome: nomeVersao(it, v), q: 1, espaco: R.espacoDe(it), dado: it.dado || '', pesada: !!it.pesada, alcance: Math.max(0, n(it.alcance)), grau: v || it.grau || '', loja: it.id, o: Date.now() };
    if (it.dado) e.branca = !!it.branca;
    if (n(it.bagagem) > 0) e.bagagem = n(it.bagagem);
    var tx = [it.tipo && I.tipos[it.tipo] ? 'Dano de ' + I.tipos[it.tipo] + '.' : '', it.crit ? 'Crítico ' + it.crit + ' no livro.' : '', it.cap ? it.cap + ' balas no pente.' : '',
      it.area ? 'Área de ' + it.area + ' m.' : '', it.livro && it.livro !== it.dado ? 'No livro: ' + it.livro + '.' : '', it.texto || ''];
    var gr = grau(v || it.grau);
    if (gr && gr.habilidade) tx.push('Desperta uma habilidade amaldiçoada (o mestre diz qual).');
    e.texto = tx.filter(Boolean).join(' ').slice(0, 600);
    return e;
  }
  APP.lojaItemEquip = itemEquip;
  A['loja-comprar'] = function (itId) {
    var fid = quem(), it = catalogo()[itId], f = APP.ficha(fid), c = APP.c(fid); if (!it || !f) return;
    var v = versao(it), preco = precoDe(it, v), mot = motivo(it, v, fid, preco);
    if (mot) { APP.toast(mot); return; }
    var esp = R.espacoDe(it), aviso = c.carga + esp > c.bagagem ? 'Vai passar da bagagem: ' + (c.carga + esp) + ' de ' + c.bagagem + ' espaços.' : '';
    var gid = v || it.grau;
    if (gid && APP.gm && !R.podeGrau(gid, c)) aviso = (aviso + ' ' + c.grau.nome + ' não maneja arma ' + grau(gid).nome + ' sem penalidade.').trim();
    APP.abrir({ tipo: 'compra', fid: fid, it: itId, v: v, nome: nomeVersao(it, v), preco: preco, quem: APP.nome(f, fid), sobra: n(f.d.dinheiro) - preco, aviso: aviso });
  };
  A['loja-mel'] = function (v) {
    var p = String(v).split('|'), fid = quem(), it = catalogo()[p[0]], f = APP.ficha(fid); if (!it || !f) return;
    var m = it.melh && it.melh[p[1]]; if (!m) return;
    var alvo = donos(fid, it.id).filter(function (e) { return !(e.melh && e.melh[m.id]); })[0];
    if (!alvo) { APP.toast('Compre o item primeiro.'); return; }
    if (!aberta() && !APP.gm) { APP.toast('A loja está fechada.'); return; }
    if (n(f.d.dinheiro) < n(m.preco)) { APP.toast('Falta ' + ie(n(m.preco) - n(f.d.dinheiro)) + '.'); return; }
    APP.abrir({ tipo: 'compra', fid: fid, it: it.id, mel: m.id, eq: alvo.id, nome: (m.nome || 'Melhoria') + ' em ' + (alvo.nome || it.nome), preco: n(m.preco), quem: APP.nome(f, fid), sobra: n(f.d.dinheiro) - n(m.preco), aviso: '' });
  };
  APP.folhas.compra = function (F) {
    return '<h3 class="folha-t">Comprar ' + h(F.nome) + '?</h3>' +
      '<p>' + h(F.quem) + ' paga <b>' + h(ie(F.preco)) + '</b> e fica com <b>' + h(ie(F.sobra)) + '</b>.</p>' +
      (F.aviso ? '<p class="aviso-erro">' + h(F.aviso) + '</p>' : '') +
      '<div class="linha"><button class="bt fan" data-a="fechar">Cancelar</button><button class="bt pri" data-a="loja-ok">Comprar</button></div>';
  };
  A['loja-ok'] = function () {
    var F = APP.estado.folha; if (!F || F.tipo !== 'compra') return;
    APP.estado.folha = null;
    var f = APP.ficha(F.fid), it = catalogo()[F.it]; if (!f || !it) { APP.render(); return; }
    var din = n(f.d.dinheiro), o = {}, titulo, preco;
    if (F.mel) {
      var m = it.melh[F.mel], e = f.d.equip && f.d.equip[F.eq];
      if (!m || !e || (e.melh && e.melh[m.id])) { APP.render(); return; }
      preco = n(m.preco);
      if (!aberta() && !APP.gm) { APP.toast('A loja fechou.'); APP.render(); return; }
      if (din < preco) { APP.toast('Falta ' + ie(preco - din) + '.'); APP.render(); return; }
      var mv = { nome: String(m.nome || 'Melhoria').slice(0, 60), efeito: String(m.efeito || '').slice(0, 200) };
      if (m.dano) mv.dano = String(m.dano).slice(0, 20);
      if (n(m.atk)) mv.atk = n(m.atk);
      o['d.equip.' + F.eq + '.melh.' + m.id] = mv;
      titulo = 'Melhoria: ' + (m.nome || '');
    } else {
      preco = precoDe(it, F.v);
      var mot = motivo(it, F.v, F.fid, preco); if (mot) { APP.toast(mot); APP.render(); return; }
      /* munição, explosivo e outros juntam na mesma linha; arma é uma por linha (cada uma ganha as melhorias dela) */
      var igual = it.cat === 'municao' || it.cat === 'explosivo' || it.cat === 'outro' ? donos(F.fid, it.id).filter(function (x) { return (x.grau || '') === (F.v || it.grau || ''); })[0] : null;
      if (igual) o['d.equip.' + igual.id + '.q'] = n(igual.q, 1) + 1;
      else o['d.equip.' + R.novoId()] = itemEquip(it, F.v);
      titulo = 'Comprou ' + nomeVersao(it, F.v);
    }
    o['d.dinheiro'] = din - preco;
    APP.mexer(F.fid, o); APP.enviar(F.fid);
    var r = APP.rolagem(F.fid, titulo.slice(0, 80), { texto: F.nome + ' por ' + ie(preco) + '. Sobrou ' + ie(din - preco) + '.', total: preco },
      { acao: 'compra', quieto: true, semPalco: true, de: null, alvo: { id: it.id, nome: it.nome } });
    /* o mestre já baixa o estoque daqui (a rolagem dele pode ser secreta) */
    if (APP.gm && !F.mel) {
      var k = r ? APP.marca(r) : '', b = {}; contei[k] = true;
      if (k) b['contadas.' + k] = n(r.em);
      if (typeof it.estoque === 'number') b['itens.' + it.id + '.estoque'] = Math.max(0, it.estoque - 1);
      gravar(b, true);
    }
    APP.toast(F.nome + ': comprado. Sobrou ' + ie(din - preco) + '.');
    APP.efeito('rolar');
    APP.render();
  };

  /* ---------- criar e amaldiçoar ---------- */
  function rasc() { return APP.estado.lojaR || (APP.estado.lojaR = { tipo: 'branca', espaco: 1, alcance: 0 }); }
  function campoR(rot, k, o) {
    o = o || {}; var v = rasc()[k];
    return '<label class="campo' + (o.cls ? ' ' + o.cls : '') + '"><span>' + rot + '</span><input class="in" data-lr="' + k + '"' + (o.num ? ' type="number" inputmode="numeric" min="0"' : ' type="text" autocomplete="off"') +
      ' value="' + h(v === undefined ? '' : v) + '"' + (o.ph ? ' placeholder="' + h(o.ph) + '"' : '') + '></label>';
  }
  document.addEventListener('input', function (e) { var el = e.target; if (el.hasAttribute && el.hasAttribute('data-lr')) rasc()[el.getAttribute('data-lr')] = el.type === 'checkbox' ? el.checked : el.value; });
  document.addEventListener('change', function (e) { var el = e.target; if (el.hasAttribute && el.hasAttribute('data-lr')) { rasc()[el.getAttribute('data-lr')] = el.type === 'checkbox' ? el.checked : el.value; APP.render(); } });
  function forjador(d) { return /forjador/i.test(String(d.espec || '')); }
  function criarHtml(fid) {
    var f = APP.ficha(fid), c = APP.c(fid), d = f.d, Rs = rasc();
    var tipo = '<label class="campo"><span>O que é</span><select class="in" data-lr="tipo">' + [['branca', 'Arma branca (soma Físico)'], ['tiro', 'Arma de tiro ou de arremesso'], ['item', 'Outro item']].map(function (o) {
      return '<option value="' + o[0] + '"' + (Rs.tipo === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
    }).join('') + '</select></label>';
    var arma = Rs.tipo !== 'item';
    var html = U.cartao('造', 'Criar item', '<p class="nota">O item novo vai pra Bolsa de ' + h(APP.nome(f, fid)) + ' marcado como feito por quem joga, pro mestre ver. Combine o que ele faz com o mestre.</p>' +
      campoR('Nome', 'nome', { ph: 'ex.: cutelo enfaixado' }) + tipo +
      (arma ? '<div class="grade2">' + campoR('Dano', 'dado', { ph: 'ex.: 2d6+2' }) + campoR('Alcance (m, 0 = corpo a corpo)', 'alcance', { num: true }) + '</div>' : '') +
      '<div class="grade2">' + campoR('Espaço na bagagem', 'espaco', { num: true }) + '<label class="chk"><input type="checkbox" data-lr="pesada"' + (Rs.pesada ? ' checked' : '') + '><span>Pesada</span></label></div>' +
      '<label class="campo"><span>Detalhes</span><textarea class="in" rows="3" data-lr="texto">' + h(Rs.texto || '') + '</textarea></label>' +
      '<button class="bt pri" data-a="loja-criar">Criar na Bolsa</button>');
    /* amaldiçoar: Forjador de Armas (Especialização) */
    var armas = R.lista(d.equip).filter(function (e) { return e.dado && R.rolar(e.dado) && (!e.grau || e.grau === 'semi'); });
    var am = '';
    if (!forjador(d)) {
      am = '<p class="nota">Amaldiçoar arma é coisa do <b>Forjador de Armas</b> (Especialização, na aba Maestria). Escreva "Forjador de Armas" lá que os botões aparecem aqui. Sem isso, quem marca uma arma como amaldiçoada é o mestre, no campo Amaldiçoada da Bolsa.</p>';
    } else {
      var av = !!d.especAv, dt = av ? 14 : 15, meu = n(c.grau.nivel), alvoN = av ? meu : meu - 2;
      var ops = D.AMALD.filter(function (x) { return x.nivel >= 0 && x.nivel <= alvoN && !x.habilidade; });
      if (!ops.length) am = '<p class="nota">Forjador básico amaldiçoa a arma 2 graus abaixo do seu. Com ' + h(c.grau.nome) + ', ela ficaria abaixo do Grau 4: ainda não dá.</p>';
      else {
        var gsel = av ? (Rs.forja && ops.some(function (x) { return x.id === Rs.forja; }) ? Rs.forja : ops[ops.length - 1].id) : ops[ops.length - 1].id;
        am = '<p class="nota">Teste de Jujutsu DT ' + dt + ' (ação complementar). ' + (av ? 'Avançado: a arma fica até o seu grau e ganha +1 dado de dano.' : 'A arma vira ' + h(grau(gsel).nome) + ' (2 graus abaixo do seu).') + '</p>' +
          (av ? '<label class="campo"><span>Grau da arma</span><select class="in" data-lr="forja">' + ops.map(function (x) { return '<option value="' + x.id + '"' + (x.id === gsel ? ' selected' : '') + '>' + h(x.nome) + '</option>'; }).join('') + '</select></label>' : '') +
          (armas.length ? '<div class="lj-l">' + armas.map(function (e) {
            return '<div class="lj-fz" data-key="fz' + h(e.id) + '"><b>' + h(e.nome || 'Arma') + '</b> <small>' + h(R.armaDado(e)) + '</small>' +
              '<button class="bt" data-a="loja-forjar" data-v="' + h(e.id + '|' + gsel) + '">Amaldiçoar</button></div>';
          }).join('') + '</div>' : '<p class="nota">Nenhuma arma comum na Bolsa.</p>');
      }
    }
    html += U.cartao('呪', 'Amaldiçoar arma', am + '<p class="nota mini">Do livro: arma comum que a pessoa carrega e usa por muito tempo pode virar semi-amaldiçoada. Por enquanto o mestre marca isso na Bolsa (Amaldiçoada: Semi-amaldiçoada). A chance automática fica pra depois.</p>');
    if (/talism/i.test(String(d.espec || ''))) {
      html += U.cartao('式', 'Talismã vazio', '<p class="nota">Fabricador de Talismãs: com papel e tinteiro, gasta ' + (d.especAv ? '1d10' : '1d12') + ' PEA e faz um talismã vazio.</p>' +
        '<button class="bt" data-a="loja-talisma">Fazer talismã (' + (d.especAv ? '1d10' : '1d12') + ' PEA)</button>');
    }
    return html;
  }
  A['loja-criar'] = function () {
    var fid = quem(), f = APP.ficha(fid), Rs = rasc(); if (!f) return;
    var nome = String(Rs.nome || '').trim(), arma = Rs.tipo !== 'item', dado = arma ? String(Rs.dado || '').replace(/\s+/g, '') : '';
    if (!nome) { APP.toast('Dê um nome pro item.'); return; }
    if (dado && !R.rolar(dado)) { APP.toast('Não entendi o dano: ' + dado); return; }
    var e = { nome: nome.slice(0, 60), q: 1, espaco: Math.max(0, Math.min(20, Math.round(n(Rs.espaco, 1)))), dado: dado, pesada: !!Rs.pesada, texto: String(Rs.texto || '').slice(0, 600), feito: true, o: Date.now() };
    if (arma) { e.alcance = Math.max(0, Math.min(200, Math.round(n(Rs.alcance)))); if (dado) e.branca = Rs.tipo === 'branca'; }
    var o = {}; o['d.equip.' + R.novoId()] = e;
    APP.mexer(fid, o); APP.enviar(fid);
    APP.estado.lojaR = { tipo: Rs.tipo, espaco: 1, alcance: 0 };
    APP.toast(nome + ' foi pra Bolsa de ' + APP.nome(f, fid) + '.');
  };
  A['loja-forjar'] = function (v) {
    var p = String(v).split('|'), fid = quem(), f = APP.ficha(fid), c = APP.c(fid); if (!f || !forjador(f.d)) return;
    var e = f.d.equip && f.d.equip[p[0]], gr = grau(p[1]); if (!e || !gr) return;
    var av = !!f.d.especAv, dt = av ? 14 : 15;
    var res = R.teste(c.attr.jujutsu, R.penal(f.d, 'jujutsu'));
    var ok = res.falha ? false : res.critico ? true : res.total >= dt;
    APP.rolagem(fid, 'Amaldiçoar ' + (e.nome || 'arma'), res, { acao: 'teste', de: null, extra: ok ? (e.nome || 'A arma') + ' agora é amaldiçoada ' + gr.nome + (av ? ', com +1 dado de dano' : '') + '.' : 'Não deu: DT ' + dt + '.' });
    if (!ok) return;
    var o = {}; o['d.equip.' + p[0] + '.grau'] = gr.id;
    if (av) o['d.equip.' + p[0] + '.mais'] = 1;
    APP.mexer(fid, o); APP.enviar(fid);
  };
  A['loja-talisma'] = function () {
    var fid = quem(), f = APP.ficha(fid); if (!f) return;
    var r = R.rolar(f.d.especAv ? '1d10' : '1d12');
    if (!APP.status(fid, 'pea', -r.total, true)) return;
    f = APP.ficha(fid);
    var t = R.lista(f.d.equip).filter(function (e) { return e.loja === 'talisma-vazio' || /^talism[aã] vazio$/i.test(String(e.nome || '')); })[0], o = {};
    if (t) o['d.equip.' + t.id + '.q'] = n(t.q, 1) + 1;
    else o['d.equip.' + R.novoId()] = itemEquip(catalogo()['talisma-vazio'] || BASE['talisma-vazio'], '');
    APP.mexer(fid, o); APP.enviar(fid);
    APP.toast('Talismã vazio pronto. Gastou ' + r.total + ' PEA (' + r.texto + ').');
  };

  /* ---------- parte do mestre ---------- */
  function campoL(rot, k, v, o) {
    o = o || {};
    return '<label class="campo' + (o.cls ? ' ' + o.cls : '') + '"><span>' + rot + '</span><input class="in" data-lk="' + h(k) + '"' +
      (o.num ? ' type="number" inputmode="numeric" data-t="' + (o.vazio ? 'numv' : 'num') + '"' + (o.min !== undefined ? ' min="' + o.min + '"' : '') : ' type="text" autocomplete="off"') +
      ' value="' + h(v === undefined || v === null ? '' : v) + '"' + (o.ph ? ' placeholder="' + h(o.ph) + '"' : '') + '></label>';
  }
  function chkL(rot, k, v) { return '<label class="chk"><input type="checkbox" data-lk="' + h(k) + '" data-t="bool"' + (v ? ' checked' : '') + '><span>' + rot + '</span></label>'; }
  function selL(rot, k, v, ops) {
    return '<label class="campo"><span>' + rot + '</span><select class="in" data-lk="' + h(k) + '">' + ops.map(function (o) {
      return '<option value="' + h(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + h(o[1]) + '</option>';
    }).join('') + '</select></label>';
  }
  function areaL(rot, k, v) { return '<label class="campo"><span>' + rot + '</span><textarea class="in" rows="2" data-lk="' + h(k) + '">' + h(v || '') + '</textarea></label>'; }
  function campoLoja(e) {
    var el = e.target; if (!el.hasAttribute || !el.hasAttribute('data-lk') || !APP.gm) return;
    if (e.type === 'input' && (el.type === 'checkbox' || el.tagName === 'SELECT')) return;
    var t = el.getAttribute('data-t'), v;
    if (t === 'bool') v = !!el.checked;
    else if (t === 'num') { v = el.value === '' ? 0 : Number(el.value); if (!isFinite(v)) v = 0; }
    else if (t === 'numv') { v = el.value === '' ? null : Number(el.value); if (v !== null && !isFinite(v)) v = null; }
    else v = el.value;
    var o = {}; o[el.getAttribute('data-lk')] = v; gravar(o);
  }
  document.addEventListener('input', campoLoja);
  document.addEventListener('change', campoLoja);

  A['loja-abrir'] = function (v) { if (!APP.gm) return; gravar({ aberta: v === '1' }, true); APP.toast(v === '1' ? 'Loja aberta: os jogadores já compram.' : 'Loja fechada.'); };
  function pjs() { var E = APP.estado; return Object.keys(E.fichas).filter(function (id) { return E.fichas[id].tipo === 'pj'; }).sort(function (a, b) { return String(APP.nome(E.fichas[a], a)).localeCompare(String(APP.nome(E.fichas[b], b))); }); }
  function mestreHtml() {
    var Rs = rasc(), S = salarios(), G = grausLoja();
    var html = U.cartao('店', 'Loja aberta ou fechada', '<p class="nota">Aberta: quem joga compra na hora, o dinheiro sai da ficha e o item vai pra Bolsa. Fechada: só olha.</p>' +
      '<div class="seg lj-ab"><button class="seg-b' + (aberta() ? ' on' : '') + '" data-a="loja-abrir" data-v="1">Aberta</button><button class="seg-b' + (aberta() ? '' : ' on') + '" data-a="loja-abrir" data-v="0">Fechada</button></div>');
    /* dinheiro dos jogadores e salário */
    var l = pjs().map(function (id) {
      var f = APP.ficha(id), c = APP.c(id), sal = n(S[c.grau.id]);
      return '<li data-key="d' + h(id) + '"><div><b>' + h(APP.nome(f, id)) + '</b><small>' + h(c.grau.nome) + ' · salário ' + h(ie(sal)) + '</small></div>' +
        '<b class="lj-d">' + h(ie(f.d.dinheiro)) + '</b>' +
        '<input class="in lj-q" type="number" inputmode="numeric" min="0" data-lr="din-' + h(id) + '" value="' + h(Rs['din-' + id] || '') + '" placeholder="¥" aria-label="Quanto">' +
        '<button class="bt mini" data-a="loja-din" data-v="' + h(id) + '" data-n="1" aria-label="Dar">+</button><button class="bt mini menos" data-a="loja-din" data-v="' + h(id) + '" data-n="-1" aria-label="Tirar">−</button></li>';
    }).join('');
    html += U.cartao('円', 'Dinheiro dos jogadores', (l ? '<ul class="lj-dins">' + l + '</ul>' : '<p class="nota">Nenhuma ficha de jogador.</p>') +
      (l ? '<button class="bt pri" data-a="loja-salario">Pagar o salário do mês pra todos</button>' : '') +
      '<details class="lj-sal"><summary>Salário por grau</summary><div class="grade2">' + D.GRAUS.map(function (x) { return campoL(x.nome, 'salarios.' + x.id, n(S[x.id]), { num: true, min: 0 }); }).join('') + '</div></details>');
    /* arma amaldiçoada à venda */
    html += U.cartao('呪', 'Arma amaldiçoada na loja', '<p class="nota">Toda arma pode sair amaldiçoada. Ligue os graus que a loja vende e quanto cada um soma no preço. Quem joga só compra até 1 grau acima do dele.</p>' +
      '<ul class="lj-gr">' + D.AMALD.map(function (x) {
        return '<li data-key="g' + x.id + '">' + chkL(h(x.nome) + (x.dado ? ' <small>+' + x.dado + '</small>' : x.habilidade ? ' <small>habilidade</small>' : ' <small>fere maldição</small>'), 'graus.' + x.id + '.on', G[x.id].on) +
          campoL('+¥', 'graus.' + x.id + '.mais', n(G[x.id].mais), { num: true, min: 0, cls: 'curto' }) + '</li>';
      }).join('') + '</ul>');
    html += catalogoMestre();
    return html;
  }
  A['loja-din'] = function (id, sinal) {
    var f = APP.ficha(id), Rs = rasc(), q = Math.round(n(Rs['din-' + id])); if (!f || !APP.gm) return;
    if (q <= 0) { APP.toast('Escreva quanto.'); return; }
    var novo = Math.max(0, n(f.d.dinheiro) + (Number(sinal) < 0 ? -q : q));
    APP.mexer(id, { 'd.dinheiro': novo }); APP.enviar(id);
    Rs['din-' + id] = '';
    APP.toast(APP.nome(f, id) + ': ' + ie(novo) + '.');
  };
  A['loja-salario'] = function () {
    var S = salarios(), l = pjs().map(function (id) { var c = APP.c(id); return APP.nome(APP.ficha(id), id) + ': +' + ie(n(S[c.grau.id])); });
    APP.abrir({ tipo: 'confirmar', titulo: 'Pagar o salário do mês?', texto: l.join(' · '), acao: 'loja-salario-ok', v: '1', botao: 'Pagar' });
  };
  A['loja-salario-ok'] = function () {
    APP.estado.folha = null;
    var S = salarios();
    pjs().forEach(function (id) {
      var f = APP.ficha(id), c = APP.c(id), q = n(S[c.grau.id]); if (!q) return;
      APP.mexer(id, { 'd.dinheiro': n(f.d.dinheiro) + q }); APP.enviar(id);
    });
    APP.toast('Salário pago.');
  };

  /* catálogo do mestre: filtro por categoria, um item aberto por vez */
  var CATS_OPS = I.cats.map(function (c) { return [c.id, c.nome]; });
  var GRAU_OPS = [['', 'Comum']].concat(D.AMALD.map(function (x) { return [x.id, x.nome]; }));
  function catalogoMestre() {
    var E = APP.estado, cat = catalogo(), at = catAtual(), todos = Object.keys(cat).map(function (k) { return cat[k]; });
    var vivos = todos.filter(function (it) { return !it.apagado; }), apagados = todos.filter(function (it) { return it.apagado && BASE[it.id]; });
    var l = vivos.filter(function (it) { return it.cat === at; }).sort(ordem);
    var html = '<p class="nota">Toque num item pra mudar preço, estoque, dano e melhorias. "À venda" desligado tira da loja sem apagar. Item novo começa fora da loja.</p>' +
      '<div class="linha bts"><button class="bt pri" data-a="loja-novo">+ Item novo</button>' + (apagados.length ? '<button class="bt fan" data-a="loja-voltar">Voltar ' + apagados.length + ' do livro apagados</button>' : '') + '</div>' +
      cats(function (cid) { return vivos.filter(function (it) { return it.cat === cid; }).length; }) +
      '<ul class="lj-cat">' + l.map(function (it) {
        var ab = E.lojaEd === it.id;
        return '<li class="' + (ab ? 'ab' : '') + (visivel(it) ? '' : ' fora') + '" data-key="c' + h(it.id) + '">' +
          '<button class="lj-cat-b" data-a="loja-ed" data-v="' + h(it.id) + '" aria-expanded="' + ab + '"><b>' + h(it.nome || 'Sem nome') + '</b>' +
          '<small>' + h(ie(it.preco)) + (typeof it.estoque === 'number' ? ' · estoque ' + it.estoque : '') + (visivel(it) ? '' : ' · fora da loja') + (it.grau ? ' · ' + (grau(it.grau) || {}).nome : '') + '</small></button>' +
          (ab ? editor(it) : '') + '</li>';
      }).join('') + '</ul>';
    return U.cartao('具', 'Catálogo', html);
  }
  function editor(it) {
    var p = 'itens.' + it.id + '.', fs = APP.estado.fichas;
    var mel = R.lista(it.melh).sort(ordem).map(function (m) {
      var q = p + 'melh.' + m.id + '.';
      return '<div class="item curto" data-key="em' + h(m.id) + '"><div class="grade2">' + campoL('Melhoria', q + 'nome', m.nome) + campoL('Preço (¥)', q + 'preco', n(m.preco), { num: true, min: 0 }) + '</div>' +
        campoL('O que faz', q + 'efeito', m.efeito) +
        '<div class="grade2">' + campoL('Dano a mais', q + 'dano', m.dano || '', { ph: 'ex.: +2 ou +1d4' }) + campoL('Acerto a mais', q + 'atk', n(m.atk), { num: true }) + '</div>' +
        '<button class="bt perigo mini" data-a="loja-mel-apagar" data-v="' + h(it.id + '|' + m.id) + '">Apagar melhoria</button></div>';
    }).join('');
    var dar = Object.keys(fs).sort(function (a, b) { return String(APP.nome(fs[a], a)).localeCompare(String(APP.nome(fs[b], b))); }).map(function (id) {
      return '<option value="' + h(id) + '">' + h(APP.nome(fs[id], id)) + '</option>';
    }).join('');
    return '<div class="lj-ed">' +
      '<div class="linha">' + chkL('À venda na loja', p + 'on', it.on !== false) + '</div>' +
      '<div class="grade2">' + campoL('Nome', p + 'nome', it.nome) + selL('Categoria', p + 'cat', it.cat, CATS_OPS) + '</div>' +
      '<div class="grade2">' + campoL('Preço (¥)', p + 'preco', n(it.preco), { num: true, min: 0 }) + campoL('Estoque', p + 'estoque', typeof it.estoque === 'number' ? it.estoque : '', { num: true, min: 0, vazio: true, ph: 'sem limite' }) + '</div>' +
      '<div class="grade2">' + campoL('Dano', p + 'dado', it.dado || '', { ph: 'vazio = não é arma' }) + campoL('Alcance (m, 0 = corpo a corpo)', p + 'alcance', n(it.alcance), { num: true, min: 0 }) + '</div>' +
      '<div class="grade2">' + campoL('Espaço', p + 'espaco', R.espacoDe(it), { num: true, min: 0 }) + selL('Já vem amaldiçoada', p + 'grau', it.grau || '', GRAU_OPS) + '</div>' +
      '<div class="linha">' + chkL('Pesada', p + 'pesada', it.pesada) + chkL('Arma branca (soma Físico)', p + 'branca', it.branca) + chkL('Vende versão amaldiçoada', p + 'amald', it.amald) + '</div>' +
      areaL('Detalhes', p + 'texto', it.texto) +
      '<p class="nota mini">' + h(infos(it, '')) + '</p>' +
      '<h3 class="sub">Melhorias</h3>' + mel + '<button class="bt fan mini" data-a="loja-mel-nova" data-v="' + h(it.id) + '">+ Melhoria</button>' +
      '<div class="linha lj-dar"><select class="in" id="lj-dar" aria-label="Dar pra quem">' + dar + '</select><button class="bt" data-a="loja-dar" data-v="' + h(it.id) + '">Dar de graça</button></div>' +
      '<div class="linha"><button class="bt perigo mini" data-a="loja-apagar" data-v="' + h(it.id) + '">Apagar item</button></div></div>';
  }
  A['loja-ed'] = function (id) { APP.estado.lojaEd = APP.estado.lojaEd === id ? '' : id; APP.render(); };
  A['loja-novo'] = function () {
    if (!APP.gm) return;
    var id = 'm' + R.novoId(), at = catAtual(), o = {};
    o['itens.' + id] = { nome: 'Item novo', cat: at, dado: '', alcance: 0, espaco: 1, preco: 0, on: false, amald: at === 'leve' || at === 'media' || at === 'pesada' || at === 'fogo', branca: at !== 'fogo', pesada: at === 'pesada', texto: '', o: 9000 + Math.round(Date.now() / 1000) % 100000 };
    gravar(o, true);
    APP.estado.lojaEd = id;
  };
  A['loja-apagar'] = function (id) {
    var it = catalogo()[id]; if (!it) return;
    APP.abrir({ tipo: 'confirmar', titulo: 'Apagar ' + (it.nome || 'o item') + '?', texto: BASE[id] ? 'Sai do catálogo. Dá pra voltar os do livro depois.' : 'Sai do catálogo de vez. Quem já comprou continua com ele.', acao: 'loja-apagar-ok', v: id, botao: 'Apagar' });
  };
  A['loja-apagar-ok'] = function (id) {
    APP.estado.folha = null; var o = {};
    if (BASE[id]) o['itens.' + id + '.apagado'] = true; else o['itens.' + id] = null;
    APP.estado.lojaEd = ''; gravar(o, true);
  };
  A['loja-voltar'] = function () {
    var cat = catalogo(), o = {};
    Object.keys(cat).forEach(function (id) { if (cat[id].apagado && BASE[id]) o['itens.' + id + '.apagado'] = null; });
    gravar(o, true);
  };
  A['loja-mel-nova'] = function (id) { var o = {}; o['itens.' + id + '.melh.m' + R.novoId()] = { nome: 'Melhoria', efeito: '', preco: 1000, o: 100 + Math.round(Date.now() / 1000) % 100000 }; gravar(o, true); };
  A['loja-mel-apagar'] = function (v) {
    var p = String(v).split('|'), o = {}, b = BASE[p[0]];
    if (b && b.melh && b.melh[p[1]]) o['itens.' + p[0] + '.melh.' + p[1] + '.apagado'] = true; else o['itens.' + p[0] + '.melh.' + p[1]] = null;
    gravar(o, true);
  };
  A['loja-dar'] = function (id) {
    var it = catalogo()[id], sel = document.getElementById('lj-dar'), fid = sel && sel.value, f = APP.ficha(fid); if (!it || !f || !APP.gm) return;
    var o = {}; o['d.equip.' + R.novoId()] = itemEquip(it, '');
    APP.mexer(fid, o); APP.enviar(fid);
    APP.toast(it.nome + ' foi pra Bolsa de ' + APP.nome(f, fid) + '.');
  };

  /* cartão na tela Mesa */
  APP.lojaMesaHtml = function () {
    return U.cartao('店', 'Loja', '<div class="seg lj-ab"><button class="seg-b' + (aberta() ? ' on' : '') + '" data-a="loja-abrir" data-v="1">Aberta</button><button class="seg-b' + (aberta() ? '' : ' on') + '" data-a="loja-abrir" data-v="0">Fechada</button></div>' +
      '<div class="linha bts"><a class="bt fan" href="#/loja/mestre">Catálogo, dinheiro e salário</a><a class="bt fan" href="#/loja">Ver a loja</a></div>');
  };
})(window);
