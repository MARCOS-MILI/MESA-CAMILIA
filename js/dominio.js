/* Expansão de Domínio: o cartão na ficha (aba Técnicas), o botão de expandir (Combate e Agir com), o tema do mapa pra todo mundo
   e o aviso do que o domínio faz. A conta e o ataque ficam no ataque.js (APP.expandir, APP.domDesfazer) e no regras.js (REGRAS.dominio).
   Arte própria: padrões em SVG feitos aqui, pintados com a cor que o dono escolher, ou a textura (foto) que ele mandar. */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, D = g.DADOS, A = APP.acoes, U = APP.ui, h = APP.h, n = R.n;

  var PADROES = [['abismo', 'Abismo'], ['chamas', 'Chamas'], ['sangue', 'Sangue'], ['templo', 'Templo'], ['agua', 'Água'], ['gelo', 'Gelo'], ['raio', 'Raios'], ['correntes', 'Correntes'], ['olhos', 'Olhos'], ['cosmos', 'Cosmos']];
  /* um ladrilho de 160 px por padrão; c = cor do domínio */
  function ladrilho(p, c) {
    var o = function (x) { return 'opacity="' + x + '"'; }, corpo = '';
    if (p === 'chamas') corpo = [[20, 0], [75, 18], [125, 4]].map(function (q) { var x = q[0], y = q[1]; return '<path d="M' + x + ' ' + (150 - y) + 'c-18-30 6-46 0-80 16 22 26 38 18 80z" fill="' + c + '" ' + o(.55) + '/><path d="M' + (x + 6) + ' ' + (150 - y) + 'c-6-16 4-24 2-40 8 12 10 22 6 40z" fill="#fff" ' + o(.25) + '/>'; }).join('');
    else if (p === 'sangue') corpo = '<path d="M20 0v46a8 8 0 0 0 16 0V0zM88 0v86a7 7 0 0 0 14 0V0zM134 0v30a6 6 0 0 0 12 0V0z" fill="' + c + '" ' + o(.6) + '/><circle cx="60" cy="120" r="9" fill="' + c + '" ' + o(.5) + '/><circle cx="76" cy="132" r="4" fill="' + c + '" ' + o(.5) + '/><circle cx="130" cy="110" r="5" fill="' + c + '" ' + o(.45) + '/>';
    else if (p === 'templo') corpo = '<g fill="' + c + '" ' + o(.5) + '><rect x="30" y="40" width="100" height="10" rx="3"/><rect x="38" y="58" width="84" height="6"/><rect x="46" y="48" width="9" height="90"/><rect x="105" y="48" width="9" height="90"/></g><path d="M0 150h160" stroke="' + c + '" stroke-width="2" ' + o(.35) + '/>';
    else if (p === 'agua') corpo = [30, 70, 110, 150].map(function (y) { return '<path d="M0 ' + y + 'q20-14 40 0t40 0 40 0 40 0" fill="none" stroke="' + c + '" stroke-width="3" ' + o(.45) + '/>'; }).join('');
    else if (p === 'gelo') corpo = '<g fill="' + c + '" ' + o(.45) + '><path d="M30 150l14-70 12 70z"/><path d="M90 150l8-110 14 110z"/><path d="M130 150l10-50 10 50z"/></g><g fill="#fff" ' + o(.2) + '><path d="M44 80l4 70h-4z"/><path d="M98 40l4 110h-4z"/></g>';
    else if (p === 'raio') corpo = '<path d="M40 0l-14 50h16l-20 56 36-66H40L54 0z" fill="' + c + '" ' + o(.6) + '/><path d="M120 60l-10 36h12l-14 40 26-48h-12l10-28z" fill="' + c + '" ' + o(.45) + '/>';
    else if (p === 'correntes') corpo = '<g fill="none" stroke="' + c + '" stroke-width="6" ' + o(.5) + '><ellipse cx="30" cy="30" rx="22" ry="12" transform="rotate(45 30 30)"/><ellipse cx="62" cy="62" rx="22" ry="12" transform="rotate(-45 62 62)"/><ellipse cx="94" cy="94" rx="22" ry="12" transform="rotate(45 94 94)"/><ellipse cx="126" cy="126" rx="22" ry="12" transform="rotate(-45 126 126)"/></g>';
    else if (p === 'olhos') corpo = [[40, 40], [120, 100]].map(function (q) { return '<path d="M' + (q[0] - 26) + ' ' + q[1] + 'q26-24 52 0q-26 24-52 0z" fill="none" stroke="' + c + '" stroke-width="3" ' + o(.55) + '/><circle cx="' + q[0] + '" cy="' + q[1] + '" r="8" fill="' + c + '" ' + o(.7) + '/><circle cx="' + q[0] + '" cy="' + q[1] + '" r="3" fill="#000"/>'; }).join('');
    else if (p === 'cosmos') corpo = '<path d="M80 80m-6 0a6 6 0 1 1 12 0a12 12 0 1 1-24 0a20 20 0 1 1 40 0a30 30 0 1 1-60 0" fill="none" stroke="' + c + '" stroke-width="2.5" ' + o(.5) + '/>' + [[18, 20], [140, 30], [30, 136], [128, 140], [100, 12]].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="1.8" fill="#fff" ' + o(.7) + '/>'; }).join('');
    else corpo = [[14, 22, 1.6], [60, 12, 1], [110, 30, 2], [150, 70, 1.2], [40, 90, 1], [90, 120, 2.2], [20, 140, 1.4], [130, 130, 1]].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="#fff" ' + o(.65) + '/>'; }).join('') +
      '<circle cx="80" cy="80" r="44" fill="none" stroke="' + c + '" stroke-width="1.5" ' + o(.3) + '/>';
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">' + corpo + '</svg>') + '")';
  }
  function cor(x) { return /^#[0-9a-f]{6}$/i.test(x || '') ? x : '#7b3cff'; }
  function rgba(c, a) { c = cor(c); return 'rgba(' + parseInt(c.slice(1, 3), 16) + ',' + parseInt(c.slice(3, 5), 16) + ',' + parseInt(c.slice(5, 7), 16) + ',' + a + ')'; }
  /* o fundo do domínio: textura do dono (cobrir ou repetir) ou o padrão na cor dele, com um brilho no centro */
  function fundo(x) {
    var c = cor(x.cor), brilho = 'radial-gradient(circle at 50% 50%, ' + rgba(c, .38) + ' 0%, ' + rgba(c, .12) + ' 45%, rgba(0,0,0,.55) 100%)';
    if (x.foto && /^data:image\//.test(x.foto)) return 'background-color:#050508;background-image:' + brilho + ',url("' + x.foto + '");background-size:100% 100%,' + (x.ajuste === 'repetir' ? '320px 320px' : 'cover') + ';background-position:center;background-repeat:no-repeat,' + (x.ajuste === 'repetir' ? 'repeat' : 'no-repeat');
    return 'background-color:#06060b;background-image:' + brilho + ',' + ladrilho(x.padrao, c) + ';background-size:100% 100%,160px 160px';
  }
  APP.domFundo = fundo;

  /* ---------- no mapa ---------- */
  APP.domMapaHtml = function () {
    var l = APP.dominiosAtivos ? APP.dominiosAtivos() : []; if (!l.length) return '';
    var x = l[l.length - 1];
    return '<div class="tab-dom" data-key="dom' + h(x.tk) + '" style="' + h(fundo(x)) + '" aria-hidden="true"></div>';
  };
  /* fora do mapa (o resto da tela) também troca */
  APP.domForaHtml = function () {
    var l = APP.dominiosAtivos ? APP.dominiosAtivos() : []; if (!l.length) return '';
    return '<div class="tab-dom fora" data-key="domf' + h(l[l.length - 1].tk) + '" style="' + h(fundo(l[l.length - 1])) + '" aria-hidden="true"></div>';
  };
  APP.domAvisoHtml = function () {
    var l = APP.dominiosAtivos ? APP.dominiosAtivos() : []; if (!l.length) return '';
    var aberto = APP.estado.domAberto, col = l.length > 1;
    return '<div class="tab-dom-b tab-ui' + (aberto ? ' aberto' : '') + '" data-key="tdomb" role="status">' +
      '<button class="tab-dom-t" data-a="dom-aviso" aria-expanded="' + !!aberto + '"><i aria-hidden="true">領域展開</i>' +
      l.map(function (x) { return '<b style="color:' + h(cor(x.cor)) + '">' + h(x.nome) + '</b> <small>de ' + h(x.por || '') + '</small>'; }).join(' · ') + '</button>' +
      (col ? '<p class="tab-dom-col">Colisão de domínios: os dois rolam Jujutsu DT 18; grau maior vence, completa vence incompleta, no mesmo grau ganha o maior dado. Mais de 3 juntos, todos se desfazem.</p>' : '') +
      (aberto ? l.map(function (x) { return '<p class="tab-dom-ef">' + h(x.ef || '') + '</p>'; }).join('') : '') + '</div>';
  };
  A['dom-aviso'] = function () { APP.estado.domAberto = !APP.estado.domAberto; APP.render(); };

  /* ---------- na aba Combate de todo mundo: domínio aberto na mesa ---------- */
  APP.dominiosHtml = function (fid) {
    var l = APP.dominiosAtivos ? APP.dominiosAtivos() : []; if (!l.length) return '';
    return U.cartao('領', 'Domínio aberto', l.map(function (x) {
      var meu = x.fdom === fid;
      return '<div class="dom-ativo" style="--dc:' + h(cor(x.cor)) + '"><p><b>' + h(x.nome) + '</b> de ' + h(x.por || '') + (meu ? ' (o seu)' : '') + '</p><p class="nota mini">' + h(x.ef || '') + '</p>' +
        (meu && APP.pode(APP.ficha(fid)) ? '<button class="bt mini" data-a="dom-desfazer" data-v="' + h(fid) + '">Desfazer o domínio</button>' : '') + '</div>';
    }).join(''), 'dom-c');
  };

  /* ---------- botão de expandir (aba Combate e Agir com) ---------- */
  APP.domBotaoHtml = function (fid) {
    var f = APP.ficha(fid); if (!f) return '';
    var d = f.d, dm = d.dominio || {}; if (!dm.nome) return '';
    var info = R.dominio(dm, d), cb = d.combate || {};
    if (cb.dominio) return '<button class="bt dom-bt on" data-a="dom-desfazer" data-v="' + h(fid) + '">Desfazer ' + h(dm.nome) + ' <small>aberto · ' + info.pea + ' PEA e ' + info.pe + ' PE por ' + info.por + '</small></button>';
    if (n(cb.domRec) > 0) return '<button class="bt dom-bt" disabled>' + h(dm.nome) + ' <small>inata em recarga: ' + n(cb.domRec) + ' turnos</small></button>';
    return '<button class="bt dom-bt" data-a="dom-expandir" data-v="' + h(fid) + '" style="--dc:' + h(cor(dm.cor)) + '">Expandir: ' + h(dm.nome) + ' <small>ação completa · Jujutsu DT 18 · ' + info.pea + ' PEA e ' + info.pe + ' PE' + (!info.pode ? ' · falta Barreiras ' + info.precisa : '') + '</small></button>';
  };
  A['dom-expandir'] = function (fid, x, el) { fid = fid || APP.fichaDe(el); if (!APP.expandir(fid)) APP.render(); else { APP.sel = null; APP.render(); } };
  A['dom-desfazer'] = function (fid, x, el) { APP.domDesfazer(fid || APP.fichaDe(el)); };

  /* ---------- cartão na aba Técnicas ---------- */
  APP.dominioCard = function (id, f, c, d) {
    var dm = d.dominio || {}, info = R.dominio(dm, d), p = 'dominio.', bar = n(d.maestria && d.maestria.barreiras);
    var conds = [['', 'Nenhuma']].concat(D.CONDICOES.filter(function (x) { return !x.auto; }).map(function (x) { return [x.id, x.nome]; }));
    var amostra = '<div class="dom-amostra" style="' + h(fundo({ cor: dm.cor, padrao: dm.padrao, foto: dm.img, ajuste: dm.ajuste })) + '"><b>' + h(dm.nome || 'Seu domínio') + '</b></div>';
    var resumo = [info.nomeTipo, info.pea + ' PEA e ' + info.pe + ' PE por ' + info.por, 'raio ' + info.raio + ' m' + (info.mod ? ' (' + (info.mod > 0 ? '+' : '') + info.mod + ' na colisão)' : ''),
      info.garantido ? 'acerto garantido' : 'sem acerto garantido', 'recarga da inata ' + info.rec + ' turnos'];
    var corpo = (bar < 3 ? '<p class="nota">Pelo livro, a expansão pede <b>Barreiras 3</b> na Maestria (incompleta) ou <b>4</b> (completa). Dá pra deixar pronta antes.</p>' : '') +
      amostra + '<p class="nota mini">' + h(resumo.join(' · ')) + '.</p>' +
      U.campo('Nome do domínio', p + 'nome', dm.nome || '', { ph: 'ex.: Santuário das Correntes' }) +
      '<div class="grade2">' + U.sel('Tipo', p + 'tipo', info.tipo, [['terreno', 'Letal de Terreno'], ['imediato', 'Letal de Efeito Imediato'], ['naoletal', 'Não letal']]) +
      (info.tipo !== 'naoletal' ? U.chk('Incompleta', p + 'incompleto', !!dm.incompleto) : '<span></span>') + '</div>' +
      (info.tipo !== 'naoletal' ? '<div class="grade3">' + U.campo('Dano em quem está dentro', p + 'dado', dm.dado || '', { ph: 'ex.: 4d10' }) + U.sel('Condição', p + 'cond', dm.cond || '', conds) +
        U.campo('Turnos', p + 'condT', n(dm.condT), { num: true, min: 0, max: 20 }) + '</div>' : '') +
      '<div class="grade2">' + (info.incompleto && info.tipo === 'terreno' ? '<p class="nota mini">Incompleta de Terreno: raio fixo de 20 m.</p>' : U.campo('Raio (m)', p + 'raio', n(dm.raio) || 40, { num: true, min: 10, max: 190 })) +
      U.chk('Pega aliados também', p + 'todos', !!dm.todos) + '</div>' +
      U.area('O que faz (aparece pra todo mundo)', p + 'efeito', dm.efeito || '', 'ex.: Correntes saem do chão e prendem quem está dentro') +
      '<h4 class="sub">Visual no mapa</h4>' +
      '<div class="grade2"><label class="campo"><span>Cor</span><input class="in in-cor" type="color" data-k="' + p + 'cor" value="' + h(cor(dm.cor)) + '"></label>' +
      U.sel('Padrão', p + 'padrao', dm.padrao || 'abismo', PADROES) + '</div>' +
      '<div class="linha bts"><label class="bt fan arq">' + (dm.img ? 'Trocar a textura' : 'Usar uma imagem como textura') + '<input type="file" accept="image/*" data-arquivo="dom-textura" hidden></label>' +
      (dm.img ? '<button class="bt mini perigo" data-a="dom-textura-x">Tirar a textura</button>' : '') + '</div>' +
      (dm.img ? U.sel('Textura', p + 'ajuste', dm.ajuste || 'cobrir', [['cobrir', 'Cobre o mapa todo'], ['repetir', 'Repete como azulejo']]) : '') +
      '<p class="nota mini">Ao expandir, o mapa de todo mundo troca pra esse visual, e aparece o que o domínio faz. ' + (info.tipo === 'imediato' ? 'Efeito Imediato: pega todos ao abrir e fecha na sua vez seguinte.' : info.tipo === 'terreno' ? 'Terreno: pega todos dentro a cada vez sua, enquanto pagar.' : 'Não letal: sem acerto garantido; vale o que você escrever.') +
      ' <a href="#/livro/dominio">Regras de domínio</a></p>';
    return U.cartao('領', 'Expansão de Domínio', corpo, 'dom-card');
  };
  A['dom-textura'] = function (arq, x, el) {
    var id = APP.fichaDe(el); if (!id) return;
    APP.reduzirImg(arq, 480, false, .72).then(function (r) {
      if (r.url.length > 110000) return APP.reduzirImg(arq, 320, false, .6);
      return r;
    }).then(function (r) {
      if (r.url.length > 110000) { APP.toast('A imagem ficou grande demais. Tente outra.'); return; }
      APP.mexer(id, { 'd.dominio.img': r.url }); APP.render();
    }, function (e) { APP.toast(e.message); });
  };
  A['dom-textura-x'] = function (x, y, el) { var id = APP.fichaDe(el); if (id) { APP.mexer(id, { 'd.dominio.img': null }); APP.render(); } };
})(window);
