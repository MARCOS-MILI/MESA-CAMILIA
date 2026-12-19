/* Núcleo da Mesa Camellia: estado, rotas, remendo da tela, eventos, rolagens e login.
   Telas são funções que devolvem HTML (APP.telas.*). Clique em [data-a] chama APP.acoes[a](v, n, el).
   Campo com data-k grava sozinho no caminho dentro de d (data-t="num" ou "bool"). */
(function (g) {
  'use strict';
  var R = g.REGRAS, D = g.DADOS, B = g.BANCO;
  var $ = function (s) { return document.querySelector(s); };

  var APP = g.APP = {
    telas: {}, acoes: {}, abas: {},
    estado: {
      modo: 'carregando', user: null, fichas: {}, rolagens: [], secretas: [], combate: null, folha: null, secreta: false, erro: '',
      mapa: null, fundo: null, tokens: {}, cenas: {}, guardadas: {}, cel: {}, linhas: {}, msgs: []
    },
    aposDesenhar: [],
    mestre: { texto: '', nomes: {} },
    gm: false, banco: null, R: R, D: D
  };

  /* ---------- utilidades ---------- */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  APP.h = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  /* foto em base64: confere uma vez só cada texto (a conta numa foto grande, várias vezes por desenho, pesava) */
  var imgOk = new Map();
  APP.img = function (s) {
    if (typeof s !== 'string' || s.length < 30) return '';
    var v = imgOk.get(s);
    if (v === undefined) { v = /^data:image\/(png|jpe?g|webp);base64,[a-z0-9+/=]+$/i.test(s); if (imgOk.size > 300) imgOk.clear(); imgOk.set(s, v); }
    return v ? s : '';
  };
  APP.n = R.n;
  APP.pegar = function (o, p) { return p.split('.').reduce(function (x, k) { return x === null || x === undefined ? undefined : x[k]; }, o); };
  APP.$ = $;

  /* ---------- fichas e contas ---------- */
  var cache = {}, versao = {};
  APP.ficha = function (id) { return APP.estado.fichas[id]; };
  APP.c = function (id) {
    var f = APP.estado.fichas[id]; if (!f) return null;
    var k = cache[id];
    if (k && k.d === f.d && k.v === (versao[id] || 0)) return k.c;
    var c = R.calc(f.d);
    cache[id] = { d: f.d, v: versao[id] || 0, c: c };
    return c;
  };
  /* mestre troca entre a visão de mestre e a de jogador (guarda no aparelho) */
  APP.acoes.visao = function () {
    if (!APP.gm && !APP.visaoJog) return;
    APP.visaoJog = !APP.visaoJog; APP.gm = !APP.visaoJog; APP.nevoaModo = null;
    try { localStorage.setItem('cam:visao', APP.visaoJog ? 'jogador' : 'mestre'); } catch (e) { }
    if (APP.visaoJog && APP.rota().tela === 'mesa') location.hash = '#/mapa';
    APP.toast(APP.visaoJog ? 'Visão de jogador: só aparece o que os jogadores veem. Pra voltar, toque em Jogador no topo.' : 'Visão de mestre de volta.');
    APP.render();
  };
  APP.pode = function (f) { return !!f && (APP.gm || (APP.estado.user && f.dono === APP.estado.user.uid)); };
  APP.nome = function (f, id) { return (APP.gm && APP.mestre.nomes && APP.mestre.nomes[id]) || (f && f.d && f.d.nome) || 'Sem nome'; };

  /* fila de gravação: muda na hora aqui e manda pro banco depois de 400 ms sem mexer */
  var fila = {}, tempo = {};
  APP.mexer = function (id, caminhos) {
    var f = APP.estado.fichas[id]; if (!f) return;
    if (!APP.pode(f)) { APP.toast('Essa ficha não é sua.'); return; }
    Object.keys(caminhos).forEach(function (k) { B.por(f, k, caminhos[k]); });
    versao[id] = (versao[id] || 0) + 1;
    /* o banco não aceita 'a.b' e 'a.b.c' na mesma escrita: o pai novo apaga os filhos da fila; o filho de um pai na fila entra nele
       (a fila passa a levar o pai como está agora na ficha, que o B.por acabou de mexer: vale também se o pai na fila era null) */
    var q = fila[id] = fila[id] || {};
    Object.keys(caminhos).forEach(function (k) {
      Object.keys(q).forEach(function (x) { if (x.indexOf(k + '.') === 0) delete q[x]; });
      var pai = Object.keys(q).filter(function (x) { return k.indexOf(x + '.') === 0; })[0];
      if (pai) { var v = noCaminho(f, pai); q[pai] = v === undefined ? null : v; } else q[k] = caminhos[k];
    });
    clearTimeout(tempo[id]);
    tempo[id] = setTimeout(function () { APP.enviar(id); }, 400);
    APP.render();
  };
  function noCaminho(o, cam) { return cam.split('.').reduce(function (a, p) { return a && typeof a === 'object' ? a[p] : undefined; }, o); }
  APP.set = function (id, caminho, valor) { var o = {}; o['d.' + caminho] = valor; APP.mexer(id, o); };
  APP.enviar = function (id) {
    var c = fila[id]; delete fila[id]; clearTimeout(tempo[id]);
    if (!c || !APP.banco) return;
    /* o Firestore recusa na hora (sem promessa) dado inválido: vira o mesmo aviso, sem parar quem chamou */
    Promise.resolve().then(function () { return APP.banco.gravar(id, c); }).catch(function (e) { APP.erroBanco(e, 'salvar a ficha ' + nomeDe(id)); });
  };
  function nomeDe(id) { var f = APP.estado.fichas[id]; return f && f.d && f.d.nome ? '"' + String(f.d.nome).slice(0, 30) + '"' : ''; }
  /* ---------- erros do Firebase ----------
     Guarda os últimos (cartão "Erros do Firebase" na Mesa, com Copiar) e diz em português o que aconteceu, pelo código.
     O mesmo aviso não repete em menos de 1 minuto. */
  var EXPLICA = {
    'permission-denied': 'o Firebase não deixou (as regras coladas no console são antigas, ou essa conta não pode)',
    'resource-exhausted': 'acabou a cota grátis do Firebase de hoje. Volta sozinha por volta das 5 da manhã',
    'unavailable': 'sem conexão com o Firebase agora. Ele tenta de novo sozinho',
    'deadline-exceeded': 'o Firebase demorou demais pra responder. Ele tenta de novo sozinho',
    'invalid-argument': 'o site mandou um dado que o Firebase não aceita',
    'failed-precondition': 'o Firebase pediu um ajuste (índice, ou o site aberto em muitas abas)',
    'unauthenticated': 'a conta saiu. Entre de novo',
    'not-found': 'isso já tinha sido apagado'
  }, avisados = {};
  APP.estado.errosBanco = [];
  APP.explicaErro = function (cod) { return EXPLICA[cod] || ''; };
  APP.erroBanco = function (e, onde, quieto) {
    var E = APP.estado, cod = String((e && (e.code || e.name)) || 'erro').replace(/^(firestore|auth)\//, '');
    E.errosBanco = [{ em: Date.now(), onde: String(onde || 'banco'), cod: cod, msg: String(e && e.message || '').slice(0, 160) }].concat(E.errosBanco || []).slice(0, 12);
    /* regras antigas: o cartão da Mesa explica; ler a lista de quem entrou e a de mestres não atrapalha o jogo */
    if (cod === 'permission-denied' && (APP.gm || APP.visaoJog) && typeof regrasVelhas === 'function') regrasVelhas(true);
    if (quieto || (cod === 'permission-denied' && /^(pessoas|mestres)$/.test(onde))) { APP.render(); return; }
    var k = onde + ':' + cod; if (avisados[k] && Date.now() - avisados[k] < 60000) { APP.render(); return; }
    avisados[k] = Date.now();
    APP.toast('Firebase (' + onde + '): ' + (EXPLICA[cod] || cod) + '.' + (APP.gm ? ' Detalhes no cartão Erros do Firebase, na Mesa.' : ''));
    APP.render();
  };
  APP.enviarTudo = function () { Object.keys(fila).forEach(APP.enviar); };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') APP.enviarTudo(); });
  window.addEventListener('pagehide', function () { APP.enviarTudo(); });

  /* ---------- rotas ---------- */
  APP.rota = function () {
    var p = (location.hash || '').replace(/^#\/?/, '').split('/');
    if (p[0] === 'f' && p[1]) return { tela: 'ficha', id: p[1], aba: p[2] || 'combate' };
    if (p[0] === 'mesa') return { tela: 'mesa' };
    if (p[0] === 'mapa') return { tela: 'mapa' };
    if (p[0] === 'guia') return { tela: 'guia', aba: p[1] || '' };
    if (p[0] === 'livro') return { tela: 'livro', aba: p[1] || '' };
    if (p[0] === 'loja') return { tela: 'loja', aba: p[1] || 'vitrine' };
    if (p[0] === 'cel') return { tela: 'cel', c: p.slice(1).map(decodeURIComponent).join('/') };
    return { tela: 'inicio' };
  };
  APP.ir = function (h) { if (location.hash !== h) location.hash = h; else APP.render(); };
  window.addEventListener('hashchange', function () { APP.estado.folha = null; APP.render(); window.scrollTo(0, 0); });

  /* ---------- remendo do DOM: muda só o que mudou, sem perder foco nem texto digitado ---------- */
  function compativel(a, b) {
    return a.nodeType === b.nodeType && a.nodeName === b.nodeName && !(a.nodeType === 1 && a.getAttribute('data-key'));
  }
  function atributos(a, b) {
    var i, at;
    for (i = a.attributes.length - 1; i >= 0; i--) {
      at = a.attributes[i].name;
      if (at === 'open' && a.nodeName === 'DETAILS') continue;
      if (!b.hasAttribute(at)) a.removeAttribute(at);
    }
    for (i = 0; i < b.attributes.length; i++) {
      at = b.attributes[i];
      if (at.name === 'open' && a.nodeName === 'DETAILS') continue;
      if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    }
  }
  function formulario(a, b) {
    var foco = a === document.activeElement;
    if (a.nodeName === 'INPUT') {
      if (a.type === 'file') return;
      if (a.type === 'checkbox' || a.type === 'radio') { a.checked = b.hasAttribute('checked'); return; }
      var v = b.getAttribute('value') || '';
      if (!foco && a.value !== v) a.value = v;
    } else if (a.nodeName === 'TEXTAREA') {
      if (!foco && a.value !== b.value) a.value = b.value;
    } else if (a.nodeName === 'SELECT') {
      var o = b.querySelector('option[selected]'), sv = o ? o.getAttribute('value') : (b.options[0] && b.options[0].value);
      if (!foco && sv !== null && a.value !== sv) a.value = sv;
    }
  }
  function morfar(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    atributos(a, b);
    if (a.nodeName !== 'TEXTAREA') filhos(a, b);
    formulario(a, b);
  }
  function filhos(a, b) {
    var chaves = {}, i;
    for (i = 0; i < a.children.length; i++) { var k = a.children[i].getAttribute('data-key'); if (k) chaves[k] = a.children[i]; }
    var ak = a.firstChild, bk = b.firstChild;
    while (bk) {
      var prox = bk.nextSibling, alvo = null;
      var key = bk.nodeType === 1 && bk.getAttribute('data-key');
      if (key) { alvo = chaves[key]; if (alvo && alvo.nodeName !== bk.nodeName) alvo = null; if (alvo) delete chaves[key]; }
      else if (ak && compativel(ak, bk)) alvo = ak;
      if (alvo) {
        if (alvo !== ak) a.insertBefore(alvo, ak); else ak = ak.nextSibling;
        morfar(alvo, bk);
      } else a.insertBefore(bk, ak);
      bk = prox;
    }
    while (ak) { var nx = ak.nextSibling; a.removeChild(ak); ak = nx; }
  }
  /* o HTML novo é lido num <template>: lá as fotos não carregam nem decodificam; só a imagem que mudou de fato carrega na tela */
  var TPL = 'content' in document.createElement('template');
  APP.remendar = function (alvo, html) {
    if (TPL) { var tp = document.createElement('template'); tp.innerHTML = html; filhos(alvo, tp.content); return; }
    var t = document.createElement(alvo.nodeName === 'MAIN' ? 'div' : alvo.nodeName);
    t.innerHTML = html;
    filhos(alvo, t);
  };

  /* ---------- desenho ---------- */
  var pendente = false;
  APP.render = function () {
    if (pendente) return; pendente = true;
    (window.requestAnimationFrame || setTimeout)(function () { pendente = false; APP.desenhar(); });
  };
  APP.desenhar = function () {
    var E = APP.estado, r = APP.rota(), tela;
    if (E.modo === 'carregando') tela = APP.telas.carregando();
    else if (r.tela === 'guia' && APP.telas.guia) tela = APP.telas.guia(r);
    else if (r.tela === 'livro' && APP.telas.livro) tela = APP.telas.livro(r);
    else if (E.modo === 'entrada' || E.modo === 'erro') tela = APP.telas.entrada();
    else if (r.tela === 'ficha') tela = E.fichas[r.id] ? APP.telas.ficha(r.id, r.aba) : (E.carregou ? APP.telas.sumiu() : APP.telas.carregando());
    else if (r.tela === 'mesa' && APP.gm && APP.telas.mesa) tela = APP.telas.mesa();
    else if (r.tela === 'mapa' && APP.telas.mapa) tela = APP.telas.mapa();
    else if (r.tela === 'cel' && APP.telas.cel) tela = APP.telas.cel(r);
    else if (r.tela === 'loja' && APP.telas.loja) tela = APP.telas.loja(r);
    else tela = APP.telas.inicio();
    document.body.setAttribute('data-tela', E.modo === 'ok' ? r.tela : 'entrada');
    APP.remendar($('#topo'), APP.topo(r));
    APP.remendar($('#tela'), tela);
    APP.remendar($('#folha'), APP.folha());
    $('#folha').classList.toggle('aberta', !!E.folha);
    $('#flutua').hidden = E.modo !== 'ok' || r.tela === 'cel';
    /* rolagem secreta ligada: nada do mestre vai pros jogadores, então o botão de dado avisa */
    $('#flutua').classList.toggle('secreta', !!((APP.gm || APP.visaoJog) && E.secreta));
    APP.aposDesenhar.forEach(function (f) { f(r); });
  };

  APP.topo = function (r) {
    var E = APP.estado, h = APP.h;
    var nav = '';
    if (E.modo === 'ok') {
      var nl = APP.naoLidas ? APP.naoLidas() : 0, local = APP.banco && APP.banco.tipo === 'local';
      var quem = local ? 'Local' : String(E.user && E.user.nome || '').split(' ')[0];
      nav = '<nav class="nav">' +
        '<a class="nav-i' + (r.tela === 'inicio' || r.tela === 'ficha' ? ' on' : '') + '" href="#/">Fichas</a>' +
        '<a class="nav-i' + (r.tela === 'mapa' ? ' on' : '') + '" href="#/mapa">Mapa</a>' +
        '<a class="nav-i nav-cel' + (r.tela === 'cel' ? ' on' : '') + '" href="#/cel" aria-label="Celular' + (nl ? ', ' + nl + ' novas' : '') + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 18.5h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
        (nl ? '<b class="nav-n">' + (nl > 9 ? '9+' : nl) + '</b>' : '') + '</a>' +
        '<a class="nav-i nav-loja' + (r.tela === 'loja' ? ' on' : '') + '" href="#/loja" aria-label="Loja">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12.5H6.2L5 8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></a>' +
        (APP.gm ? '<a class="nav-i' + (r.tela === 'mesa' ? ' on' : '') + '" href="#/mesa">Mesa</a>' : '') +
        (APP.visaoJog ? '<button class="nav-i visao on" data-a="visao" title="Você está vendo como jogador. Toque pra voltar à visão de mestre.">Jogador</button>' : '') +
        '<button class="nav-i sair" data-a="sair" title="Sair (' + h(quem) + ')" aria-label="Sair"><i class="nav-u">' + h((quem || '?').charAt(0).toUpperCase()) + '</i><span>' + h(quem) + '</span></button>' +
        '</nav>';
    }
    return '<a class="marca" href="#/"><b class="marca-k">呪</b><span><i>Mesa </i><em>Camellia</em></span></a>' + nav;
  };

  APP.telas.carregando = function () {
    return '<div class="vazio"><div class="giro" aria-hidden="true"></div><p>Concentrando energia...</p></div>';
  };
  APP.telas.sumiu = function () {
    return '<div class="vazio"><p>Essa ficha não existe mais ou você não tem acesso.</p><a class="bt pri" href="#/">Voltar</a></div>';
  };
  /* três jeitos de entrar: Google, usuário e senha (pra quem tem controle dos pais no Google) e sem login */
  APP.telas.entrada = function () {
    var E = APP.estado, cfg = B.configurado(), h = APP.h, sen = E.comSenha;
    var form = '<form class="senha" data-a-submit="senha-entrar" autocomplete="on">' +
      '<label class="campo"><span>Usuário ou e-mail</span><input class="in" id="s-user" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" value="' + h(E.sUser || '') + '"></label>' +
      '<label class="campo"><span>Senha</span><input class="in" id="s-senha" name="password" type="password" autocomplete="current-password" minlength="6"></label>' +
      '<div class="linha"><button class="bt pri" type="submit"' + (E.ocupado ? ' disabled' : '') + '>Entrar</button>' +
      '<button class="bt fan" type="button" data-a="senha-criar"' + (E.ocupado ? ' disabled' : '') + '>Criar conta</button></div>' +
      '<p class="nota mini">Senha com 6 letras ou mais. Se usar só um nome de usuário (sem e-mail), anote a senha: não tem como recuperar.' +
      ' <button class="bt link" type="button" data-a="senha-esqueci">Esqueci a senha</button></p></form>';
    return '<section class="entrada">' +
      '<div class="entrada-k" aria-hidden="true"><i>領</i><i>域</i><i>展</i><i>開</i></div>' +
      '<h1 class="entrada-t">Mesa<br><em>Camellia</em></h1>' +
      '<p class="entrada-s">Ficha automática de Camellia RPG, mapa da mesa e celular dos personagens. Tudo salva sozinho e o mestre acompanha ao vivo.</p>' +
      (E.erro ? '<p class="aviso-erro" role="alert">' + h(E.erro) + '</p>' : '') +
      (cfg ? '<button class="bt pri grande" data-a="entrar-google"><span class="g-ico" aria-hidden="true">G</span>Entrar com o Google</button>' +
        '<button class="bt grande' + (sen ? ' on' : '') + '" data-a="com-senha" aria-expanded="' + (sen ? 'true' : 'false') + '">Usuário e senha (entrar ou criar conta)</button>' + (sen ? form : '')
        : '<p class="nota">O login online ainda não foi ligado neste site. Dá pra usar sem login enquanto isso.</p>') +
      '<button class="bt fan grande" data-a="entrar-local">Usar sem login (só neste aparelho)</button>' +
      '<p class="nota mini">Dentro do Discord ou do Instagram o login do Google não funciona. Abra no Chrome ou no Safari, ou use usuário e senha.</p>' +
      '<a class="guia-l" href="#/guia"><i aria-hidden="true">?</i>Como funciona o site</a>' +
      '<a class="guia-l" href="#/livro"><i aria-hidden="true">§</i>Regras do livro em tabelas</a>' +
      '</section>';
  };

  /* lista de rolagens (todos veem) */
  function kUso(r) { return /^Expansão de Domínio/.test(r.titulo || '') && r.acao === 'uso' ? '領域' : '術'; }
  APP.rolTot = function (r) { return '<div class="rol-tot">' + (r.acao === 'uso' ? '<span class="k">' + kUso(r) + '</span>' : r.acao === 'compra' ? '<span class="k">¥</span>' : APP.h(r.total)) + '</div>'; };
  /* "contra Fulano · DT 13 · acertou", "Desviar contra 17 · conseguiu", "em Fulano" */
  APP.rolAlvo = function (r) {
    var h = APP.h; if (!r.alvo || r.acao === 'compra') return '';
    if (r.acao === 'ataque') return '<em class="rol-a">contra ' + h(r.alvo) + (r.dt !== undefined ? ' · DT ' + h(r.dt) + ' · <b>' + (r.ok ? 'acertou' : 'errou') + '</b>' : '') + '</em>';
    if (r.acao === 'reacao') return '<em class="rol-a">contra o ataque de ' + h(r.alvo) + (r.dt !== undefined ? ' (' + h(r.dt) + ') · <b>' + (r.ok ? 'conseguiu' : 'não conseguiu') + '</b>' : '') + '</em>';
    if (r.acao === 'soltar') return '<em class="rol-a">pra sair do que ' + h(r.alvo) + ' fez' + (r.dt !== undefined ? ' · DT ' + h(r.dt) + ' · <b>' + (r.ok ? (r.condT > 0 ? 'soltou uma, falta ' + h(r.condT) : 'se soltou') : 'continua preso') + '</b>' : '') + '</em>';
    return '<em class="rol-a">em ' + h(r.alvo) + '</em>';
  };
  APP.feed = function (lista, limite) {
    var h = APP.h;
    var l = (APP.estado.secretas || []).concat(lista || []).sort(function (a, b) { return b.em - a.em; }).slice(0, limite || 40);
    if (!l.length) return '<p class="nota">Nenhuma rolagem ainda.</p>';
    return '<ol class="feed">' + l.map(function (r) {
      var hora = new Date(r.em); hora = ('0' + hora.getHours()).slice(-2) + ':' + ('0' + hora.getMinutes()).slice(-2);
      return '<li class="rol' + (r.critico ? ' crit' : '') + (r.secreta ? ' secreta' : '') + (r.acao === 'ataque' || r.acao === 'reacao' || r.acao === 'soltar' ? (r.ok ? ' deu' : ' naodeu') : '') + '" data-key="' + h(r.id || r.em) + '">' +
        APP.rolTot(r) +
        '<div class="rol-txt"><b>' + h(r.quem) + '</b> <span>' + h(r.titulo) + '</span>' + (r.secreta ? ' <i>secreta</i>' : '') +
        APP.rolAlvo(r) + (APP.golpeResumo && APP.golpeResumo(r) ? '<small class="rol-g">' + h(APP.golpeResumo(r)) + '</small>' : '') + '<small>' + h(r.texto) + (r.danoTxt ? ' · Dano: ' + h(r.danoTxt) : '') + '</small>' + (r.efeito ? '<small class="rol-ef">' + h(r.efeito) + '</small>' : '') + '</div><time>' + hora + '</time></li>';
    }).join('') + '</ol>';
  };

  /* ---------- folha de baixo ---------- */
  APP.folha = function () {
    var F = APP.estado.folha; if (!F) return '';
    var corpo = (APP.folhas[F.tipo] || function () { return ''; })(F);
    return '<div class="folha-fundo" data-a="fechar"></div><div class="folha-corpo' + (F.critico ? ' crit' : '') + '" role="dialog" aria-modal="true">' +
      '<button class="folha-x" data-a="fechar" aria-label="Fechar">×</button>' + corpo + '</div>';
  };
  APP.abrir = function (F) { APP.estado.folha = F; APP.render(); };
  APP.folhas = {
    rolagem: function (F) {
      var h = APP.h, r = F.r;
      return '<div class="res' + (r.critico ? ' crit' : '') + (F.flash ? ' flash' : '') + '">' +
        '<p class="res-tit">' + (F.outro ? h(r.quem) + ': ' : '') + h(r.titulo) + (r.secreta ? ' <i>(secreta)</i>' : '') + '</p>' +
        (F.flash ? '<p class="res-flash"><span class="k">黒閃</span> Flash Negro</p>' : r.critico ? '<p class="res-flash">Crítico</p>' : F.falha ? '<p class="res-flash falha">Falha crítica</p>' : '') +
        '<p class="res-tot" data-key="t' + h(r.em) + '">' + (r.acao === 'uso' ? '<span class="k">' + kUso(r) + '</span>' : h(r.total)) + '</p>' +
        (r.alvo ? '<p class="res-alvo' + (r.dt !== undefined ? (r.ok ? ' deu' : ' naodeu') : '') + '">' + APP.rolAlvo(r) + '</p>' : '') +
        (APP.golpeResumo && APP.golpeResumo(r) ? '<p class="res-g">' + h(APP.golpeResumo(r)) + '</p>' : '') +
        '<p class="res-txt">' + h(r.texto) + (r.danoTxt ? '<br>Dano: ' + h(r.danoTxt) : '') + '</p>' +
        (r.efeito ? '<p class="res-ef">' + h(r.efeito) + '</p>' : '') +
        (F.extra ? '<p class="res-extra">' + h(F.extra) + '</p>' : '') +
        (APP.reacaoHtml ? APP.reacaoHtml(r) : '') +
        (F.de ? '<button class="bt fan" data-a="rolar-de-novo">Rolar de novo</button>' : '') + '</div>';
    },
    dados: function (F) {
      var h = APP.h;
      var rap = ['1d4', '1d6', '1d8', '1d10', '1d12', '1d20', '2d10', '3d6'];
      return '<h3 class="folha-t">Rolar dados</h3>' +
        '<div class="rapidos">' + rap.map(function (x) { return '<button class="bt mini" data-a="rolar-expr" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div>' +
        '<form class="linha" data-a-submit="rolar-livre"><input class="in" id="expr" inputmode="text" autocomplete="off" placeholder="ex.: 2d10+3" value="' + h(F.expr || '') + '">' +
        '<button class="bt pri" type="submit">Rolar</button></form>' +
        (APP.gm ? '<label class="chk"><input type="checkbox" data-a-chk="secreta"' + (APP.estado.secreta ? ' checked' : '') + '><span>Rolagem secreta (só o mestre vê)</span></label>' : '');
    },
    valor: function (F) {
      var h = APP.h, f = APP.ficha(F.id), c = APP.c(F.id); if (!f) return '';
      var nomes = { pv: 'PV', pea: 'PEA', pe: 'PE' };
      var menos = F.rec === 'pv' ? 'Dano' : 'Gastar', mais = F.rec === 'pv' ? 'Curar' : 'Recuperar';
      return '<h3 class="folha-t">' + nomes[F.rec] + ' <small>' + c.atual[F.rec] + ' / ' + c[F.rec] + '</small></h3>' +
        '<input class="in grande" id="valor" type="number" inputmode="numeric" min="0" placeholder="quanto?">' +
        '<div class="linha">' +
        '<button class="bt perigo" data-a="valor-aplicar" data-v="-1">' + menos + '</button>' +
        '<button class="bt pri" data-a="valor-aplicar" data-v="1">' + mais + '</button></div>' +
        '<button class="bt fan" data-a="valor-cheio">Encher (descanso)</button>';
    },
    avisos: function (F) {
      var h = APP.h;
      return '<h3 class="folha-t">' + h(F.titulo) + '</h3><ul class="avisos">' + F.lista.map(function (a) { return '<li>' + h(a) + '</li>'; }).join('') + '</ul>' +
        (F.ir ? '<a class="bt pri" href="' + h(F.ir) + '" data-a="fechar">Abrir a ficha</a>' : '');
    },
    confirmar: function (F) {
      var h = APP.h;
      return '<h3 class="folha-t">' + h(F.titulo) + '</h3><p>' + h(F.texto) + '</p>' +
        '<div class="linha"><button class="bt fan" data-a="fechar">Cancelar</button>' +
        '<button class="bt perigo" data-a="' + h(F.acao) + '" data-v="' + h(F.v) + '">' + h(F.botao || 'Confirmar') + '</button></div>';
    }
  };

  /* ---------- toast e efeitos ---------- */
  var tt;
  APP.toast = function (msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 3200);
  };
  var tfx;
  APP.efeito = function (qual) {
    var b = document.body;
    b.classList.remove('fx-rolar', 'fx-flash', 'fx-gasto', 'fx-dano');
    void b.offsetWidth;
    b.classList.add('fx-' + qual);
    clearTimeout(tfx); tfx = setTimeout(function () { b.classList.remove('fx-' + qual); }, qual === 'flash' ? 1400 : 700);
    if (navigator.vibrate && qual === 'flash') try { navigator.vibrate([30, 40, 60]); } catch (e) { }
  };

  /* ---------- rolagens ---------- */
  /* 'em' nunca repete neste aparelho: a marca do golpe (uid + em) tem que ser única, mesmo com várias rolagens no mesmo milissegundo */
  var emAntes = 0;
  APP.rolagem = function (id, titulo, res, opt) {
    opt = opt || {};
    var E = APP.estado, f = id ? APP.ficha(id) : null, em = Math.max(Date.now(), emAntes + 1); emAntes = em;
    var r = {
      uid: E.user ? E.user.uid : 'local',
      quem: f ? (f.d.nome || 'Sem nome') : (E.user ? E.user.nome : 'Você'),
      ficha: id || '', titulo: String(titulo).slice(0, 80),
      texto: String(res.texto).slice(0, 300), total: Number(res.total) || 0,
      em: em, critico: !!(res.critico || opt.flash)
    };
    if (res.falha) r.texto = (r.texto + ' · falha crítica').slice(0, 300);
    if (opt.acao) r.acao = String(opt.acao).slice(0, 12);
    if (opt.efeito) r.efeito = String(opt.efeito).slice(0, 300);
    if (opt.fx) r.fx = String(opt.fx).slice(0, 12);
    /* ataque completo: o que acontece no alvo se ele não se livrar (ataque.js aplica) */
    if (opt.danoTxt) { r.dano = Math.max(0, Math.round(Number(opt.dano) || 0)); r.danoTxt = String(opt.danoTxt).slice(0, 120); }
    if (opt.cond) { r.cond = String(opt.cond).slice(0, 20); r.condT = Math.max(0, Math.min(20, Math.round(Number(opt.condT) || 0))); }
    if (opt.cont) r.cont = String(opt.cont).slice(0, 40);
    if (opt.emp) r.emp = Math.max(0, Math.min(10, Math.round(Number(opt.emp) || 0)));
    if (opt.tec) r.tec = true;
    if (opt.ap) r.ap = true;
    if (opt.vamp) r.vamp = Math.max(0, Math.min(100, Math.round(Number(opt.vamp) || 0)));
    if (opt.sr) r.sr = true;
    if (opt.quem && !f) r.quem = String(opt.quem).slice(0, 40);
    if (opt.alvo && opt.alvo.nome) {
      r.alvo = String(opt.alvo.nome).slice(0, 40); r.alvoId = String(opt.alvo.id || '').slice(0, 40);
      /* ataque acerta e reação dá certo com total >= DT (no empate a reação ganha); crítico (20, 9+9 ou 8+8) sempre dá, 2 natural nunca */
      if (opt.alvo.dt !== undefined && opt.alvo.dt !== null) { r.dt = Number(opt.alvo.dt) || 0; r.ok = res.falha ? false : res.critico ? true : r.total >= r.dt; }
    }
    var secreta = (APP.gm || APP.visaoJog) && E.secreta;
    if (secreta) { E.secretas = [Object.assign({ secreta: true }, r)].concat(E.secretas).slice(0, 20); }
    else if (APP.banco) mandar(r);
    E.ultima = r;
    /* no mapa a rolagem aparece grande no meio (combate.js), sem abrir a folha */
    /* ataque que acertou: quem manda no alvo reage ou leva (ataque.js) */
    var resolver = function () { if (r.acao === 'ataque' && APP.resolver) APP.resolver(Object.assign({ secreta: secreta }, r), true); };
    if (!opt.semPalco && APP.palco && APP.palco(Object.assign({ secreta: secreta }, r), { falha: !!res.falha, flash: !!opt.flash, extra: opt.extra || '' })) { resolver(); return r; }
    resolver();
    if (opt.quieto) { APP.render(); return r; }
    APP.estado.folha = { tipo: 'rolagem', r: Object.assign({ secreta: secreta }, r), flash: !!opt.flash, critico: r.critico, falha: !!res.falha, extra: opt.extra || '', de: opt.de };
    APP.efeito(r.critico ? 'flash' : 'rolar');
    APP.render();
    return r;
  };
  /* manda a rolagem. Se as regras do console ainda forem as velhas (só os campos básicos), o resto do golpe vai escondido no fim do texto */
  var BASE = ['uid', 'quem', 'ficha', 'titulo', 'texto', 'total', 'em', 'critico'];
  var EXTRA = ['acao', 'alvo', 'alvoId', 'dt', 'ok', 'fx', 'dano', 'danoTxt', 'cond', 'condT', 'cont', 'emp', 'tec', 'ap', 'vamp', 'sr'], SEP = '\u2063';
  /* regras do console velhas: a Mesa mostra o cartão pra copiar as novas (sem aviso solto: o site funciona assim mesmo) */
  function regrasVelhas(sim) {
    try { if (sim) localStorage.setItem('cam:regras', '1'); else localStorage.removeItem('cam:regras'); } catch (e) { }
    if (!!APP.estado.regrasVelhas !== !!sim) { APP.estado.regrasVelhas = !!sim; APP.render(); }
  }
  try { APP.estado.regrasVelhas = localStorage.getItem('cam:regras') === '1'; } catch (e) { }
  /* o console velho só aceita os campos básicos e o texto até 300: o golpe (alvo, dano, condição...) vai em JSON depois de um separador invisível.
     Quem lê tira de volta (APP.desempacotar), então o dano entra sozinho igual com as regras novas */
  function empacotar(r) {
    var v = {}, x = {};
    BASE.forEach(function (k) { if (r[k] !== undefined) v[k] = r[k]; });
    EXTRA.forEach(function (k) { if (r[k] !== undefined && r[k] !== '') x[k] = r[k]; });
    var pac = function () { return SEP + JSON.stringify(x); };
    /* cabe em 300 com folga pro texto: encurta o que é só pra ler */
    if (pac().length > 240 && x.danoTxt) x.danoTxt = String(x.dano || 1);
    ['fx', 'alvo'].forEach(function (k) { if (pac().length > 240) delete x[k]; });
    var p = pac();
    v.texto = String(r.texto || '').slice(0, Math.max(0, 300 - p.length)) + p;
    return v;
  }
  APP.desempacotar = function (r) {
    var i = r && typeof r.texto === 'string' ? r.texto.indexOf(SEP) : -1; if (i < 0) return r;
    var x = null; try { x = JSON.parse(r.texto.slice(i + 1)); } catch (e) { }
    r.texto = r.texto.slice(0, i);
    if (x && typeof x === 'object') EXTRA.forEach(function (k) {
      var t = typeof x[k]; if (r[k] === undefined && (t === 'string' || t === 'number' || t === 'boolean')) r[k] = t === 'string' ? x[k].slice(0, k === 'danoTxt' ? 120 : 40) : x[k];
    });
    return r;
  };
  /* recusou nesta sessão: as próximas já vão do jeito velho (sem esperar duas recusas), e a cada 2 minutos tenta de novo o jeito novo */
  var velhasEm = 0;
  function mandar(r) {
    var negou = function (e) { return e && e.code === 'permission-denied'; }, extra = Object.keys(r).length > BASE.length;
    var rolar = function (x) { return Promise.resolve().then(function () { return APP.banco.rolar(x); }); };
    if (extra && velhasEm && Date.now() - velhasEm < 120000) { rolar(empacotar(r)).catch(function (e) { APP.erroBanco(e, 'rolagem'); }); return; }
    rolar(r).then(function () { if (extra) { velhasEm = 0; if (APP.estado.regrasVelhas) regrasVelhas(false); } }, function (e) { throw e; }).catch(function (e) {
      /* regras sem os campos mais novos. Se quem atacou já aplicou (ap), vai sem nenhum campo do golpe,
         pra ninguém aplicar de novo; senão, só sem tec e ap */
      if (!negou(e) || !(r.tec || r.ap || r.vamp || r.sr)) throw e;
      var s = Object.assign({}, r), tira = r.ap ? ['tec', 'ap', 'vamp', 'sr', 'dano', 'danoTxt', 'cond', 'condT', 'cont', 'emp'] : ['tec', 'vamp', 'sr'];
      tira.forEach(function (k) { delete s[k]; });
      if (r.ap && APP.golpeResumo && APP.golpeResumo(r)) s.texto = (s.texto + ' · ' + APP.golpeResumo(r)).slice(0, 300);
      return rolar(s);
    }).catch(function (e) {
      if (!(negou(e) && extra)) throw e;
      velhasEm = Date.now();
      if (APP.gm || APP.visaoJog) regrasVelhas(true);
      return rolar(empacotar(r));
    }).catch(function (e) { APP.erroBanco(e, 'rolagem'); });
  }
  APP.rolarExpr = function (id, titulo, expr, opt) {
    var res = R.rolar(expr);
    if (!res) { APP.toast('Não entendi: ' + expr); return null; }
    opt = Object.assign({ de: { id: id, titulo: titulo, expr: expr } }, opt || {});
    if (opt.bonus) { res.total += opt.bonus; res.texto = res.texto.replace(/ = -?\d+$/, '') + ' + ' + opt.bonus + ' = ' + res.total; }
    if (opt.dobrar) { res.total *= 2; res.texto += ' × 2 = ' + res.total; }
    return APP.rolagem(id, titulo, res, opt);
  };
  APP.rolarTeste = function (id, titulo, valor, bonus, opt) {
    var res = R.teste(valor, bonus);
    return APP.rolagem(id, titulo, res, Object.assign({ de: { id: id, titulo: titulo, teste: [valor, bonus || 0], opt: opt } }, opt || {}));
  };

  /* muda PV/PEA/PE. gasto=true respeita o mínimo de PEA. Devolve false se não deu. */
  APP.status = function (id, rec, delta, gasto) {
    var f = APP.ficha(id), c = APP.c(id); if (!f || !c) return false;
    var r = R.mudar(f.d, c, rec, delta, gasto);
    if (r.erro) { APP.toast(r.erro); return false; }
    var o = {}; o['d.dano.' + rec] = r.dano;
    if (r.eventos.indexOf('premorte') >= 0) { o['d.cond.premorte'] = true; APP.toast('PV zerado: Reflexão Pré-Morte, 3 turnos.'); }
    if (r.eventos.indexOf('desmaio') >= 0) { o['d.cond.desmaiado'] = true; APP.toast('PE zerado: desmaia por 2 rodadas e volta com metade.'); }
    if (r.eventos.indexOf('morte') >= 0) APP.toast('Golpe único de 60 ou mais: morte.');
    if (rec === 'pv' && r.atual > 0 && f.d.cond && f.d.cond.premorte) o['d.cond.premorte'] = null;
    /* preso com Vampirismo: quem prendeu recupera parte do PV que saiu */
    var vp = rec === 'pv' && delta < 0 && APP.vampiro ? APP.vampiro(id, r.dano - R.n(f.d.dano && f.d.dano.pv), o) : null;
    APP.mexer(id, o);
    if (vp) APP.toast(vp.nome + ' recupera ' + vp.q + ' PV (Vampirismo).');
    APP.efeito(delta < 0 ? (rec === 'pv' ? 'dano' : 'gasto') : 'rolar');
    return true;
  };

  /* ---------- ações gerais ---------- */
  var A = APP.acoes;
  A.fechar = function () { APP.estado.folha = null; APP.render(); };
  A.sair = function () {
    if (APP.banco && APP.banco.tipo === 'local') {
      if (!B.configurado()) { APP.toast('Modo local: tudo fica salvo neste aparelho.'); return; }
      localStorage.removeItem('cam:modo'); location.reload(); return;
    }
    APP.enviarTudo();
    APP.banco.sair().then(function () { location.hash = '#/'; location.reload(); });
  };
  A['entrar-local'] = function () { localStorage.setItem('cam:modo', 'local'); comecar(new B.Local()); };
  A['com-senha'] = function () {
    APP.estado.comSenha = !APP.estado.comSenha; APP.estado.erro = ''; APP.render();
    if (APP.estado.comSenha) setTimeout(function () { var i = $('#s-user'); i && i.focus(); }, 60);
  };
  function erroLogin(e) {
    var c = e && e.code;
    return c === 'usuario-curto' ? 'O usuário precisa de 3 letras ou números.'
      : c === 'auth/email-already-in-use' ? 'Esse usuário já existe. Toque em Entrar.'
      : c === 'auth/invalid-credential' || c === 'auth/wrong-password' || c === 'auth/user-not-found' || c === 'auth/invalid-login-credentials' ? 'Usuário ou senha errados. Se ainda não tem conta, toque em Criar conta.'
      : c === 'auth/weak-password' ? 'Senha fraca: use 6 letras ou mais.'
      : c === 'auth/invalid-email' ? 'Esse e-mail não parece certo.'
      : c === 'auth/too-many-requests' ? 'Muitas tentativas. Espere um pouco e tente de novo.'
      : c === 'auth/missing-password' ? 'Falta a senha.'
      : c === 'auth/network-request-failed' ? 'Sem internet. Tente de novo.'
      : c === 'auth/operation-not-allowed' ? 'O login com senha ainda não foi ativado no Firebase.'
      : c === 'auth/unauthorized-domain' ? 'Este endereço ainda não foi liberado no Firebase (Domínios autorizados).'
      : 'Não consegui entrar (' + (c || 'erro') + ').';
  }
  function comSenha(criar) {
    if (!fire || APP.estado.ocupado) return;
    var u = (($('#s-user') || {}).value || '').trim(), sn = ($('#s-senha') || {}).value || '';
    APP.estado.sUser = u;
    if (!u || !sn) { APP.estado.erro = 'Preencha usuário e senha.'; APP.render(); return; }
    if (criar && sn.length < 6) { APP.estado.erro = 'Senha fraca: use 6 letras ou mais.'; APP.render(); return; }
    APP.estado.erro = ''; APP.estado.ocupado = true; APP.render();
    fire.entrarSenha(u, sn, criar).then(function () { APP.estado.ocupado = false; }, function (e) {
      APP.estado.ocupado = false; APP.estado.erro = erroLogin(e); APP.render();
    });
  }
  A['senha-entrar'] = function () { comSenha(false); };
  A['senha-criar'] = function () { comSenha(true); };
  A['senha-esqueci'] = function () {
    var u = (($('#s-user') || {}).value || '').trim();
    if (u.indexOf('@') < 1) { APP.estado.erro = 'Só dá pra recuperar se a conta foi criada com e-mail. Escreva o e-mail no campo de usuário.'; APP.render(); return; }
    fire.recuperar(u).then(function () { APP.estado.erro = ''; APP.toast('Mandei um e-mail pra trocar a senha.'); APP.render(); },
      function (e) { APP.estado.erro = erroLogin(e); APP.render(); });
  };
  A['entrar-google'] = function () {
    if (!fire) return;
    APP.estado.erro = '';
    fire.entrar().catch(function (e) {
      var c = e && e.code;
      if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
      APP.estado.erro = c === 'auth/unauthorized-domain' ? 'Este endereço ainda não foi liberado no Firebase (Domínios autorizados).'
        : c === 'auth/network-request-failed' ? 'Sem internet. Tente de novo.'
        : c === 'auth/operation-not-allowed' ? 'O login do Google ainda não foi ativado no Firebase.'
        : 'Não consegui entrar (' + (c || 'erro') + ').';
      APP.render();
    });
  };
  A.dados = function () { APP.abrir({ tipo: 'dados' }); setTimeout(function () { var i = $('#expr'); i && i.focus(); }, 60); };
  A['rolar-expr'] = function (v) { var r = APP.rota(); APP.rolarExpr(r.tela === 'ficha' ? r.id : '', 'Rolagem ' + v, v); };
  A['rolar-livre'] = function () { var v = ($('#expr') || {}).value || ''; if (v.trim()) A['rolar-expr'](v.trim()); };
  A['rolar-de-novo'] = function () {
    var de = APP.estado.folha && APP.estado.folha.de; if (!de) return;
    if (de.teste) APP.rolarTeste(de.id, de.titulo, de.teste[0], de.teste[1], de.opt);
    else APP.rolarExpr(de.id, de.titulo, de.expr, { de: de });
  };

  /* ---------- eventos ---------- */
  function fichaDe(el) { var x = el.closest('[data-f]'); return x ? x.getAttribute('data-f') : APP.rota().id; }
  APP.fichaDe = fichaDe;
  function valorCampo(el) {
    var t = el.getAttribute('data-t');
    if (t === 'bool') return !!el.checked;
    if (t === 'num') { var v = el.value === '' ? 0 : Number(el.value); return isFinite(v) ? v : 0; }
    return el.value;
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]'); if (!el) return;
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'LABEL' || el.disabled) return;
    var a = el.getAttribute('data-a');
    if (!A[a]) return;
    if (el.tagName !== 'A') e.preventDefault();
    A[a](el.getAttribute('data-v'), el.getAttribute('data-n'), el, e);
  });
  document.addEventListener('submit', function (e) {
    var a = e.target.getAttribute('data-a-submit'); if (!a) return;
    e.preventDefault(); A[a] && A[a](null, null, e.target, e);
  });
  function campo(e) {
    var el = e.target;
    if (el.hasAttribute('data-k')) {
      var id = fichaDe(el), v = valorCampo(el);
      if (el.type === 'number' && el.getAttribute('data-t') === 'num') {
        var mn = el.getAttribute('min'), mx = el.getAttribute('max');
        if (e.type === 'change') { if (mn !== null && v < +mn) v = +mn; if (mx !== null && v > +mx) v = +mx; }
      }
      APP.set(id, el.getAttribute('data-k'), v);
      return;
    }
    if (el.hasAttribute('data-raiz') && e.type !== 'input') { var o = {}; o[el.getAttribute('data-raiz')] = valorCampo(el); APP.mexer(fichaDe(el), o); return; }
    if (el.hasAttribute('data-mestre')) { APP.notaMestre && APP.notaMestre(el.getAttribute('data-mestre'), el.value); return; }
    if (el.hasAttribute('data-a-chk') && e.type === 'change') { var k = el.getAttribute('data-a-chk'); A[k] && A[k](el.checked, null, el, e); return; }
    if (el.hasAttribute('data-a-mudar') && e.type === 'change') { var m = el.getAttribute('data-a-mudar'); A[m] && A[m](el.value, null, el, e); return; }
    if (el.hasAttribute('data-arquivo') && e.type === 'change') { var q = el.getAttribute('data-arquivo'); A[q] && A[q](el.files && el.files[0], null, el, e); el.value = ''; }
  }
  document.addEventListener('input', function (e) { if (e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') campo(e); });
  document.addEventListener('change', campo);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && APP.estado.folha) A.fechar(); });
  A.secreta = function (v) { APP.estado.secreta = !!v; APP.render(); };

  /* ---------- arquivos: foto e importação ---------- */
  /* reduz uma imagem (arquivo ou endereço) pra JPEG. quadrado=true corta o meio (peça do mapa) */
  APP.reduzirImg = function (fonte, lado, quadrado, q) {
    return new Promise(function (ok, erro) {
      var arq = typeof fonte !== 'string';
      if (arq && (!fonte || !/^image\//.test(fonte.type))) { erro(new Error('Escolha uma imagem.')); return; }
      var url = arq ? URL.createObjectURL(fonte) : fonte, im = new Image();
      im.onload = function () {
        var w = im.naturalWidth || im.width, hh = im.naturalHeight || im.height, sx = 0, sy = 0, sw = w, sh = hh;
        if (quadrado) { var m = Math.min(w, hh); sx = (w - m) / 2; sy = (hh - m) / 2; sw = sh = m; }
        var k = Math.min(1, lado / Math.max(sw, sh));
        var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
        var cx = cv.getContext('2d'); cx.fillStyle = '#10101a'; cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
        if (arq) URL.revokeObjectURL(url);
        ok({ url: cv.toDataURL('image/jpeg', q || 0.78), w: cv.width, h: cv.height });
      };
      im.onerror = function () { if (arq) URL.revokeObjectURL(url); erro(new Error('Não consegui abrir essa imagem.')); };
      im.src = url;
    });
  };
  /* foto da ficha: 256 px bastam pro tamanho em que ela aparece; a ficha inteira vai pros outros a cada mudança, então foto leve deixa o ao vivo rápido */
  APP.reduzirFoto = function (arq) { return APP.reduzirImg(arq, 256, false, .72).then(function (r) { return r.url; }); };
  /* fotos antigas (400 px) ficam menores uma vez, no aparelho de quem manda na ficha */
  var encolhendo = {};
  function encolherFotos() {
    var E = APP.estado, eu = E.user && E.user.uid;
    Object.keys(E.fichas).forEach(function (id) {
      var f = E.fichas[id], ft = f && f.d && f.d.foto;
      if (!ft || ft.length < 40000 || encolhendo[id] || !APP.pode(f) || !(f.dono === eu || (APP.banco && APP.banco.tipo === 'local'))) return;
      encolhendo[id] = true;
      APP.reduzirImg(ft, 256, false, .72).then(function (r) { if (r.url.length < ft.length && APP.ficha(id) && APP.ficha(id).d.foto === ft) APP.set(id, 'foto', r.url); }, function () { });
    });
  }
  APP.novaFicha = function (tipo, d) {
    var E = APP.estado;
    var npc = tipo !== 'pj';
    var doc = { dono: E.user.uid, donoNome: E.user.nome, tipo: npc ? 'npc' : 'pj', visivel: false, d: d || R.nova(tipo), atualizadoEm: Date.now() };
    if (!npc && !doc.d.jogador) doc.d.jogador = E.user.nome === 'Você' ? '' : E.user.nome;
    return APP.banco.criar(doc).then(function (id) {
      E.fichas[id] = E.fichas[id] || doc;
      return id;
    }, function (e) { APP.toast('Não consegui criar: ' + (e.code || e.message)); throw e; });
  };
  A.nova = function (v) {
    var tipo = v === 'npc' || v === 'npc-maldicao' ? v : 'pj';
    if (tipo !== 'pj' && !APP.gm) return;
    APP.novaFicha(tipo).then(function (id) { APP.ir('#/f/' + id + '/ficha'); });
  };
  A.importar = function (arq) {
    if (!arq) return;
    var leitor = new FileReader();
    leitor.onload = function () {
      var r;
      try { r = R.importar(JSON.parse(leitor.result)); } catch (e) { APP.toast(e.message || 'Arquivo inválido.'); return; }
      var tipo = r.tipo === 'npc' && APP.gm ? 'npc' : 'pj';
      APP.novaFicha(tipo, r.d).then(function (id) {
        if (r.avisos.length) APP.abrir({ tipo: 'avisos', titulo: 'Ficha importada. Confira:', lista: r.avisos, ir: '#/f/' + id });
        else { APP.toast('Ficha importada.'); APP.ir('#/f/' + id); }
      });
    };
    leitor.readAsText(arq);
  };

  /* ---------- início ---------- */
  var fire = null;
  function comecar(banco) {
    APP.banco = banco;
    APP.estado.modo = 'carregando'; APP.render();
    var parar = null;
    banco.iniciar(function (s) {
      if (APP.banco !== banco) return;
      if (parar) { parar(); parar = null; }
      if (s.modo !== 'ok') {
        APP.estado.modo = s.modo; APP.estado.erro = s.erro || APP.estado.erro; APP.gm = false; APP.visaoJog = false;
        APP.estado.fichas = {}; APP.estado.rolagens = []; APP.estado.combate = null;
        APP.estado.tokens = {}; APP.estado.dominios = {}; APP.estado.msgs = []; APP.estado.linhas = {}; APP.estado.linhasOk = false; APP.estado.mapa = null; APP.estado.fundo = null; APP.estado.cel = {};
        APP.estado.pessoas = {}; APP.estado.mestres = {}; APP.estado.ajuda = {}; APP.estado.loja = {};
        APP.render(); return;
      }
      APP.estado.modo = 'ok'; APP.estado.user = s.user; APP.estado.carregou = false;
      /* visão de jogador: o mestre vê o site como os jogadores (o aparelho dele continua fazendo o serviço de mestre) */
      var vj = ''; try { vj = localStorage.getItem('cam:visao'); } catch (e) { }
      APP.visaoJog = !!s.gm && vj === 'jogador'; APP.gm = !!s.gm && !APP.visaoJog;
      parar = banco.ouvir({
        fichas: function (m) {
          Object.keys(fila).forEach(function (id) { if (m[id]) Object.keys(fila[id]).forEach(function (k) { B.por(m[id], k, fila[id][k]); }); });
          APP.estado.fichas = m; APP.estado.carregou = true; APP.aoFichas && APP.aoFichas(); APP.render();
          setTimeout(encolherFotos, 1500);
        },
        rolagens: function (l) { l.forEach(APP.desempacotar); var antes = APP.estado.rolagens; APP.estado.rolagens = l; APP.aoRolagens && APP.aoRolagens(l, antes); APP.aoCompras && APP.aoCompras(l); APP.render(); },
        combate: function (c) { var antes = APP.estado.combate; APP.estado.combate = c; APP.aoCombate && APP.aoCombate(c, antes); APP.render(); },
        mestre: function (n) { APP.mestre = { texto: n.texto || '', nomes: n.nomes || {} }; APP.render(); },
        mapa: function (m) { APP.estado.mapa = m; APP.render(); },
        fundo: function (f) { APP.estado.fundo = f; APP.render(); },
        tokens: function (t) {
          /* a peça 'dom' (Expansão de Domínio aberta) não é peça do mapa: vira o tema do mapa pra todo mundo */
          var tk = {}, dm = {};
          Object.keys(t || {}).forEach(function (k) { if (t[k] && t[k].tipo === 'dom') dm[k] = t[k]; else tk[k] = t[k]; });
          APP.estado.tokens = tk; APP.estado.dominios = dm; APP.aoTokens && APP.aoTokens(); APP.render();
        },
        cenas: function (c) { APP.estado.cenas = c; APP.render(); },
        guardadas: function (g) { APP.estado.guardadas = g; APP.render(); },
        cel: function (c) { APP.estado.cel = c || {}; APP.render(); },
        linhas: function (l) { APP.estado.linhas = l; APP.estado.linhasOk = true; APP.render(); },
        msgs: function (l) { var antes = APP.estado.msgs; APP.estado.msgs = l; APP.aoMsgs && APP.aoMsgs(l, antes); APP.render(); },
        pessoas: function (m) { APP.estado.pessoas = m; APP.render(); },
        ajuda: function (m) { APP.estado.ajuda = m || {}; APP.render(); },
        loja: function (m) { APP.estado.loja = m || {}; APP.aoLoja && APP.aoLoja(); APP.render(); },
        mestres: function (m) { APP.estado.mestres = m; APP.render(); },
        virouMestre: function (sim) {
          /* recarrega uma vez só (se as regras do console estiverem velhas, não fica em laço) */
          var ult = String(sessionStorage.getItem('cam:virou') || '').split(':');
          if (ult[0] === String(sim) && Date.now() - Number(ult[1]) < 30000) return;
          sessionStorage.setItem('cam:virou', sim + ':' + Date.now());
          APP.toast(sim ? 'Você virou mestre. Abrindo a Mesa...' : 'Você não é mais mestre.');
          setTimeout(function () { location.reload(); }, 1200);
        },
        erro: function (e, onde) { APP.erroBanco(e, onde || 'banco'); }
      });
    });
  }
  /* ---------- versão nova do site ----------
     O celular guarda a cópia velha do site. O versao.json (lido sem cache) diz qual é a última:
     se ao abrir já tem outra, recarrega sozinho uma vez; com o site aberto, mostra o aviso "Atualizar". */
  var meta = document.querySelector('meta[name="versao"]'), novaV = '';
  APP.versao = meta ? meta.content : '';
  function irPara(v) {
    try { sessionStorage.setItem('cam:foi', v); } catch (e) { }
    APP.enviarTudo();
    setTimeout(function () { location.replace(location.pathname + '?v=' + encodeURIComponent(v) + location.hash); }, 500);
  }
  APP.conferirVersao = function (abrindo) {
    if (!APP.versao || !g.fetch) return;
    fetch('versao.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.v || String(j.v) === APP.versao) return;
      novaV = String(j.v);
      var foi = ''; try { foi = sessionStorage.getItem('cam:foi'); } catch (e) { }
      if (abrindo && foi !== novaV) { irPara(novaV); return; }
      var el = $('#nova'); if (el) el.hidden = false;
    }).catch(function () { });
  };
  A.atualizar = function () { if (novaV) irPara(novaV); else location.reload(); };

  APP.iniciar = function () {
    APP.conferirVersao(true);
    setInterval(function () { APP.conferirVersao(); }, 180000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) APP.conferirVersao(); });
    var querLocal = localStorage.getItem('cam:modo') === 'local';
    if (B.configurado() && !querLocal) { fire = new B.Fire(); comecar(fire); }
    else comecar(new B.Local());
  };
  APP.usarGoogle = function () { localStorage.removeItem('cam:modo'); location.reload(); };
})(window);
