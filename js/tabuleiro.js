/* Mapa da mesa: fundo de um molde (moldes.js) ou foto do mestre, grade e peças com a foto do personagem.
   Um dedo arrasta a sua peça (o mestre arrasta todas) ou o mapa; dois dedos dão zoom; roda do mouse também.
   Ao soltar, a peça encaixa no quadrado e a nova posição vai pro banco. Durante o arrasto a tela não é redesenhada:
   o estado fica em APP.arrasto e a peça é movida direto no DOM.
   Mapas salvos: o mestre prepara outros mapas (APP.prep) sem os jogadores verem; cada um guarda fundo, névoa, peças e objetos.
   Névoa: quadrados escondidos (string de '0' e '1' em nevoa), o mestre pinta com o dedo.
   Duas peças não ficam no mesmo quadrado: ao soltar, a peça cai no livre mais perto (objeto não ocupa lugar). Se mesmo assim
   ficarem juntas, aparecem menores e lado a lado (JUNTO). Velocidade: o molde em SVG vira bitmap uma vez, a vista e o arrasto
   andam no requestAnimationFrame, e o --z (tamanho dos nomes) só muda quando o zoom muda bastante. */
(function (g) {
  'use strict';
  var APP = g.APP, A = APP.acoes, h = APP.h, U = APP.ui, M = g.MOLDES, O = g.OBJETOS, C = M.C;
  var Z_MIN = 0.15, Z_MAX = 2.5;
  APP.vista = null; APP.sel = null; APP.arrasto = null; APP.prep = null; APP.nevoaModo = null;

  /* ---------- de onde vêm as peças: o mapa da mesa (tokens) ou o que o mestre está preparando (guardadas) ---------- */
  function prep() {
    var p = APP.prep, E = APP.estado;
    return APP.gm && p && E.cenas && E.cenas[p] && p !== (E.mapa || {}).cena ? p : null;
  }
  APP.preparando = prep;
  function T() {
    var p = prep(); if (!p) return APP.estado.tokens || {};
    var G = APP.estado.guardadas || {}, o = {};
    Object.keys(G).forEach(function (k) { if (G[k].cena === p) o[k] = G[k]; });
    return o;
  }
  var B = {
    mapa: function (c) { var p = prep(); return p ? APP.banco.cena(p, c) : APP.banco.mapa(c); },
    fundo: function (f) { var p = prep(); return p ? APP.banco.cenaFundo(p, f) : APP.banco.fundo(f); },
    criar: function (doc) { var p = prep(); return p ? APP.banco.criarGuardada(Object.assign({ cena: p }, doc)) : APP.banco.criarToken(doc); },
    peca: function (id, c) { return prep() ? APP.banco.guardada(id, c) : APP.banco.token(id, c); },
    tirar: function (id) { return prep() ? APP.banco.apagarGuardada(id) : APP.banco.apagarToken(id); }
  };
  /* muda a configuração do mapa que está na tela (na hora, aqui) e manda pro banco */
  function mudarMapa(o) {
    var p = prep(), E = APP.estado;
    if (p) { E.cenas = Object.assign({}, E.cenas); E.cenas[p] = Object.assign({}, E.cenas[p], o); }
    else E.mapa = Object.assign({}, E.mapa, o);
    Object.keys(o).forEach(function (k) { if (o[k] === null) { if (p) delete E.cenas[p][k]; else delete E.mapa[k]; } });
    APP.render();
    return B.mapa(o).catch(erro);
  }
  var fundosPrep = {};
  function fundoDe(p) {
    if (!p) return APP.estado.fundo;
    if (fundosPrep[p] === undefined && APP.banco) {
      fundosPrep[p] = null;
      APP.banco.lerCenaFundo(p).then(function (f) { fundosPrep[p] = f || null; APP.render(); }, function () { });
    }
    return fundosPrep[p];
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function uid() { return APP.estado.user ? APP.estado.user.uid : ''; }
  function podeMover(t) { return !!t && (APP.gm || t.dono === uid()); }
  /* condição que trava o movimento (Imobilizado, Agarrado, Desmaiado): pela ficha, ou pela peça se não dá pra ler a ficha */
  function travada(t) {
    if (!t || t.tipo === 'obj') return false;
    var f = t.ficha && APP.ficha(t.ficha);
    return f ? g.REGRAS.travas(f.d).mover : t.preso === true;
  }
  /* quantas vezes está preso (duas correntes = 2) */
  function presoN(t) {
    var f = t.ficha && APP.ficha(t.ficha), x = f ? f.d.condT || {} : t.cond || {}, m = 0;
    Object.keys(x).forEach(function (k) { if (x[k] && Number(x[k].n) > m && (!f || (f.d.cond && f.d.cond[k]))) m = Number(x[k].n); });
    return m;
  }
  function tam(t) { return clamp(Math.round(t.tam || 1), 1, 4); }
  function assinatura(s) { s = s || ''; return s.length + ':' + s.slice(-24); }
  function erro(e) {
    var c = e && (e.code || e.message) || 'erro';
    APP.toast(c === 'permission-denied' ? 'Não salvou: o Firebase não deixou. Cole as regras novas no console (Firestore, Regras, Publicar) e recarregue.' : 'Não salvou: ' + c);
  }

  /* ---------- fundo ---------- */
  var fundoCache = { src: '', url: '' };
  function fundoURL(src) {
    if (fundoCache.src === src) return fundoCache.url;
    if (fundoCache.url) URL.revokeObjectURL(fundoCache.url);
    var b = atob(src.split(',')[1]), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    fundoCache = { src: src, url: URL.createObjectURL(new Blob([u], { type: 'image/jpeg' })) };
    return fundoCache.url;
  }
  /* o molde é SVG com desfoque, pesado de redesenhar no celular: vira uma imagem comum uma vez só e troca quando fica pronta */
  var bitmaps = {};
  function fundoMolde(mo) {
    var svg = M.url(mo.id), b = bitmaps[mo.id];
    if (b) return b === 1 ? svg : b;
    bitmaps[mo.id] = 1;
    var W = mo.w * C, H = mo.h * C, s = clamp(Math.sqrt(8e6 / (W * H)), 1, 1.5), im = new Image();
    im.onload = function () {
      setTimeout(function () {
        try {
          var cv = document.createElement('canvas'); cv.width = Math.round(W * s); cv.height = Math.round(H * s);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          cv.toBlob(function (bl) {
            if (!bl) return;
            var u = URL.createObjectURL(bl), pronto = function () { bitmaps[mo.id] = u; APP.render(); }, i2 = new Image();
            i2.src = u; (i2.decode ? i2.decode() : Promise.resolve()).then(pronto, pronto);
          }, 'image/jpeg', .9);
        } catch (e) { /* fica o SVG */ }
      }, 80);
    };
    im.src = svg;
    return svg;
  }
  APP.mapaAtual = function () {
    var p = prep(), E = APP.estado, m = (p ? E.cenas[p] : E.mapa) || {}, f = fundoDe(p), r;
    var base = { grade: m.grade !== false, quad: Number(m.quad) > 0 ? Number(m.quad) : 2, cena: p || m.cena || '' };
    if (m.molde === 'proprio' && f && APP.img(f.img)) {
      r = Object.assign(base, { molde: 'proprio', nome: 'Fundo próprio', w: clamp(Math.round(m.w || 24), 4, 80), h: clamp(Math.round(m.h || 18), 4, 80), url: fundoURL(f.img) });
    } else {
      var mo = M.por(m.molde) || M.lista[0];
      r = Object.assign(base, { molde: mo.id, nome: mo.nome, w: mo.w, h: mo.h, url: fundoMolde(mo) });
    }
    var nv = APP.nevoaTemp !== null && APP.nevoaTemp !== undefined ? APP.nevoaTemp : m.nevoa;
    r.nevoa = typeof nv === 'string' && nv.length === r.w * r.h && nv.indexOf('1') >= 0 ? nv : '';
    return r;
  };

  /* ---------- vista (posição e zoom) ---------- */
  function tela() {
    var el = document.querySelector('.tab');
    return el ? el.getBoundingClientRect() : { left: 0, top: 52, width: innerWidth, height: innerHeight - 52 };
  }
  function tf(v) { return 'translate3d(' + v.x.toFixed(1) + 'px,' + v.y.toFixed(1) + 'px,0) scale(' + v.z.toFixed(4) + ')'; }
  function vistaInicial(m) {
    var s = tela(), W = m.w * C, H = m.h * C;
    var z = clamp(Math.max(Math.min(s.width / W, s.height / H), .6), Z_MIN, 1);
    var meu = lista().filter(function (o) { return o.t.dono === uid(); })[0];
    if (meu) {
      z = Math.max(z, .75);
      var cx = (meu.t.x + tam(meu.t) / 2) * C, cy = (meu.t.y + tam(meu.t) / 2) * C;
      return { x: s.width / 2 - cx * z, y: s.height / 2 - cy * z, z: z };
    }
    return { x: (s.width - W * z) / 2, y: (s.height - H * z) / 2, z: z };
  }
  /* --z refaz o estilo de todos os nomes: durante a pinça só muda quando o zoom anda 12% (e no fim, certinho) */
  var zFeito = 0, pedido = 0, vistaSuja = false;
  function aplicarVista(final) {
    var mu = document.querySelector('.tab-mundo'), z = APP.vista && APP.vista.z; if (!mu || !z) return;
    mu.style.transform = tf(APP.vista);
    if (final || !zFeito || Math.abs(z / zFeito - 1) > .12) { mu.style.setProperty('--z', z.toFixed(4)); zFeito = z; }
  }
  /* o dedo manda mais eventos que a tela desenha: junta tudo num quadro só */
  function pedirQuadro(vista) {
    if (vista) vistaSuja = true;
    if (pedido) return;
    pedido = requestAnimationFrame(function () {
      pedido = 0;
      if (vistaSuja) { vistaSuja = false; aplicarVista(); }
      moverPeca();
    });
  }
  function zoomEm(cx, cy, k, final) {
    var v = APP.vista, r = tela(), z = clamp(v.z * k, Z_MIN, Z_MAX);
    var wx = (cx - r.left - v.x) / v.z, wy = (cy - r.top - v.y) / v.z;
    APP.vista = { x: cx - r.left - wx * z, y: cy - r.top - wy * z, z: z };
    if (final) aplicarVista(true); else pedirQuadro(true);
  }

  /* ---------- peças ---------- */
  function lista() {
    var P = T();
    return Object.keys(P).map(function (id) { return { id: id, t: P[id] }; }).sort(function (a, b) { return (a.t.em || 0) - (b.t.em || 0); });
  }
  /* névoa: a peça está num quadrado escondido? (pelo quadrado do meio dela) */
  function casa(t, m) { var n = tam(t); return { x: clamp(Math.round(t.x) || 0, 0, m.w - n), y: clamp(Math.round(t.y) || 0, 0, m.h - n) }; }
  function naNevoa(t, m) {
    if (!m.nevoa) return false;
    var n = tam(t), c = casa(t, m);
    return m.nevoa.charAt((c.y + Math.floor(n / 2)) * m.w + c.x + Math.floor(n / 2)) === '1';
  }
  APP.naNevoa = function (t) { return naNevoa(t, APP.mapaAtual()); };
  /* o jogador não vê o que está na névoa (só as peças dele) */
  function aparece(t, m) { return APP.gm || (!t.oculto && ((podeMover(t) && !APP.visaoJog) || !naNevoa(t, m))); }
  function nomeDe(t) { var f = t.ficha && APP.ficha(t.ficha); return f ? APP.nome(f, t.ficha) : (t.nome || (t.tipo === 'obj' && O.por(t.obj) ? O.por(t.obj).nome : 'Peça')); }
  function lugar(id, t, m) {
    var a = APP.arrasto; if (a && a.id === id) return a.px;
    var c = casa(t, m), j = JUNTO[id];
    return { x: c.x * C + (j ? j.dx : 0), y: c.y * C + (j ? j.dy : 0) };
  }
  /* livre: quadrado onde cabe a peça sem bater em outra (objeto não ocupa; com todos, ocupa) */
  function perto(fx, fy, n, exceto, todos, m) {
    var oc = lista().filter(function (o) { return o.id !== exceto && (todos || o.t.tipo !== 'obj') && aparece(o.t, m); })
      .map(function (o) { var c = casa(o.t, m); return { x: c.x, y: c.y, n: tam(o.t) }; });
    var bx = clamp(Math.round(fx), 0, m.w - n), by = clamp(Math.round(fy), 0, m.h - n);
    function cabe(x, y) { return !oc.some(function (o) { return x < o.x + o.n && o.x < x + n && y < o.y + o.n && o.y < y + n; }); }
    for (var r = 0; r < 10; r++) {
      var melhor = null, md = Infinity;
      for (var dx = -r; dx <= r; dx++) for (var dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        var x = bx + dx, y = by + dy, d = (x - fx) * (x - fx) + (y - fy) * (y - fy);
        if (x < 0 || y < 0 || x > m.w - n || y > m.h - n || d >= md || !cabe(x, y)) continue;
        md = d; melhor = { x: x, y: y };
      }
      if (melhor) return melhor;
    }
    return { x: bx, y: by };
  }
  /* peças que ainda assim ficaram no mesmo lugar: menores e lado a lado, cada uma dá pra tocar e arrastar */
  var JUNTO = {};
  function juntar(pecas, m) {
    JUNTO = {};
    var a = APP.arrasto, L = pecas.filter(function (o) { return o.t.tipo !== 'obj' && !(a && a.id === o.id); });
    var R = L.map(function (o) { var c = casa(o.t, m); return { x: c.x, y: c.y, n: tam(o.t) }; }), pai = L.map(function (o, i) { return i; });
    function raiz(i) { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; }
    for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
      var p = R[i], q = R[j];
      if (p.x < q.x + q.n && q.x < p.x + p.n && p.y < q.y + q.n && q.y < p.y + p.n) pai[raiz(i)] = raiz(j);
    }
    var grupos = {};
    L.forEach(function (o, i) { (grupos[raiz(i)] = grupos[raiz(i)] || []).push(i); });
    Object.keys(grupos).forEach(function (k) {
      var g = grupos[k], n = g.length; if (n < 2) return;
      g.forEach(function (i, q) {
        var lado = R[i].n * C, ang = n === 2 ? (q ? 0 : Math.PI) : -Math.PI / 2 + q * 2 * Math.PI / n, raio = lado * (n === 2 ? .27 : .3);
        JUNTO[L[i].id] = { dx: Math.round(Math.cos(ang) * raio), dy: Math.round(Math.sin(ang) * raio), s: n === 2 ? .66 : n === 3 ? .58 : .5 };
      });
    });
  }
  function onde(id, p) { var j = JUNTO[id]; return 'transform:translate3d(' + p.x + 'px,' + p.y + 'px,0)' + (j && !(APP.arrasto && APP.arrasto.id === id) ? ' scale(' + j.s + ')' : ''); }
  function peca(id, t, m) {
    if (t.tipo === 'obj') return objeto(id, t, m);
    var n = tam(t), lado = n * C, f = t.ficha ? APP.ficha(t.ficha) : null, c = f && APP.pode(f) ? APP.c(t.ficha) : null;
    var nome = nomeDe(t), foto = APP.img(t.foto), p = lugar(id, t, m), barra = '', sh = t.fsh ? APP.shDe(id) : null;
    if (c && !c.semPV) barra = '<i class="tk-pv"><i style="transform:scaleX(' + (c.pv > 0 ? clamp(c.atual.pv / c.pv, 0, 1) : 0).toFixed(3) + ')"></i></i>';
    else if (sh) barra = '<i class="tk-pv"><i style="transform:scaleX(' + (sh.sc.pv > 0 ? clamp(sh.sc.atual.pv / sh.sc.pv, 0, 1) : 0).toFixed(3) + ')"></i></i>';
    var cls = 'tk tk-' + (t.tipo === 'npc' || t.tipo === 'pj' ? t.tipo : 'peca') + (t.fsh ? ' tk-sh' : '') + (APP.sel === id ? ' sel' : '') + (t.oculto ? ' oculto' : '') + (travada(t) ? ' presa' : '') +
      (podeMover(t) ? ' meu' : '') + miraCls(id) + (APP.arrasto && APP.arrasto.id === id ? ' arr' : '') + (c && !c.semPV && c.atual.pv <= 0 ? ' caido' : '') + (levou(id) ? ' levou' : '') + (JUNTO[id] ? ' junto' : '');
    return '<div class="' + cls + '" data-tk="' + h(id) + '" data-key="tk' + h(id) + '" style="width:' + lado + 'px;height:' + lado + 'px;' + onde(id, p) + '">' +
      '<div class="tk-f">' + (foto ? '<img src="' + foto + '" alt="" draggable="false">' : '<span>' + h(nome.trim().charAt(0).toUpperCase() || '?') + '</span>') + '</div>' +
      barra + (travada(t) ? '<i class="tk-preso" aria-label="Preso">縛' + (presoN(t) > 1 ? '<small>' + presoN(t) + '</small>' : '') + '</i>' : '') +
      (t.fsh ? '<i class="tk-shk" aria-label="Shikigami">式</i>' : '') + barAnel(t, lado) + '<b class="tk-n">' + h(nome) + '</b></div>';
  }
  /* anel da barreira em volta da peça de quem ergueu */
  function barAnel(t, lado) {
    var b = String(t.bar || '').split('|'), q = Number(b[1]) || 0; if (!q) return '';
    return '<i class="tk-bar bar-' + h(b[0]) + '" aria-hidden="true" style="width:' + (lado + 2 * q * C) + 'px;height:' + (lado + 2 * q * C) + 'px;left:' + (-q * C) + 'px;top:' + (-q * C) + 'px"></i>';
  }
  /* mira (mira.js): quem dá pra atingir acende, o resto apaga; em volta de quem age, o alcance */
  var MIRA = null;
  function miraCls(id) {
    if (!MIRA) return '';
    if (id === MIRA.tk) return ' mira-eu';
    var x = MIRA.por[id]; return x ? (x.ok ? ' mira-ok' : ' mira-nao') : ' mira-nao';
  }
  function miraAnel(m) {
    if (!MIRA || prep()) return '';
    var c = casa(MIRA.t, m), q = Math.min(MIRA.q, 60), nt = tam(MIRA.t);
    var x0 = Math.max(0, c.x - q), y0 = Math.max(0, c.y - q), x1 = Math.min(m.w, c.x + nt + q), y1 = Math.min(m.h, c.y + nt + q);
    return '<div class="mira-anel" style="width:' + (x1 - x0) * C + 'px;height:' + (y1 - y0) * C + 'px;transform:translate3d(' + x0 * C + 'px,' + y0 * C + 'px,0)"></div>';
  }
  /* objeto do mestre (corpo, sangue, item): só a arte, embaixo das peças; nome só pro mestre ou quando tocado */
  function objeto(id, t, m) {
    var n = tam(t), lado = n * C, p = lugar(id, t, m), rot = (Math.round((t.rot || 0) / 90) * 90) % 360;
    var cls = 'tk tk-obj' + (APP.sel === id ? ' sel' : '') + (t.oculto ? ' oculto' : '') + (podeMover(t) ? ' meu' : '') + (APP.arrasto && APP.arrasto.id === id ? ' arr' : '');
    return '<div class="' + cls + '" data-tk="' + h(id) + '" data-key="tk' + h(id) + '" style="width:' + lado + 'px;height:' + lado + 'px;' + onde(id, p) + '">' +
      '<img class="tk-oi" src="' + O.url(t.obj) + '" alt="" draggable="false"' + (rot ? ' style="transform:rotate(' + rot + 'deg)"' : '') + '>' +
      (APP.gm || APP.sel === id ? '<b class="tk-n">' + h(nomeDe(t)) + '</b>' : '') + '</div>';
  }
  /* névoa desenhada: um caminho só, juntando os quadrados de cada linha */
  function nevoaSvg(m) {
    var s = m.nevoa; if (!s) return '';
    var d = '';
    for (var y = 0; y < m.h; y++) {
      var x = 0;
      while (x < m.w) {
        if (s.charAt(y * m.w + x) !== '1') { x++; continue; }
        var x0 = x; while (x < m.w && s.charAt(y * m.w + x) === '1') x++;
        d += 'M' + x0 * C + ' ' + y * C + 'h' + (x - x0) * C + 'v' + C + 'h' + (x0 - x) * C + 'z';
      }
    }
    return '<svg class="tab-nevoa' + (APP.gm ? ' gm' : '') + '" width="' + m.w * C + '" height="' + m.h * C + '" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  /* efeito de uma rolagem no mapa (combate.js põe em APP.estado.fxMapa): rastro de quem fez até quem levou e a explosão no alvo */
  function levou(id) { return (APP.estado.fxMapa || []).some(function (x) { return x.para === id && x.ok && x.de !== id; }); }
  function centro(id, m) {
    var t = APP.estado.tokens[id]; if (!t || !aparece(t, m)) return null;
    var p = lugar(id, t, m), r = tam(t) * C / 2;
    return { x: p.x + r, y: p.y + r };
  }
  function fxMapa(m) {
    return (APP.estado.fxMapa || []).map(function (x) {
      var a = x.de && centro(x.de, m), b = x.para && centro(x.para, m), s = '', c = b || a;
      if (a && b && x.de !== x.para) {
        var dx = b.x - a.x, dy = b.y - a.y;
        s += '<i class="fxm-rastro" style="width:' + Math.round(Math.sqrt(dx * dx + dy * dy)) + 'px;transform:translate3d(' + a.x + 'px,' + a.y + 'px,0) rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + 'deg)"></i>';
      }
      if (c) s += '<div class="fxm-alvo' + (x.ok ? '' : ' errou') + '" style="transform:translate3d(' + c.x + 'px,' + c.y + 'px,0)"><i class="fxm-anel"></i><div class="pl-fx">' + APP.fxPart(10) + '</div></div>';
      return '<div class="fxm t-' + h(x.tema) + '" data-key="fx' + h(x.k) + '">' + s + '</div>';
    }).join('');
  }
  function encaixe(a, m) {
    var t = T()[a.id], n = t ? tam(t) : 1, fx = a.px.x / C, fy = a.px.y / C;
    if (!t || t.tipo === 'obj') return { x: clamp(Math.round(fx), 0, m.w - n), y: clamp(Math.round(fy), 0, m.h - n) };
    return perto(fx, fy, n, a.id, false, m);
  }
  /* ---------- deslocamento (livro): no combate, a peça com ficha anda até metade da Velocidade por rodada.
     Ação complementar: +2 m por ponto de Agilidade. Correr (ação completa): o dobro. Conta de onde ela estava no começo da rodada.
     O começo fica neste aparelho (APP.movIni), por peça: {r: rodada, x, y, modo: '' | 'comp' | 'correr', fx, fy}.
     fx/fy é onde a peça ficou no último arrasto daqui: se outro aparelho mudou ela de lugar (mestre, empurrão), o começo anda junto e isso não conta. */
  APP.movIni = {};
  function rodadaMesa() { var c = APP.estado.combate; return c && c.ordem && c.ordem.length ? Math.max(1, Math.round(Number(c.rodada) || 1)) : 0; }
  function movDe(id, t) {
    var rod = rodadaMesa(); if (!rod || !t || !t.ficha || t.tipo === 'obj') return null;
    var f = APP.ficha(t.ficha), c = f && APP.c(t.ficha); if (!c) return null;
    var m0 = APP.movIni[id], m = APP.mapaAtual(), cs = casa(t, m);
    if (!m0 || m0.r !== rod) m0 = { r: rod, x: cs.x, y: cs.y, modo: '', fx: cs.x, fy: cs.y };
    else if (!(APP.arrasto && APP.arrasto.id === id) && typeof m0.fx === 'number' && (cs.x !== m0.fx || cs.y !== m0.fy))
      m0 = { r: rod, x: m0.x + cs.x - m0.fx, y: m0.y + cs.y - m0.fy, modo: m0.modo, fx: cs.x, fy: cs.y };
    var vel = g.REGRAS.velAtual(f.d, c.vel), desl = Math.ceil(vel / 2), agi = Math.max(0, c.attr.agilidade);
    var lim = m0.modo === 'correr' ? desl * 2 : m0.modo === 'comp' ? desl + 2 * agi : desl;
    /* Dash (manobra): os metros que saíram no teste somam nesta rodada */
    var dsh = f.d.combate && f.d.combate.dash; if (dsh && Number(dsh.r) === rod) lim += Number(dsh.m) || 0;
    var andou = Math.round(Math.sqrt(Math.pow(cs.x - m0.x, 2) + Math.pow(cs.y - m0.y, 2)) * m.quad * 2) / 2;
    return { r: rod, x: m0.x, y: m0.y, modo: m0.modo, fx: m0.fx, fy: m0.fy, desl: desl, lim: lim, agi: agi, andou: andou, vel: vel };
  }
  function movFixar(id, t) { var mv = movDe(id, t); if (mv) APP.movIni[id] = { r: mv.r, x: mv.x, y: mv.y, modo: mv.modo, fx: mv.fx, fy: mv.fy }; return mv; }
  function metrosDe(mv, alvo, m) { return Math.round(Math.sqrt(Math.pow(alvo.x - mv.x, 2) + Math.pow(alvo.y - mv.y, 2)) * m.quad * 2) / 2; }
  function mt(v) { return String(v).replace('.', ','); }
  APP.movDe = movDe;
  /* régua do arrasto: linha de onde saiu, quadrado onde vai cair e a distância em metros (no combate, quanto pode andar) */
  function regua(m) {
    var a = APP.arrasto, t = a && T()[a.id]; if (!t) return '';
    var meio = tam(t) * C / 2, alvo = encaixe(a, m);
    var x1 = a.de.x * C + meio, y1 = a.de.y * C + meio, x2 = a.px.x + meio, y2 = a.px.y + meio;
    var q = Math.sqrt(Math.pow(alvo.x - a.de.x, 2) + Math.pow(alvo.y - a.de.y, 2)), metros = Math.round(q * m.quad * 2) / 2;
    var mv = movDe(a.id, t), usa = mv ? metrosDe(mv, alvo, m) : 0, passou = mv && usa > mv.lim;
    return '<svg class="tab-linha' + (passou ? ' longe' : '') + '" width="' + m.w * C + '" height="' + m.h * C + '" aria-hidden="true"><line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/></svg>' +
      '<div class="tk-alvo' + (passou ? ' longe' : '') + '" style="width:' + tam(t) * C + 'px;height:' + tam(t) * C + 'px;transform:translate3d(' + alvo.x * C + 'px,' + alvo.y * C + 'px,0)"></div>' +
      '<b class="tab-m' + (passou ? ' longe' : '') + '" style="transform:translate3d(' + x2 + 'px,' + (y2 - meio) + 'px,0)"><span>' + (mv ? mt(usa) + ' de ' + mt(mv.lim) + ' m' : mt(metros) + ' m') + '</span></b>';
  }
  function moverPeca() {
    var a = APP.arrasto; if (!a) return;
    var el = document.querySelector('.tk[data-tk="' + a.id.replace(/"/g, '') + '"]'), m = APP.mapaAtual();
    if (el) { el.style.transform = 'translate3d(' + a.px.x + 'px,' + a.px.y + 'px,0)'; el.classList.add('arr'); }
    var r = document.querySelector('.tab-r'); if (r) r.innerHTML = regua(m);
    if (!prep()) { var q = encaixe(a, m); vivo.quer = { id: a.id, x: q.x, y: q.y }; if (!vivo.t) mandarVivo(); }
  }
  /* enquanto arrasta, os outros já veem a peça andando: manda quando muda de quadrado, no máximo a cada 200 ms */
  var vivo = { id: null, x: null, y: null, t: 0, quer: null };
  function mandarVivo() {
    var q = vivo.quer, a = APP.arrasto;
    if (!q || !a || a.id !== q.id || (q.id === vivo.id && q.x === vivo.x && q.y === vivo.y)) return;
    vivo.id = q.id; vivo.x = q.x; vivo.y = q.y;
    APP.banco.token(q.id, { x: q.x, y: q.y }).catch(function () { });
    vivo.t = setTimeout(function () { vivo.t = 0; mandarVivo(); }, 200);
  }

  /* ---------- tela ---------- */
  APP.telas.mapa = function () {
    var m = APP.mapaAtual(), chave = m.cena + ':' + m.molde + ':' + m.w + 'x' + m.h, P = T(), pr = prep();
    if (!APP.vista || APP.vistaDe !== chave) { APP.vista = vistaInicial(m); APP.vistaDe = chave; }
    var v = APP.vista, W = m.w * C, H = m.h * C;
    if (APP.sel && (!P[APP.sel] || !aparece(P[APP.sel], m))) APP.sel = null;
    if (!APP.gm) APP.nevoaModo = null;
    var pecas = lista().filter(function (o) { return aparece(o.t, m); });
    juntar(pecas, m);
    MIRA = !pr && APP.miraInfo ? APP.miraInfo() : null;
    var dom = !pr && APP.domTemaHtml ? APP.domTemaHtml() : '';
    return '<div class="tab' + (pr ? ' preparo' : '') + (APP.nevoaModo ? ' pintando' : '') + (MIRA ? ' mirando' : '') + (dom ? ' dominio' : '') + '" data-key="tab">' + dom +
      '<div class="tab-mundo" style="width:' + W + 'px;height:' + H + 'px;transform:' + tf(v) + ';--z:' + v.z.toFixed(4) + '">' +
      '<img class="tab-fundo" src="' + m.url + '" alt="" draggable="false" width="' + W + '" height="' + H + '">' +
      (m.grade ? '<div class="tab-grade"></div>' : '') +
      nevoaSvg(m) + miraAnel(m) +
      '<div class="tab-r">' + regua(m) + '</div>' +
      pecas.filter(function (o) { return o.t.tipo === 'obj'; }).concat(pecas.filter(function (o) { return o.t.tipo !== 'obj'; }))
        .map(function (o) { return peca(o.id, o.t, m); }).join('') +
      '<div class="tab-fx">' + (pr ? '' : fxMapa(m)) + '</div></div>' +
      barra(m) + (pr ? avisoPreparo(pr) : !APP.nevoaModo && APP.iniMapaHtml ? APP.iniMapaHtml() : '') + (!pr && APP.domAvisoHtml ? APP.domAvisoHtml() : '') +
      (APP.nevoaModo ? barraNevoa() : MIRA ? APP.miraBarHtml() : painel(APP.sel && P[APP.sel])) + '</div>';
  };
  function barra(m) {
    return '<div class="tab-bar tab-ui">' +
      '<button class="bt mini pri" data-a="tab-pecas">+ Peça</button>' +
      (APP.gm ? '<button class="bt mini" data-a="tab-moldes">Mapas</button><button class="bt mini' + (APP.nevoaModo ? ' on' : '') + '" data-a="nevoa-modo" aria-pressed="' + !!APP.nevoaModo + '">Névoa</button>' : '') +
      '<span class="tab-nome">' + h(m.nome) + '</span>' +
      '<button class="bt mini tab-z" data-a="tab-zoom" data-v="-1" aria-label="Afastar" title="Afastar (tecla −)">−</button>' +
      '<button class="bt mini tab-z" data-a="tab-zoom" data-v="1" aria-label="Aproximar" title="Aproximar (tecla +)">+</button>' +
      '<button class="bt mini tab-z" data-a="tab-centro" aria-label="Centralizar" title="Centralizar (tecla 0)"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="10" r="2" fill="currentColor"/></svg></button></div>';
  }
  function movHtml(id, t, pode) {
    var mv = pode && !prep() && movDe(id, t); if (!mv) return '';
    var b = function (modo, txt) { return '<button class="bt mini' + (mv.modo === modo ? ' on' : '') + '" data-a="mov-modo" data-v="' + modo + '">' + txt + '</button>'; };
    return '<div class="tp-mov" data-key="mov' + h(id) + '"><p>Anda até <b>' + mt(mv.lim) + ' m</b> nesta rodada' + (mv.andou ? ' (já andou ' + mt(mv.andou) + ' m)' : '') +
      '. Deslocamento: metade da Velocidade ' + mv.vel + '.</p><div class="tp-mov-b">' + b('', 'Normal ' + mt(mv.desl) + ' m') +
      b('comp', 'Andar mais +' + 2 * mv.agi + ' m') + b('correr', 'Correr ' + mt(mv.desl * 2) + ' m') + '</div></div>';
  }
  A['mov-modo'] = function (modo) {
    var id = APP.sel, t = selecionada(); if (!podeMover(t)) return;
    var mv = movFixar(id, t); if (!mv) return;
    APP.movIni[id].modo = modo === 'comp' || modo === 'correr' ? modo : '';
    if (modo) APP.toast(modo === 'correr' ? 'Correr gasta a ação completa da vez.' : 'Andar mais gasta a ação complementar.');
    APP.render();
  };
  function painel(t) {
    if (!t) return '';
    var id = APP.sel, f = t.ficha ? APP.ficha(t.ficha) : null, c = f && APP.pode(f) ? APP.c(t.ficha) : null, pode = podeMover(t);
    /* no mapa só o PV tem botão; PEA e PE aparecem pra consulta (o resto fica na ficha) */
    var st = '', sh = t.fsh ? APP.shDe(id) : null;
    if (sh) {
      st = '<div class="tp-st"><span class="mc-r pv">PV</span><b>' + sh.sc.atual.pv + '<small>/' + sh.sc.pv + '</small></b>' +
        '<button class="bt mini menos" data-a="sh-st" data-v="' + h(sh.sid) + ':pv" data-n="-1" aria-label="PV menos 1">−</button>' +
        '<button class="bt mini" data-a="sh-st" data-v="' + h(sh.sid) + ':pv" data-n="1" aria-label="PV mais 1">+</button></div>' +
        '<p class="tp-resto"><span class="mc-r pe">PE</span> ' + sh.sc.atual.pe + '/' + sh.sc.pe + ' · Velocidade ' + sh.sc.vel + ' · shikigami de ' + h(APP.nome(sh.f, sh.fid)) + (sh.s.parcial ? ' (parcial)' : '') + '</p>';
    }
    if (c) {
      var r0 = c.semPV ? 'pea' : 'pv', resto = ['pv', 'pea', 'pe'].filter(function (r) { return r !== r0 && !(r === 'pv' && c.semPV); });
      st = '<div class="tp-st"><span class="mc-r ' + r0 + '">' + r0.toUpperCase() + '</span><b>' + c.atual[r0] + '<small>/' + c[r0] + '</small></b>' +
        '<button class="bt mini menos" data-a="st" data-v="' + r0 + '" data-n="-1" aria-label="' + r0.toUpperCase() + ' menos 1">−</button>' +
        '<button class="bt mini" data-a="st" data-v="' + r0 + '" data-n="1" aria-label="' + r0.toUpperCase() + ' mais 1">+</button></div>' +
        '<p class="tp-resto">' + resto.map(function (r) { return '<span class="mc-r ' + r + '">' + r.toUpperCase() + '</span> ' + c.atual[r] + '/' + c[r]; }).join(' · ') + '</p>';
    }
    var foto = t.tipo === 'obj' ? O.url(t.obj) : APP.img(t.foto), agir = prep() ? '' : APP.painelAgir ? APP.painelAgir(id, t) : APP.agirHtml ? APP.agirHtml(id, t) : '';
    return '<div class="tab-sel tab-ui' + (agir ? ' com-agir' : '') + '" data-key="tsel' + h(id) + '" role="region" aria-label="Peça selecionada">' +
      '<div class="tp-cab"><div class="tp-f' + (t.tipo === 'obj' ? ' obj' : '') + '">' + (foto ? '<img src="' + foto + '" alt="">' : '<span>' + h(nomeDe(t).charAt(0).toUpperCase()) + '</span>') + '</div>' +
      '<b>' + h(nomeDe(t)) + '</b>' + (t.oculto ? '<span class="tag">escondida</span>' : '') +
      '<button class="tp-x" data-a="tab-sel-x" aria-label="Fechar">×</button></div>' +
      (st ? '<div class="tp-sts" data-f="' + h(sh ? sh.fid : t.ficha) + '">' + st + '</div>' : '') +
      (travada(t) ? '<p class="trava">Preso: não sai do lugar' + (APP.gm ? ' (o mestre ainda pode arrastar)' : '') + '.</p>' : '') +
      (f && pode && APP.condHtml && APP.condHtml(t.ficha) ? '<div class="tp-cds" data-f="' + h(t.ficha) + '">' + APP.condHtml(t.ficha) + '</div>' : '') +
      (!t.ficha && t.tipo !== 'obj' && APP.pecaCondHtml ? APP.pecaCondHtml(id, t) : '') + movHtml(id, t, pode) +
      (!t.ficha && !t.fsh && t.tipo !== 'obj' && APP.gm ? '<p class="nota mini">Peça sem ficha: aceita condição, mas não tem PV. Pra ter PV, crie um NPC na Mesa e ponha a peça dele.</p>' : '') + agir +
      '<div class="tp-bts">' +
      (APP.gm && t.tipo === 'obj' ? '<input class="in mini" value="' + h(t.nome || '') + '" maxlength="40" placeholder="Nome (só você vê)" data-a-mudar="tk-nome" aria-label="Nome do objeto">' : '') +
      (pode ? '<button class="bt mini" data-a="tk-tam">Tamanho ' + tam(t) + '</button>' : '') +
      (pode && t.tipo === 'obj' ? '<button class="bt mini" data-a="tk-girar">Girar</button>' : '') +
      (pode && t.tipo !== 'obj' ? '<label class="bt mini arq">Foto<input type="file" accept="image/*" data-arquivo="tk-foto" hidden></label>' : '') +
      (APP.gm ? '<button class="bt mini" data-a="tk-oculto">' + (t.oculto ? 'Mostrar' : 'Esconder') + '</button>' : '') +
      (f ? '<a class="bt mini" href="#/f/' + h(t.ficha) + '">Ficha</a>' : sh ? '<a class="bt mini" href="#/f/' + h(sh.fid) + '/extras">Ficha</a>' : '') +
      (pode ? '<button class="bt mini perigo" data-a="tk-tirar">Tirar</button>' : '') +
      (!pode && !agir ? '<span class="nota mini">Só o dono ou o mestre mexe nesta peça.</span>' : '') +
      '</div></div>';
  }

  /* ---------- toque, arrasto e zoom ---------- */
  var P = {}, G = null;
  function pt(e) { return { x: e.clientX, y: e.clientY }; }
  function copia(v) { return { x: v.x, y: v.y, z: v.z }; }
  function dist(a, b) { return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)); }
  function meio(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function cancelarArrasto() { if (APP.arrasto) { APP.arrasto = null; APP.render(); } }
  /* debaixo do dedo pode ter mais de uma peça: pega a sua primeiro, depois a de cima (objeto só se não tiver peça) */
  function tocada(e) {
    var P = T(), ids = [], els = document.elementsFromPoint ? document.elementsFromPoint(e.clientX, e.clientY) : [e.target];
    els.forEach(function (el) {
      var k = el.closest && el.closest('.tk'), id = k && k.getAttribute('data-tk');
      if (id && P[id] && ids.indexOf(id) < 0) ids.push(id);
    });
    var pecas = ids.filter(function (id) { return P[id].tipo !== 'obj'; });
    return pecas.filter(function (id) { return podeMover(P[id]); })[0] || pecas[0] || ids[0] || null;
  }

  /* o mapa nunca rola: o foco num botão do painel (ou o teclado) podia empurrar a tela pro lado */
  document.addEventListener('scroll', function (e) {
    var t = e.target; if (t && t.classList && t.classList.contains('tab') && (t.scrollLeft || t.scrollTop)) { t.scrollLeft = 0; t.scrollTop = 0; }
  }, true);
  document.addEventListener('pointerdown', function (e) {
    var tab = e.target.closest && e.target.closest('.tab');
    if (!tab || e.target.closest('.tab-ui') || !APP.vista) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    P[e.pointerId] = pt(e);
    try { tab.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ }
    var ids = Object.keys(P);
    if (ids.length >= 2) {
      cancelarArrasto();
      if (G && G.tipo === 'nevoa') salvarNevoa();
      G = { tipo: 'pinca', d0: dist(P[ids[0]], P[ids[1]]) || 1, v0: copia(APP.vista), m0: meio(P[ids[0]], P[ids[1]]) };
      return;
    }
    if (APP.nevoaModo && APP.gm) { G = { tipo: 'nevoa', moveu: true }; pintar(e.clientX, e.clientY); return; }
    var id = tocada(e), t = id && T()[id], presa = t && podeMover(t) && !APP.gm && travada(t);
    G = { tipo: t && podeMover(t) && !presa ? 'peca' : 'pan', id: id, toque: t ? id : null, p0: pt(e), v0: copia(APP.vista), moveu: false, presa: presa };
    if (G.tipo === 'peca') { G.de = casa(t, APP.mapaAtual()); vivo.id = id; vivo.x = G.de.x; vivo.y = G.de.y; if (!prep()) movFixar(id, t); }
  });
  window.addEventListener('pointermove', function (e) {
    if (!P[e.pointerId] || !G) return;
    P[e.pointerId] = pt(e);
    if (G.tipo === 'pinca') {
      var ids = Object.keys(P); if (ids.length < 2) return;
      var a = P[ids[0]], b = P[ids[1]], m = meio(a, b), r = tela();
      var z = clamp(G.v0.z * dist(a, b) / G.d0, Z_MIN, Z_MAX);
      var wx = (G.m0.x - r.left - G.v0.x) / G.v0.z, wy = (G.m0.y - r.top - G.v0.y) / G.v0.z;
      APP.vista = { x: m.x - r.left - wx * z, y: m.y - r.top - wy * z, z: z };
      pedirQuadro(true); return;
    }
    if (G.tipo === 'nevoa') { pintar(e.clientX, e.clientY); return; }
    var dx = e.clientX - G.p0.x, dy = e.clientY - G.p0.y;
    if (!G.moveu && dx * dx + dy * dy < 49) return;
    if (!G.moveu && G.presa) APP.toast(nomeDe(T()[G.id] || {}) + ' está preso: não sai do lugar.');
    G.moveu = true;
    if (G.tipo === 'pan') { APP.vista = { x: G.v0.x + dx, y: G.v0.y + dy, z: G.v0.z }; pedirQuadro(true); return; }
    if (!T()[G.id]) { G = null; cancelarArrasto(); return; }
    APP.arrasto = { id: G.id, de: G.de, px: { x: G.de.x * C + dx / APP.vista.z, y: G.de.y * C + dy / APP.vista.z } };
    pedirQuadro();
  });
  function soltar(e) {
    if (!P[e.pointerId]) return;
    delete P[e.pointerId];
    if (!G) return;
    var restam = Object.keys(P);
    if (G.tipo === 'pinca') {
      aplicarVista(true);
      G = restam.length === 1 ? { tipo: 'pan', p0: P[restam[0]], v0: copia(APP.vista), moveu: true } : restam.length ? G : null;
      return;
    }
    if (restam.length) return;
    var g0 = G; G = null;
    if (g0.tipo === 'nevoa') { salvarNevoa(); return; }
    if (!g0.moveu) {
      if (APP.estado.mira && APP.miraToque && APP.miraToque(g0.toque)) { APP.render(); return; }
      APP.sel = g0.toque && APP.sel !== g0.toque ? g0.toque : null; APP.estado.agirAba = null; APP.render(); return;
    }
    if (g0.tipo !== 'peca' || !APP.arrasto) return;
    var a = APP.arrasto, alvo = encaixe(a, APP.mapaAtual()), t = T()[a.id];
    var mv = t && !prep() && movDe(a.id, t), usa = mv ? metrosDe(mv, alvo, APP.mapaAtual()) : 0;
    APP.arrasto = null; clearTimeout(vivo.t); vivo.t = 0;
    if (mv && usa > mv.lim) {
      var dica = mv.modo === 'correr' ? '' : ' No painel da peça: ' + (mv.modo ? '' : 'Andar mais (ação complementar, +' + 2 * mv.agi + ' m) ou ') + 'Correr (ação completa, ' + mt(mv.desl * 2) + ' m).';
      if (!APP.gm) {
        /* para no limite, na direção que arrastou (ou volta pra onde estava, se não couber) */
        var m1 = APP.mapaAtual(), k = mv.lim / usa, para = perto(mv.x + Math.trunc((alvo.x - mv.x) * k), mv.y + Math.trunc((alvo.y - mv.y) * k), tam(t), a.id, false, m1);
        alvo = para && metrosDe(mv, para, m1) <= mv.lim ? para : { x: a.de.x, y: a.de.y };
        APP.toast(nomeDe(t) + ' anda até ' + mt(mv.lim) + ' m nesta rodada: parou no limite.' + dica);
        if (alvo.x === a.de.x && alvo.y === a.de.y) { t.x = alvo.x; t.y = alvo.y; B.peca(a.id, { x: alvo.x, y: alvo.y }).catch(erro); movFim(a.id, alvo); APP.render(); return; }
      } else APP.toast(nomeDe(t) + ' passou do deslocamento: ' + mt(usa) + ' de ' + mt(mv.lim) + ' m (o mestre pode).');
    }
    if (t && (alvo.x !== t.x || alvo.y !== t.y)) {
      t.x = alvo.x; t.y = alvo.y;
      B.peca(a.id, { x: alvo.x, y: alvo.y }).catch(erro);
    }
    if (t) movFim(a.id, alvo);
    APP.render();
  }
  /* onde a peça ficou no arrasto daqui (o que mudar depois disso veio de fora e não conta como passo) */
  function movFim(id, alvo) { var m0 = APP.movIni[id]; if (m0) { m0.fx = alvo.x; m0.fy = alvo.y; } }
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);
  document.addEventListener('wheel', function (e) {
    var tab = e.target.closest && e.target.closest('.tab');
    if (!tab || e.target.closest('.tab-ui') || !APP.vista) return;
    e.preventDefault();
    zoomEm(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
    clearTimeout(tRoda); tRoda = setTimeout(function () { aplicarVista(true); }, 160);
  }, { passive: false });
  var tRoda = 0;

  /* ---------- ações ---------- */
  A['tab-zoom'] = function (v) { var r = tela(); zoomEm(r.left + r.width / 2, r.top + r.height / 2, Number(v) > 0 ? 1.25 : 0.8, true); };
  A['tab-centro'] = function () { APP.vista = vistaInicial(APP.mapaAtual()); aplicarVista(true); };
  A['tab-sel-x'] = function () { APP.sel = null; APP.render(); };
  A['tab-pecas'] = function () { APP.abrir({ tipo: 'pecas' }); };
  A['tab-moldes'] = function () { if (APP.gm) APP.abrir({ tipo: 'moldes' }); };
  function selecionada() { return APP.sel && T()[APP.sel]; }
  A['tk-tam'] = function () {
    var t = selecionada(); if (!podeMover(t)) return;
    var m = APP.mapaAtual(), n = tam(t) % 4 + 1, o = { tam: n }, q = t.tipo === 'obj' ? casa(Object.assign({}, t, o), m) : perto(t.x || 0, t.y || 0, n, APP.sel, false, m);
    if (q.x !== t.x) o.x = q.x;
    if (q.y !== t.y) o.y = q.y;
    Object.assign(t, o); APP.render();
    B.peca(APP.sel, o).catch(erro);
  };
  A['tk-oculto'] = function () {
    var t = selecionada(); if (!t || !APP.gm) return;
    t.oculto = !t.oculto; APP.render();
    B.peca(APP.sel, { oculto: t.oculto }).catch(erro);
    APP.toast(t.oculto ? 'Escondida: só você vê.' : 'Agora todo mundo vê.');
  };
  A['tk-tirar'] = function () {
    var id = APP.sel, t = selecionada(); if (!podeMover(t)) return;
    APP.sel = null; delete (prep() ? APP.estado.guardadas : APP.estado.tokens)[id]; APP.render();
    B.tirar(id).catch(erro);
  };
  A['tk-foto'] = function (arq) {
    var id = APP.sel, t = selecionada(); if (!arq || !podeMover(t)) return;
    var f = t.ficha && APP.ficha(t.ficha);
    Promise.all([APP.reduzirImg(arq, 160, true, .8), f && APP.pode(f) ? APP.reduzirFoto(arq) : null]).then(function (r) {
      var o = { foto: r[0].url }, sh = t.fsh && APP.shDe(id);
      if (r[1]) { APP.set(t.ficha, 'foto', r[1]); o.fotoDe = assinatura(r[1]); }
      /* peça de shikigami: a foto fica no shikigami (a peça acompanha) */
      if (sh) APP.set(sh.fid, 'shikigamis.' + sh.sid + '.foto', r[0].url);
      Object.assign(t, o); APP.render();
      return B.peca(id, o);
    }).catch(function (e) { APP.toast(e.message || 'Não consegui usar essa foto.'); });
  };

  /* lugar livre perto do meio da tela */
  function livre(n) {
    var m = APP.mapaAtual(), r = tela(), v = APP.vista || vistaInicial(m);
    return perto((r.width / 2 - v.x) / v.z / C - n / 2, (r.height / 2 - v.y) / v.z / C - n / 2, n, null, true, m);
  }
  function criar(doc) {
    var p = livre(doc.tam || 1);
    doc = Object.assign({ x: p.x, y: p.y, tam: 1, oculto: false, em: Date.now() }, doc);
    return B.criar(doc).then(function (id) {
      APP.estado.folha = null; APP.render();
      APP.toast(doc.tipo === 'obj' ? 'Objeto no mapa. Arraste pra mover e toque pra girar ou esconder.' : doc.foto ? 'Peça no mapa. Arraste pra mover.' : 'Peça no mapa. Toque nela e em Foto pra pôr a foto.');
    }, erro);
  }
  A['tk-ficha'] = function (fid) {
    var f = APP.ficha(fid); if (!f) return;
    var doc = {
      dono: f.tipo === 'pj' && f.dono ? f.dono : uid(), ficha: fid, nome: String(f.d.nome || 'Sem nome').slice(0, 40),
      foto: '', fotoDe: assinatura(f.d.foto), tipo: f.tipo === 'npc' ? 'npc' : 'pj'
    };
    Object.assign(doc, dtDe(f, fid));
    if (!APP.gm) doc.dono = uid();
    (APP.img(f.d.foto) ? APP.reduzirImg(f.d.foto, 160, true, .8).then(function (r) { return r.url; }, function () { return ''; }) : Promise.resolve(''))
      .then(function (foto) { doc.foto = foto; return criar(doc); });
  };
  /* ---------- shikigami no mapa: peça própria (tipo 'sh', ficha vazia) ligada à ficha de quem invocou (fsh) e ao shikigami (sh) ---------- */
  APP.shDe = function (tk) {
    var k = String(tk || '').replace(/^tk:/, ''), t = (APP.estado.tokens || {})[k]; if (!t || !t.fsh) return null;
    var f = APP.ficha(t.fsh), s = f && APP.pode(f) && f.d.shikigamis && f.d.shikigamis[t.sh]; if (!s) return null;
    return { tk: k, t: t, fid: t.fsh, sid: t.sh, f: f, s: s, sc: g.REGRAS.shikigami(s) };
  };
  APP.shPeca = function (fid, sid) {
    var T = APP.estado.tokens || {};
    return Object.keys(T).filter(function (k) { return T[k].fsh === fid && T[k].sh === sid; })[0] || null;
  };
  APP.shNoMapa = function (fid, sid, quieto, onde) {
    var f = APP.ficha(fid), s = f && f.d.shikigamis && f.d.shikigamis[sid]; if (!s || !APP.banco || APP.shPeca(fid, sid)) return;
    var m = APP.mapaAtual(), dono = APP.pecaDe(fid), p;
    if (onde) p = perto(onde.x, onde.y, 1, null, false, m);
    else if (dono) { var c0 = casa(dono.t, m); p = perto(c0.x + tam(dono.t), c0.y, 1, null, false, m); }
    else if (quieto) return;
    else p = perto(Math.floor(m.w / 2), Math.floor(m.h / 2), 1, null, false, m);
    var doc = { dono: f.tipo === 'pj' && f.dono ? f.dono : uid(), ficha: '', fsh: fid, sh: sid, nome: String(s.nome || 'Shikigami').slice(0, 40), foto: APP.img(s.foto), tipo: 'sh',
      x: p.x, y: p.y, tam: 1, oculto: false, em: Date.now(), dt: g.REGRAS.shikigami(s).vel, preso: false };
    if (!APP.gm) doc.dono = uid();
    APP.banco.criarToken(doc).then(function () { if (!quieto) APP.toast((s.nome || 'Shikigami') + ' no mapa. Toque nele pra agir.'); }, erro);
  };
  APP.shTirar = function (fid, sid) {
    var T = APP.estado.tokens || {};
    Object.keys(T).forEach(function (k) { if (T[k].fsh === fid && T[k].sh === sid) { delete T[k]; APP.banco.apagarToken(k).catch(function () { }); } });
    APP.render();
  };
  A['pc-foto'] = function (arq) {
    APP.reduzirImg(arq, 160, true, .8).then(function (r) {
      if (APP.estado.folha && APP.estado.folha.tipo === 'pecas') { APP.estado.folha.foto = r.url; APP.render(); }
    }, function (e) { APP.toast(e.message); });
  };
  A['tk-avulsa'] = function () {
    var F = APP.estado.folha || {}, el = APP.$('#pc-nome'), nome = (el && el.value || '').trim().slice(0, 40);
    if (!nome) { APP.toast('Dê um nome pra peça.'); el && el.focus(); return; }
    criar({ dono: uid(), ficha: '', nome: nome, foto: F.foto || '', tipo: 'peca' });
  };

  /* ---------- mapa (só o mestre) ---------- */
  A['tab-molde'] = function (id) {
    if (!APP.gm) return;
    if (id === 'proprio' && !fundoDe(prep())) return;
    var mo = M.por(id);
    mudarMapa(mo ? { molde: id, w: mo.w, h: mo.h, nevoa: null, mini: null } : { molde: id, nevoa: null });
  };
  A['tab-grade'] = function (v) { mudarMapa({ grade: !!v }); };
  A['tab-quad'] = function (v) { mudarMapa({ quad: clamp(Math.round(Number(String(v).replace(',', '.')) * 2) / 2 || 2, .5, 20) }); };
  A['tab-colunas'] = function (v) {
    var f = fundoDe(prep()); if (!f) return;
    var w = clamp(Math.round(Number(v)) || 24, 4, 80), hh = clamp(Math.round(w * f.h / f.w), 4, 80);
    mudarMapa({ w: w, h: hh, nevoa: null });
  };
  /* foto de fundo: reduzida pra caber no banco; a miniatura (mini) aparece na lista de mapas */
  function lerFundo(arq) {
    APP.toast('Preparando a imagem...');
    return APP.reduzirImg(arq, 1600, false, .72).then(function (r) {
      return r.url.length > 900000 ? APP.reduzirImg(arq, 1200, false, .62) : r;
    }).then(function (r) {
      return APP.reduzirImg(arq, 240, false, .6).then(function (mi) { r.mini = mi.url; return r; }, function () { return r; });
    });
  }
  function tamFundo(r) { var w = clamp(Math.round(r.w / C), 8, 40); return { w: w, h: clamp(Math.round(w * r.h / r.w), 4, 80) }; }
  A['tab-fundo'] = function (arq) {
    if (!APP.gm || !arq) return;
    var p = prep();
    lerFundo(arq).then(function (r) {
      var t2 = tamFundo(r), f = { img: r.url, w: r.w, h: r.h };
      if (p) fundosPrep[p] = f; else APP.estado.fundo = f;
      APP.estado.folha = null;
      return B.fundo(f).then(function () { return mudarMapa({ molde: 'proprio', w: t2.w, h: t2.h, nevoa: null, mini: r.mini || null }); });
    }).then(function () { APP.toast('Fundo novo no mapa.'); }, function (e) { APP.toast(e.message || 'Não consegui usar essa imagem.'); });
  };

  /* ---------- mapas salvos ---------- */
  function cfgDe(m) {
    var o = {};
    ['molde', 'w', 'h', 'grade', 'quad', 'nevoa', 'mini'].forEach(function (k) { if (m && m[k] !== undefined && m[k] !== null) o[k] = m[k]; });
    if (!o.molde) o.molde = M.lista[0].id;
    return o;
  }
  function nomeMolde(m) { return m.molde === 'proprio' ? 'Fundo próprio' : (M.por(m.molde) || M.lista[0]).nome; }
  /* o mapa da mesa ganha um id e entra na lista (na primeira vez que o mestre mexe em mapas) */
  function garantirCena() {
    var E = APP.estado, m = E.mapa || {}, id = m.cena;
    if (id && E.cenas && E.cenas[id]) return Promise.resolve(id);
    id = id || APP.banco.novoId();
    var doc = Object.assign(cfgDe(m), { nome: nomeMolde(m), em: Date.now() });
    E.cenas = Object.assign({}, E.cenas); E.cenas[id] = doc; E.mapa = Object.assign({}, m, { cena: id });
    return Promise.all([APP.banco.cena(id, doc), APP.banco.mapa({ cena: id })]).then(function () { return id; });
  }
  function nomeCena(id) {
    var E = APP.estado, c = E.cenas && E.cenas[id];
    return c && c.nome ? c.nome : nomeMolde(id && id === (E.mapa || {}).cena ? E.mapa : c || E.mapa || {});
  }
  A['cena-ver'] = function (id) {
    APP.prep = id || null; APP.sel = null; APP.nevoaModo = null; APP.estado.folha = null;
    if (prep()) APP.toast('Preparando "' + nomeCena(id) + '". Os jogadores não veem.');
    APP.render();
  };
  A['cena-mesa'] = function (id) {
    if (!APP.gm || !APP.estado.cenas[id]) return;
    APP.abrir({ tipo: 'confirmar', titulo: 'Pôr na mesa?', acao: 'cena-mesa-ok', v: id, botao: 'Pôr na mesa',
      texto: 'Os jogadores passam a ver "' + nomeCena(id) + '". O mapa de agora fica guardado do jeito que está, com peças, objetos e névoa. As peças dos jogadores vão junto.' });
  };
  A['cena-mesa-ok'] = function (id) {
    var E = APP.estado, c = E.cenas[id]; if (!APP.gm || !c) return;
    E.folha = null; APP.toast('Trocando o mapa...'); APP.render();
    garantirCena().then(function (de) {
      if (de === id) return;
      var m = E.mapa || {};
      return APP.banco.trocarCena({ de: de, para: id, cfgDe: cfgDe(m), fundoDe: m.molde === 'proprio' && E.fundo ? E.fundo : null, cfgPara: cfgDe(c) });
    }).then(function () { APP.prep = null; APP.sel = null; APP.vista = null; APP.toast('"' + nomeCena(id) + '" está na mesa.'); APP.render(); }, erro);
  };
  function novaCena(doc, fundo) {
    if (!APP.gm) return;
    var el = APP.$('#cena-nome'), nome = (el && el.value || '').trim().slice(0, 40);
    garantirCena().then(function () {
      var id = APP.banco.novoId(), E = APP.estado;
      doc = Object.assign({ grade: true, quad: 2, em: Date.now() }, doc, { nome: nome || doc.nome });
      E.cenas = Object.assign({}, E.cenas); E.cenas[id] = doc;
      if (fundo) fundosPrep[id] = fundo;
      APP.prep = id; APP.sel = null; APP.vista = null; E.folha = null; APP.render();
      return APP.banco.cena(id, doc).then(function () { return fundo ? APP.banco.cenaFundo(id, fundo) : null; });
    }).then(function () { APP.toast('Mapa novo guardado. Prepare à vontade: os jogadores não veem.'); }, erro);
  }
  A['cena-nova'] = function (molde) { var mo = M.por(molde) || M.lista[0]; novaCena({ nome: mo.nome, molde: mo.id, w: mo.w, h: mo.h }); };
  A['cena-nova-foto'] = function (arq) {
    if (!arq) return;
    lerFundo(arq).then(function (r) {
      var t2 = tamFundo(r);
      novaCena({ nome: 'Fundo próprio', molde: 'proprio', w: t2.w, h: t2.h, mini: r.mini || '' }, { img: r.url, w: r.w, h: r.h });
    }, function (e) { APP.toast(e.message || 'Não consegui usar essa imagem.'); });
  };
  A['cena-novo'] = function () { if (APP.gm) APP.abrir({ tipo: 'novo-mapa' }); };
  A['cena-nome'] = function (v) {
    var nome = String(v || '').trim().slice(0, 40); if (!nome || !APP.gm) return;
    var p = prep();
    (p ? Promise.resolve(p) : garantirCena()).then(function (id) {
      APP.estado.cenas[id] = Object.assign({}, APP.estado.cenas[id], { nome: nome }); APP.render();
      return APP.banco.cena(id, { nome: nome });
    }).catch(erro);
  };
  A['cena-apagar'] = function (id) {
    if (!APP.gm || !APP.estado.cenas[id] || id === (APP.estado.mapa || {}).cena) return;
    APP.abrir({ tipo: 'confirmar', titulo: 'Apagar o mapa?', acao: 'cena-apagar-ok', v: id, botao: 'Apagar', texto: '"' + nomeCena(id) + '" e tudo que foi preparado nele somem. Não dá pra desfazer.' });
  };
  A['cena-apagar-ok'] = function (id) {
    var E = APP.estado; if (!APP.gm || id === (E.mapa || {}).cena) return;
    if (APP.prep === id) APP.prep = null;
    E.cenas = Object.assign({}, E.cenas); delete E.cenas[id]; E.folha = null; APP.render();
    APP.banco.apagarCena(id).then(function () { APP.toast('Mapa apagado.'); }, erro);
  };
  function avisoPreparo(p) {
    return '<div class="tab-prep tab-ui" data-key="tprep"><span>Preparando <b>' + h(nomeCena(p)) + '</b>. Só você vê.</span>' +
      '<button class="bt mini pri" data-a="cena-mesa" data-v="' + h(p) + '">Pôr na mesa</button>' +
      '<button class="bt mini" data-a="cena-ver" data-v="">Voltar</button></div>';
  }

  /* ---------- névoa (o mestre pinta com o dedo) ---------- */
  APP.nevoaTemp = null;
  function zeros(n) { return new Array(n + 1).join('0'); }
  function pintar(cx, cy) {
    var m = APP.mapaAtual(), v = APP.vista, r = tela(), md = APP.nevoaModo; if (!md) return;
    var gx = Math.floor((cx - r.left - v.x) / v.z / C), gy = Math.floor((cy - r.top - v.y) / v.z / C);
    var s = APP.nevoaTemp !== null ? APP.nevoaTemp : (m.nevoa || zeros(m.w * m.h)), a = s.split(''), k = md.pincel === 3 ? 1 : 0, val = md.acao === 'revelar' ? '0' : '1', mudou = false;
    for (var dx = -k; dx <= k; dx++) for (var dy = -k; dy <= k; dy++) {
      var x = gx + dx, y = gy + dy;
      if (x < 0 || y < 0 || x >= m.w || y >= m.h || a[y * m.w + x] === val) continue;
      a[y * m.w + x] = val; mudou = true;
    }
    if (mudou || APP.nevoaTemp === null) { APP.nevoaTemp = a.join(''); APP.render(); }
  }
  function salvarNevoa() {
    var s = APP.nevoaTemp; if (s === null) return;
    APP.nevoaTemp = null;
    mudarMapa({ nevoa: s.indexOf('1') >= 0 ? s : null });
  }
  function barraNevoa() {
    var md = APP.nevoaModo;
    var b = function (a, v, txt, on) { return '<button class="seg-b' + (on ? ' on' : '') + '" data-a="' + a + '" data-v="' + v + '" aria-pressed="' + !!on + '">' + txt + '</button>'; };
    return '<div class="tab-nv tab-ui" data-key="tnv"><p class="nota mini">Passe o dedo no mapa. Onde estiver escondido, os jogadores veem preto (e não veem as peças).</p>' +
      '<div class="nv-l"><div class="seg nv-seg">' + b('nevoa-acao', 'esconder', 'Esconder', md.acao !== 'revelar') + b('nevoa-acao', 'revelar', 'Revelar', md.acao === 'revelar') + '</div>' +
      '<div class="seg nv-seg">' + b('nevoa-pincel', '1', 'Fino', md.pincel !== 3) + b('nevoa-pincel', '3', 'Grosso', md.pincel === 3) + '</div></div>' +
      '<div class="linha"><button class="bt mini" data-a="nevoa-tudo">Tudo escuro</button><button class="bt mini" data-a="nevoa-limpar">Tirar tudo</button>' +
      '<button class="bt mini pri" data-a="nevoa-modo">Pronto</button></div></div>';
  }
  A['nevoa-modo'] = function () {
    if (!APP.gm) return;
    APP.nevoaModo = APP.nevoaModo ? null : { acao: 'esconder', pincel: 3 }; APP.sel = null; APP.render();
  };
  A['nevoa-acao'] = function (v) { if (APP.nevoaModo) { APP.nevoaModo.acao = v; APP.render(); } };
  A['nevoa-pincel'] = function (v) { if (APP.nevoaModo) { APP.nevoaModo.pincel = Number(v); APP.render(); } };
  A['nevoa-tudo'] = function () { var m = APP.mapaAtual(); mudarMapa({ nevoa: new Array(m.w * m.h + 1).join('1') }); };
  A['nevoa-limpar'] = function () { mudarMapa({ nevoa: null }); };

  /* ---------- objetos e iniciativa no mapa ---------- */
  A['tk-obj'] = function (id) {
    if (!APP.gm || !O.por(id)) return;
    criar({ dono: uid(), ficha: '', nome: '', foto: '', tipo: 'obj', obj: id, rot: 0 });
  };
  A['tk-girar'] = function () {
    var t = selecionada(); if (!podeMover(t)) return;
    t.rot = ((t.rot || 0) + 90) % 360; APP.render();
    B.peca(APP.sel, { rot: t.rot }).catch(erro);
  };
  A['tk-nome'] = function (v) {
    var t = selecionada(); if (!t || !APP.gm) return;
    t.nome = String(v || '').trim().slice(0, 40); APP.render();
    B.peca(APP.sel, { nome: t.nome }).catch(erro);
  };
  /* tocar em alguém na iniciativa leva o mapa até a peça dele */
  A['ini-ir'] = function (aid) {
    var p = APP.pecaDe && APP.pecaDe(aid), m = APP.mapaAtual(); if (!p || !aparece(p.t, m)) return;
    var s = tela(), v = APP.vista, n = tam(p.t), q = lugar(p.tk, p.t, m);
    APP.vista = { x: s.width / 2 - (q.x + n * C / 2) * v.z, y: s.height / 2 - (q.y + n * C / 2) * v.z, z: v.z };
    APP.sel = p.tk; APP.estado.agirAba = null; APP.estado.iniMapa = false; APP.render();
  };

  /* ---------- folhas ---------- */
  APP.folhas.pecas = function (F) {
    var E = APP.estado, ja = {};
    lista().forEach(function (o) { if (o.t.ficha) ja[o.t.ficha] = true; });
    var ids = Object.keys(E.fichas).filter(function (id) { return !ja[id] && (APP.gm || E.fichas[id].dono === uid()); });
    ids.sort(function (a, b) {
      var fa = E.fichas[a], fb = E.fichas[b];
      return (fa.tipo === fb.tipo ? 0 : fa.tipo === 'pj' ? -1 : 1) || String(APP.nome(fa, a)).localeCompare(String(APP.nome(fb, b)));
    });
    var fichas = ids.length ? '<div class="pcs">' + ids.map(function (id) {
      var f = E.fichas[id];
      return '<button class="pc" data-a="tk-ficha" data-v="' + h(id) + '" data-key="pc' + h(id) + '">' + U.retrato(f.d) +
        '<span><b>' + h(APP.nome(f, id)) + '</b><small>' + (f.tipo === 'npc' ? 'NPC' : 'Personagem') + '</small></span><i>Colocar</i></button>';
    }).join('') + '</div>' : '<p class="nota">' + (Object.keys(E.fichas).length ? 'As fichas que você pode pôr já estão no mapa.' : 'Crie a sua ficha primeiro, ou use uma peça avulsa aqui embaixo.') + '</p>';
    return '<h3 class="folha-t">Colocar no mapa</h3>' + fichas +
      '<h4 class="folha-st">Peça avulsa</h4>' +
      '<form class="pc-av" data-a-submit="tk-avulsa">' +
      '<div class="pc-prev">' + (F.foto ? '<img src="' + F.foto + '" alt="">' : '<span>?</span>') + '</div>' +
      '<input class="in" id="pc-nome" placeholder="Nome (ex.: carro, porta, maldição)" maxlength="40" autocomplete="off">' +
      '<div class="linha"><label class="bt fan arq">' + (F.foto ? 'Trocar foto' : 'Escolher foto') + '<input type="file" accept="image/*" data-arquivo="pc-foto" hidden></label>' +
      '<button class="bt pri" type="submit">Pôr no mapa</button></div></form>' +
      (APP.gm ? '<h4 class="folha-st">Objetos do mestre</h4><p class="nota mini">Corpo, sangue, itens e marcas. Ficam embaixo das peças; toque neles pra girar, esconder ou dar nome.</p>' +
        '<div class="objs">' + O.lista.map(function (o) {
          return '<button class="obj-b" data-a="tk-obj" data-v="' + o.id + '" data-key="ob' + o.id + '"><img src="' + O.url(o.id) + '" alt=""><span>' + h(o.nome) + '</span></button>';
        }).join('') + '</div>' : '');
  };
  /* Mapas: os salvos (o da mesa e os guardados), o novo e o ajuste do que está na tela */
  APP.folhas.moldes = function () {
    var E = APP.estado, m = APP.mapaAtual(), p = prep(), ativa = (E.mapa || {}).cena || '', vendo = p || ativa;
    var ids = Object.keys(E.cenas || {}).filter(function (id) { return id !== ativa; })
      .sort(function (a, b) { return (E.cenas[a].em || 0) - (E.cenas[b].em || 0); });
    ids.unshift(ativa);
    var G = E.guardadas || {};
    var linhas = ids.map(function (id) {
      var noAr = id === ativa, c = noAr ? Object.assign({}, E.cenas[id] || {}, E.mapa || {}) : E.cenas[id];
      var fundoAr = noAr && E.fundo && APP.img(E.fundo.img) ? fundoURL(E.fundo.img) : '';
      var thumb = c.molde === 'proprio' ? (APP.img(c.mini) || fundoAr || M.url('branco')) : M.url((M.por(c.molde) || M.lista[0]).id);
      var q = noAr ? Object.keys(E.tokens || {}).length : Object.keys(G).filter(function (k) { return G[k].cena === id; }).length;
      return '<li class="cena' + (id === vendo ? ' vendo' : '') + '" data-key="ce' + h(id || 'mesa') + '">' +
        '<button class="cena-v" data-a="cena-ver" data-v="' + h(noAr ? '' : id) + '"><img src="' + thumb + '" alt=""><span><b>' + h(nomeCena(id)) + '</b>' +
        '<small>' + (noAr ? 'Na mesa agora' : 'Guardado') + ' · ' + q + ' peça' + (q === 1 ? '' : 's') + (id === vendo ? ' · na tela' : '') + '</small></span></button>' +
        (noAr ? '<span class="tag on">na mesa</span>' : '<button class="bt mini pri" data-a="cena-mesa" data-v="' + h(id) + '">Pôr na mesa</button>') + '</li>';
    }).join('');
    var f = fundoDe(p);
    var cards = M.lista.map(function (mo) {
      return '<button class="molde' + (m.molde === mo.id ? ' on' : '') + '" data-a="tab-molde" data-v="' + mo.id + '" data-key="mo' + mo.id + '">' +
        '<img src="' + M.url(mo.id) + '" alt=""><span>' + h(mo.nome) + '</span></button>';
    }).join('');
    if (f && APP.img(f.img)) cards += '<button class="molde' + (m.molde === 'proprio' ? ' on' : '') + '" data-a="tab-molde" data-v="proprio" data-key="mo-proprio"><img src="' + fundoURL(f.img) + '" alt=""><span>Fundo próprio</span></button>';
    return '<h3 class="folha-t">Mapas</h3>' +
      '<p class="nota mini">Cada mapa guarda o fundo, as peças, os objetos e a névoa. Toque num guardado pra preparar sem os jogadores verem.</p>' +
      '<ul class="cenas">' + linhas + '</ul>' +
      '<button class="bt fan grande" data-a="cena-novo">+ Novo mapa</button>' +
      '<h4 class="folha-st">' + (p ? 'Este mapa (preparando)' : 'Mapa da mesa') + '</h4>' +
      '<label class="campo"><span>Nome</span><input class="in" value="' + h(nomeCena(vendo)) + '" maxlength="40" data-a-mudar="cena-nome"></label>' +
      '<details class="trocar-fundo"><summary>Trocar o fundo</summary><div class="moldes">' + cards + '</div>' +
      '<label class="bt fan arq grande">Usar uma foto como fundo<input type="file" accept="image/*" data-arquivo="tab-fundo" hidden></label></details>' +
      '<div class="linha">' +
      (m.molde === 'proprio' ? '<label class="campo curto"><span>Colunas</span><input class="in" type="number" inputmode="numeric" min="4" max="80" value="' + m.w + '" data-a-mudar="tab-colunas"></label>' : '') +
      '<label class="campo curto"><span>Metros por quadrado</span><input class="in" type="number" inputmode="decimal" min="0.5" max="20" step="0.5" value="' + m.quad + '" data-a-mudar="tab-quad"></label>' +
      '<label class="chk"><input type="checkbox" data-a-chk="tab-grade"' + (m.grade ? ' checked' : '') + '><span>Grade</span></label></div>' +
      (p ? '<button class="bt perigo mini" data-a="cena-apagar" data-v="' + h(p) + '">Apagar este mapa</button>' : '') +
      '<p class="nota mini">Trocar o fundo não mexe nas peças. Foto de fundo fica reduzida pra caber no banco.</p>';
  };
  APP.folhas['novo-mapa'] = function () {
    return '<h3 class="folha-t">Novo mapa</h3><p class="nota mini">Fica guardado só pra você. Prepare as peças, os objetos e a névoa, e ponha na mesa quando quiser.</p>' +
      '<label class="campo"><span>Nome</span><input class="in" id="cena-nome" maxlength="40" autocomplete="off" placeholder="ex.: Escola à noite"></label>' +
      '<div class="moldes">' + M.lista.map(function (mo) {
        return '<button class="molde" data-a="cena-nova" data-v="' + mo.id + '" data-key="nm' + mo.id + '"><img src="' + M.url(mo.id) + '" alt=""><span>' + h(mo.nome) + '</span></button>';
      }).join('') + '</div>' +
      '<label class="bt fan arq grande">Usar uma foto<input type="file" accept="image/*" data-arquivo="cena-nova-foto" hidden></label>';
  };

  /* ---------- empurrão: o alvo anda pra longe de quem empurrou, até bater na borda ou em outra peça ---------- */
  function mesaDims() {
    var m = APP.estado.mapa || {};
    if (m.molde === 'proprio') return { w: clamp(Math.round(m.w || 24), 4, 80), h: clamp(Math.round(m.h || 18), 4, 80) };
    var mo = M.por(m.molde) || M.lista[0]; return { w: mo.w, h: mo.h };
  }
  APP.empurrar = function (aid, de, q) {
    var pa = APP.pecaDe(aid), pd = de && APP.pecaDe(de); if (!pa || !podeMover(pa.t)) return 0;
    var m = mesaDims(), t = pa.t, n = tam(t), a0 = casa(t, m), d0 = pd ? casa(pd.t, m) : { x: a0.x, y: a0.y - 1 };
    var dx = Math.sign(a0.x - d0.x), dy = Math.sign(a0.y - d0.y); if (!dx && !dy) dy = 1;
    var TK = APP.estado.tokens || {}, oc = Object.keys(TK).filter(function (k) { return k !== pa.tk && TK[k].tipo !== 'obj'; })
      .map(function (k) { var c = casa(TK[k], m); return { x: c.x, y: c.y, n: tam(TK[k]) }; });
    var x = a0.x, y = a0.y, foi = 0;
    for (var i = 0; i < q; i++) {
      var nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx > m.w - n || ny > m.h - n) break;
      if (oc.some(function (o) { return nx < o.x + o.n && o.x < nx + n && ny < o.y + o.n && o.y < ny + n; })) break;
      x = nx; y = ny; foi++;
    }
    if (!foi) return 0;
    t.x = x; t.y = y; APP.render();
    APP.banco.token(pa.tk, { x: x, y: y }).catch(erro);
    return foi;
  };

  /* ---------- peça acompanha a ficha (nome e foto) ---------- */
  var tSync, fazendo = {};
  function sincronizar() { clearTimeout(tSync); tSync = setTimeout(sincronizarJa, 300); }
  /* a peça leva a DT pra acertar (Velocidade com as condições, 0 se Imobilizado): quem não lê a ficha vê a DT por ela */
  function dtDe(f, fid) {
    var pr = g.DADOS.CONDICOES.some(function (c) { return c.dt0 && f.d.cond && f.d.cond[c.id]; });
    return { dt: g.REGRAS.velAtual(f.d, APP.c(fid).vel), preso: pr };
  }
  function sincronizarJa() {
    if (!APP.banco || APP.estado.modo !== 'ok') return;
    var T = APP.estado.tokens || {};
    Object.keys(T).forEach(function (id) {
      var t = T[id], f = t.ficha && APP.ficha(t.ficha);
      if (t.fsh) return shSync(id, t);
      if (!f || !APP.pode(f) || !podeMover(t)) return;
      var o = {}, nome = String(f.d.nome || 'Sem nome').slice(0, 40), sig = assinatura(f.d.foto);
      if (t.nome !== nome) o.nome = nome;
      var dt = dtDe(f, t.ficha);
      if (t.dt !== dt.dt) o.dt = dt.dt;
      if ((t.preso === true) !== dt.preso) o.preso = dt.preso;
      /* barreira ligada: a peça leva o tipo, o raio em quadrados e a DT pra romper (todo mundo vê o anel e pode tentar romper) */
      var bz = f.d.combate && f.d.combate.barreira ? g.REGRAS.barreira(f.d) : null, bs = bz && bz.m ? bz.id + '|' + APP.quadrados(bz.m) + '|' + (bz.dt || 0) : '';
      if ((t.bar || '') !== bs) o.bar = bs;
      if ((t.fotoDe || '') !== sig && !fazendo[id]) {
        if (!APP.img(f.d.foto)) { o.foto = ''; o.fotoDe = sig; }
        else {
          fazendo[id] = true;
          APP.reduzirImg(f.d.foto, 160, true, .8).then(function (r) { return APP.banco.token(id, { foto: r.url, fotoDe: sig }); })
            .catch(function () { }).then(function () { delete fazendo[id]; });
        }
      }
      if (Object.keys(o).length) APP.banco.token(id, o).catch(function () { });
    });
  }
  /* shikigami: nome e Velocidade da ficha (0 se preso); sai do mapa se foi recolhido, destruído ou apagado (com folga pra ficha chegar) */
  function shSync(id, t) {
    var f = APP.ficha(t.fsh); if (!f || !APP.pode(f) || !podeMover(t)) return;
    var s = f.d.shikigamis && f.d.shikigamis[t.sh];
    if (!s || !s.invocado || s.destruido) { if (Date.now() - (t.em || 0) > 10000) APP.banco.apagarToken(id).catch(function () { }); return; }
    var o = {}, nome = String(s.nome || 'Shikigami').slice(0, 40), dt = t.preso === true ? 0 : g.REGRAS.shikigami(s).vel, ft = APP.img(s.foto);
    if (t.nome !== nome) o.nome = nome;
    if ((t.foto || '') !== ft) o.foto = ft;
    if (t.dt !== dt) o.dt = dt;
    if (Object.keys(o).length) APP.banco.token(id, o).catch(function () { });
  }
  APP.aoFichas = sincronizar;
  APP.aoTokens = sincronizar;
  APP.pecasJa = sincronizarJa;
  window.addEventListener('resize', function () { if (APP.rota().tela === 'mapa') APP.render(); });
  /* no computador: + e − dão zoom, 0 centraliza, setas andam pelo mapa, Esc fecha o painel ou a névoa */
  document.addEventListener('keydown', function (e) {
    if (APP.rota().tela !== 'mapa' || !APP.vista || APP.estado.folha || e.ctrlKey || e.metaKey || e.altKey) return;
    var el = document.activeElement, k = e.key, v = APP.vista, d = 90;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    if (k === '+' || k === '=') A['tab-zoom'](1);
    else if (k === '-' || k === '_') A['tab-zoom'](-1);
    else if (k === '0') A['tab-centro']();
    else if (/^Arrow/.test(k)) {
      APP.vista = { x: v.x + (k === 'ArrowLeft' ? d : k === 'ArrowRight' ? -d : 0), y: v.y + (k === 'ArrowUp' ? d : k === 'ArrowDown' ? -d : 0), z: v.z };
      aplicarVista(true);
    } else if (k === 'Escape') {
      if (APP.estado.palco && !APP.estado.palco.meu) A['palco-fechar']();
      else if (APP.estado.mira) A['mira-x']();
      else if (APP.nevoaModo) A['nevoa-modo']();
      else if (APP.sel) A['tab-sel-x']();
      else return;
    } else return;
    e.preventDefault();
  });
})(window);
