/* Tela do mestre: fichas ao vivo, iniciativa, rolagens, NPCs e anotações. */
(function (g) {
  'use strict';
  var APP = g.APP, R = g.REGRAS, A = APP.acoes, U = APP.ui, h = APP.h, n = R.n;

  function combate() { var c = APP.estado.combate; return c && c.ordem ? c : { rodada: 1, turno: 0, ordem: [] }; }
  function gravarCombate(c) {
    /* ini marca o combate (a recarga, as ações da vez e a explicação são deste combate); aula = o mestre mandou a explicação pra todos */
    var C0 = APP.estado.combate;
    if (c && c.ordem.length) { c.ini = c.ini || (C0 && C0.ini) || Date.now(); if (!c.aula && C0 && C0.aula) c.aula = C0.aula; }
    APP.estado.combate = c && c.ordem.length ? c : null;
    APP.render();
    APP.banco.combate(APP.estado.combate).catch(function (e) { APP.toast('Não salvou a iniciativa: ' + (e.code || e.message)); });
  }
  function nomeIni(o) { return APP.gm && APP.mestre.nomes[o.id] ? APP.mestre.nomes[o.id] : o.nome; }

  function iniciativa(editar) {
    var C = combate();
    if (!C.ordem.length && !editar) return '';
    var li = C.ordem.map(function (o, i) {
      var f = APP.ficha(o.id), c = f ? APP.c(o.id) : null;
      return '<li class="ini-i' + (i === C.turno ? ' vez' : '') + '" data-key="i' + h(o.id) + '">' +
        '<span class="ini-n">' + (i + 1) + '</span><div class="ini-t"><b>' + h(nomeIni(o)) + '</b>' + (i === C.turno && APP.vezTerminou && APP.vezTerminou(o.id) ? ' <span class="tag cam">terminou</span>' : '') +
        (c && editar ? U.miniBarras(c) : '') + '</div>' +
        (editar ? '<input class="in ini-vel" type="number" inputmode="numeric" data-ini-vel="' + h(o.id) + '" value="' + n(o.vel) + '" aria-label="Velocidade">' +
          '<button class="bt mini menos" data-a="ini-tirar" data-v="' + h(o.id) + '" aria-label="Tirar">×</button>' : '<span class="ini-vel-l">' + n(o.vel) + '</span>') + '</li>';
    }).join('');
    var corpo = (C.ordem.length ? '<ol class="ini">' + li + '</ol>' : '<p class="nota">Ninguém na iniciativa.</p>');
    if (editar) {
      var fora = Object.keys(APP.estado.fichas).filter(function (id) { return !C.ordem.some(function (o) { return o.id === id; }); });
      corpo += '<div class="linha bts">' +
        '<button class="bt pri" data-a="ini-prox"' + (C.ordem.length ? '' : ' disabled') + '>Próximo turno</button>' +
        '<button class="bt fan" data-a="ini-ordenar">Ordenar</button>' +
        '<button class="bt perigo" data-a="ini-fim"' + (C.ordem.length ? '' : ' disabled') + '>Encerrar</button></div>' +
        (C.ordem.length ? '<button class="bt fan mini" data-a="aula-todos">Mostrar a explicação do turno pra todos</button>' : '');
      if (fora.length) corpo += '<div class="linha"><select class="in" id="ini-add" aria-label="Quem entra">' + fora.map(function (id) {
        return '<option value="' + h(id) + '">' + h(APP.nome(APP.ficha(id), id)) + ' (vel ' + APP.c(id).vel + ')</option>';
      }).join('') + '</select><button class="bt" data-a="ini-add">Entrar</button></div>' +
        '<button class="bt fan mini" data-a="ini-todos">Todos os jogadores</button>';
    }
    return U.cartao('巡', 'Iniciativa', corpo, 'ini-c', C.ordem.length ? '<span class="tag">rodada ' + n(C.rodada, 1) + '</span>' : '');
  }
  APP.telas.iniciativaLeitura = function () { return iniciativa(false); };

  function cartaoVivo(id, f) {
    var c = APP.c(id), d = f.d, C = combate();
    var st = ['pv', 'pea', 'pe'].filter(function (r) { return !(r === 'pv' && c.semPV); }).map(function (r) {
      return '<div class="mc-st"><span class="mc-r ' + r + '">' + r.toUpperCase() + '</span><b>' + c.atual[r] + '<small>/' + c[r] + '</small></b>' +
        U.barra(r, c.atual[r], c[r]) +
        '<button class="bt mini menos" data-a="st" data-v="' + r + '" data-n="-5">−5</button>' +
        '<button class="bt mini menos" data-a="st" data-v="' + r + '" data-n="-1">−1</button>' +
        '<button class="bt mini" data-a="st" data-v="' + r + '" data-n="1">+1</button></div>';
    }).join('');
    var conds = Object.keys(d.cond || {}).filter(function (k) { return d.cond[k]; }).map(function (k) {
      var cd = g.DADOS.CONDICOES.filter(function (x) { return x.id === k; })[0];
      return '<button class="chip on mini" data-a="cond" data-v="' + h(k) + '">' + h(cd ? cd.nome : k) + ' ×</button>';
    }).join('') + (d.condExtra ? '<span class="chip">' + h(d.condExtra) + '</span>' : '');
    var naIni = C.ordem.some(function (o) { return o.id === id; });
    return '<article class="mc' + (f.tipo === 'npc' ? ' npc' : '') + '" data-f="' + h(id) + '" data-key="mc' + h(id) + '">' +
      '<div class="mc-cab">' + U.retrato(d) + '<a href="#/f/' + h(id) + '"><b>' + h(APP.nome(f, id)) + '</b><small>' + h(U.subtitulo(c, d)) + ' · vel ' + c.vel + '</small></a>' +
      (f.tipo === 'npc' ? '<button class="chip mini' + (f.visivel ? ' on' : '') + '" data-a="visivel">' + (f.visivel ? 'visível' : 'oculto') + '</button>' : '') + '</div>' +
      st + (conds ? '<div class="chips">' + conds + '</div>' : '') +
      (naIni ? '' : '<button class="bt fan mini" data-a="ini-um">+ Iniciativa</button>') + '</article>';
  }

  APP.telas.mesa = function () {
    var E = APP.estado, ids = Object.keys(E.fichas);
    ids.sort(function (a, b) {
      var fa = E.fichas[a], fb = E.fichas[b];
      return (fa.tipo === 'npc') - (fb.tipo === 'npc') || String(APP.nome(fa, a)).localeCompare(String(APP.nome(fb, b)));
    });
    var html = '<div class="mesa"><div class="mesa-k" aria-hidden="true"><i>領</i><i>域</i><i>展</i><i>開</i></div>' +
      '<a class="guia-l" href="#/guia/mestre"><i aria-hidden="true">?</i>Como usar, parte do mestre (e convite pros jogadores)</a>' +
      '<a class="guia-l" href="#/livro"><i aria-hidden="true">§</i>Regras do livro em tabelas</a>' +
      '<button class="guia-l visao" data-a="visao"><i aria-hidden="true">眼</i>Ver o site como jogador (mapa com névoa, sem as peças escondidas e sem os nomes reais)</button>';
    html += iniciativa(true);
    html += U.cartao('眼', 'Fichas ao vivo', (ids.length ? '<div class="mcs">' + ids.map(function (id) { return cartaoVivo(id, E.fichas[id]); }).join('') + '</div>' : '<p class="nota">Nenhuma ficha ainda.</p>') +
      '<div class="linha bts"><button class="bt fan" data-a="nova" data-v="npc">+ NPC</button><button class="bt fan" data-a="nova" data-v="npc-maldicao">+ Maldição</button></div>', 'vivo');
    html += errosHtml() + regrasHtml() + subirHtml(ids);
    if (APP.conferirHtml) html += APP.conferirHtml();
    if (APP.lojaMesaHtml) html += APP.lojaMesaHtml();
    html += U.cartao('賽', 'Rolagens', APP.feed(E.rolagens, 40) + (E.rolagens.length ? '<button class="bt fan mini" data-a="limpar-rolagens">Limpar rolagens</button>' : ''), 'rol-c');
    if (APP.banco.tipo !== 'local') html += quemMestre();
    html += U.cartao('記', 'Anotações do mestre', '<textarea class="in notas-m" rows="6" data-mestre="texto" placeholder="só você vê">' + h(APP.mestre.texto) + '</textarea>');
    return html + '</div>';
  };

  /* ---------- regras do console velhas: o Firebase recusou uma rolagem com os campos novos (app.js marca regrasVelhas).
     Cartão com as regras deste site prontas pra colar, com os e-mails de mestre só na área de transferência ---------- */
  var regrasTxt = '', buscando = false;
  function buscarRegras() {
    if (regrasTxt || buscando || !g.fetch) return;
    buscando = true;
    fetch('firestore.rules?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) { regrasTxt = /rules_version/.test(t) ? t : ''; buscando = false; APP.render(); }, function () { buscando = false; });
  }
  function emailsDe(v) {
    return String(v || '').toLowerCase().split(/[\s,;]+/).filter(function (x) { return /^[^@\s'"\\]+@[^@\s'"\\]+\.[a-z]{2,}$/.test(x); });
  }
  function regrasCom(l) { return regrasTxt.replace(/\['email\.do\.mestre@gmail\.com'\]/, '[' + l.map(function (x) { return "'" + x + "'"; }).join(', ') + ']'); }
  function regrasHtml() {
    var E = APP.estado; if (!E.regrasVelhas || !APP.banco || APP.banco.tipo === 'local') return '';
    buscarRegras();
    var u = APP.banco.auth && APP.banco.auth.currentUser, em = u && u.email && u.emailVerified && !/@marcos-mili\.github\.io$/.test(u.email) ? u.email : '';
    return U.cartao('注', 'Regras do Firebase', '<p>As regras coladas no console do Firebase são de antes. O site dá um jeito e o dano entra assim mesmo, mas cada rolagem fica mais lenta pra chegar nos outros. Cole as novas quando puder.</p>' +
      '<label class="campo"><span>E-mails de mestre (conta Google), separados por vírgula</span><input class="in" id="rg-emails" value="' + h(em) + '" autocomplete="off" inputmode="email"></label>' +
      '<p class="nota mini">Ponha o seu e o de quem mais for mestre pelo Google. Os e-mails vão só pro que você copiar: o site não guarda.</p>' +
      '<button class="bt pri" data-a="regras-copiar"' + (regrasTxt ? '' : ' disabled') + '>' + (regrasTxt ? 'Copiar regras' : 'Carregando as regras...') + '</button>' +
      '<ol class="regras-p"><li>Abra console.firebase.google.com e o projeto mesa-camellia.</li><li>Firestore Database, aba Regras.</li><li>Apague tudo, cole e toque em Publicar.</li><li>Volte aqui e recarregue o site.</li></ol>' +
      (E.regrasVer && regrasTxt ? '<textarea class="in regras-t" id="rg-txt" rows="8" readonly>' + h(regrasCom(emailsDe(E.regrasVer))) + '</textarea><p class="nota mini">Não deu pra copiar sozinho: segure no texto, selecione tudo e copie.</p>' : '') +
      '<button class="bt link" data-a="regras-x">Já colei, esconder</button>', 'aviso regras-c');
  }
  A['regras-copiar'] = function () {
    var el = APP.$('#rg-emails'), l = emailsDe(el && el.value);
    if (!l.length) { APP.toast('Escreva pelo menos um e-mail de mestre.'); if (el) el.focus(); return; }
    if (!regrasTxt) return;
    var t = regrasCom(l), feito = function () { APP.toast('Regras copiadas com ' + l.length + ' e-mail' + (l.length > 1 ? 's' : '') + ' de mestre. Agora cole no console do Firebase.'); };
    var velho = function () {
      var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { }
      document.body.removeChild(ta);
      if (ok) feito(); else { APP.estado.regrasVer = l.join(', '); APP.render(); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(feito, velho); else velho();
  };
  /* ---------- erros do Firebase (APP.erroBanco): o que falhou, quando e o código, pra copiar e mandar ---------- */
  function errosTxt() {
    return (APP.estado.errosBanco || []).map(function (x) {
      return new Date(x.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' · ' + x.onde + ' · ' + x.cod + (x.msg && x.msg !== x.cod ? ' · ' + x.msg : '');
    }).join('\n');
  }
  function errosHtml() {
    var l = APP.estado.errosBanco || []; if (!l.length || !APP.banco || APP.banco.tipo === 'local') return '';
    return U.cartao('障', 'Erros do Firebase', '<p class="nota mini">O que o Firebase recusou neste aparelho, do mais novo pro mais velho. Copie e mande pro Claude se continuar.</p>' +
      '<ul class="erros-l">' + l.map(function (x) {
        var ex = APP.explicaErro ? APP.explicaErro(x.cod) : '';
        return '<li><b>' + h(x.onde) + '</b> <small>' + h(new Date(x.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })) + ' · ' + h(x.cod) + '</small>' + (ex ? '<span>' + h(ex) + '.</span>' : '') + '</li>';
      }).join('') + '</ul><div class="linha"><button class="bt" data-a="erros-copiar">Copiar</button><button class="bt link" data-a="erros-x">Limpar</button></div>', 'aviso erros-c');
  }
  A['erros-copiar'] = function () {
    var t = errosTxt(), ok = function () { APP.toast('Erros copiados.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { APP.toast(t); }); else APP.toast(t);
  };
  A['erros-x'] = function () { APP.estado.errosBanco = []; APP.render(); };
  A['regras-x'] = function () { try { localStorage.removeItem('cam:regras'); } catch (e) { } APP.estado.regrasVelhas = false; APP.estado.regrasVer = null; APP.render(); };

  /* ---------- subir de grau: o mestre decide quem sobe (livro, Evolução de ficha). A ficha mostra o que ganhou e o que falta distribuir ---------- */
  function subirHtml(ids) {
    var pjs = ids.filter(function (id) { return APP.estado.fichas[id].tipo === 'pj'; });
    if (!pjs.length) return '';
    var li = pjs.map(function (id) {
      var f = APP.ficha(id), c = APP.c(id), prox = c.graus[c.gi + 1];
      return '<li data-key="sg' + h(id) + '"><div><b>' + h(APP.nome(f, id)) + '</b><small>' + h(c.grau.nome) + (f.d.subiu ? ' · acabou de subir' : '') + '</small></div>' +
        (prox ? '<button class="bt mini" data-a="subir" data-v="' + h(id) + '">Subir pra ' + h(prox.nome) + '</button>' : '<span class="tag">grau máximo</span>') + '</li>';
    }).join('');
    return U.cartao('昇', 'Subir de grau', '<ul class="usar subir-l">' + li + '</ul>' +
      '<button class="bt fan" data-a="subir-todos">Todos os jogadores sobem 1 grau</button>' +
      '<p class="nota mini">PV, PEA, PE, PA e PM sobem sozinhos pela espécie. A ficha de cada um avisa o que ganhou e o que falta distribuir.</p>', 'subir-c');
  }
  function subir(id) {
    var f = APP.ficha(id), c = APP.c(id); if (!f || !c.graus[c.gi + 1]) return false;
    var o = { 'd.grau': c.gi + 1 };
    /* se ainda não viu o aviso da subida anterior, o aviso junta as duas */
    o['d.subiu'] = { de: f.d.subiu ? n(f.d.subiu.de) : c.gi, para: c.gi + 1, em: Date.now() };
    APP.mexer(id, o); APP.enviar(id);
    return true;
  }
  A.subir = function (id) {
    var f = APP.ficha(id); if (!f || !subir(id)) return;
    APP.toast(APP.nome(f, id) + ' subiu pra ' + APP.c(id).grau.nome + '.'); APP.efeito('gasto');
  };
  A['subir-todos'] = function () {
    APP.abrir({ tipo: 'confirmar', titulo: 'Todos os jogadores sobem 1 grau?', texto: 'Cada ficha de jogador vai pro grau seguinte. Dá pra voltar pelo campo Grau da ficha.', acao: 'subir-todos-ok', v: '', botao: 'Subir todos' });
  };
  A['subir-todos-ok'] = function () {
    APP.estado.folha = null;
    var q = Object.keys(APP.estado.fichas).filter(function (id) { return APP.estado.fichas[id].tipo === 'pj'; }).filter(subir).length;
    APP.toast(q ? q + ' ficha' + (q > 1 ? 's subiram' : ' subiu') + ' de grau.' : 'Ninguém pra subir.'); APP.render();
  };

  /* quem é mestre: os do e-mail (regras do console) e os que um mestre escolheu aqui (mestres/{uid}) */
  function quemMestre() {
    var E = APP.estado, P = E.pessoas || {}, M = E.mestres || {}, eu = E.user && E.user.uid;
    var ids = Object.keys(P).sort(function (a, b) { return String(P[a].nome || '').localeCompare(String(P[b].nome || '')); });
    var li = ids.map(function (uid) {
      var p = P[uid], site = !!M[uid];
      var bt = uid === eu ? '<span class="tag">você</span>'
        : site ? '<button class="chip on mini" data-a="mestre-tirar" data-v="' + h(uid) + '">mestre ×</button>'
        : p.gm === true ? '<span class="tag">mestre pelo e-mail</span>'
        : '<button class="bt mini" data-a="mestre-por" data-v="' + h(uid) + '">Tornar mestre</button>';
      return '<li data-key="p' + h(uid) + '"><div><b>' + h(p.nome || 'Sem nome') + '</b><small>' +
        (p.tipo === 'senha' ? 'usuário e senha: ' + h(p.login || '') : 'Google') + '</small></div>' + bt + '</li>';
    }).join('');
    return U.cartao('師', 'Quem é mestre', (li ? '<ul class="usar pessoas">' + li + '</ul>' : '<p class="nota">Ninguém entrou ainda.</p>') +
      '<p class="nota mini">Aparece aqui quem já entrou no site pelo menos uma vez. Quem virar mestre recarrega sozinho e ganha a aba Mesa.</p>', 'quem-m');
  }
  A['mestre-por'] = function (uid) {
    var p = (APP.estado.pessoas || {})[uid]; if (!p) return;
    APP.abrir({ tipo: 'confirmar', titulo: 'Tornar ' + (p.nome || 'essa pessoa') + ' mestre?', texto: 'Vai ver todas as fichas, as peças escondidas e mexer em tudo da mesa. Dá pra tirar depois.', acao: 'mestre-por-ok', v: uid, botao: 'Tornar mestre' });
  };
  A['mestre-por-ok'] = function (uid) {
    var p = (APP.estado.pessoas || {})[uid] || {};
    APP.estado.folha = null; APP.render();
    APP.banco.mestreSet(uid, true, p.nome).then(function () { APP.toast((p.nome || 'A pessoa') + ' agora é mestre.'); },
      function (e) { APP.toast('Não deu: ' + (e.code || e.message) + '. Confira se as regras novas foram publicadas no Firebase.'); });
  };
  A['mestre-tirar'] = function (uid) {
    var p = (APP.estado.pessoas || {})[uid] || {};
    APP.banco.mestreSet(uid, false).then(function () { APP.toast((p.nome || 'A pessoa') + ' voltou a ser jogador.'); },
      function (e) { APP.toast('Não deu: ' + (e.code || e.message)); });
  };

  var tNota;
  APP.notaMestre = function (campo, valor) {
    APP.mestre[campo] = valor;
    clearTimeout(tNota);
    tNota = setTimeout(function () { var o = {}; o[campo] = valor; APP.banco.mestre('notas', o); }, 600);
  };

  function entrar(ids) {
    var C = combate(), ordem = C.ordem.slice();
    ids.forEach(function (id) {
      if (ordem.some(function (o) { return o.id === id; })) return;
      var f = APP.ficha(id); if (!f) return;
      ordem.push({ id: id, nome: f.d.nome || 'Sem nome', vel: APP.c(id).vel });
    });
    var atual = C.ordem[C.turno];
    ordem = R.ordenar(ordem);
    var t = atual ? Math.max(0, ordem.findIndex(function (o) { return o.id === atual.id; })) : 0;
    gravarCombate({ rodada: n(C.rodada, 1), turno: t, ordem: ordem });
  }
  A['ini-add'] = function () { var s = APP.$('#ini-add'); if (s && s.value) entrar([s.value]); };
  A['ini-um'] = function (x, y, el) { entrar([APP.fichaDe(el)]); };
  A['ini-todos'] = function () { entrar(Object.keys(APP.estado.fichas).filter(function (id) { return APP.estado.fichas[id].tipo === 'pj'; })); };
  A['ini-prox'] = function () {
    var antes = combate(), p = R.proximo(antes);
    p.ini = antes.ini; if (antes.aula) p.aula = antes.aula;
    gravarCombate(p);
    if (APP.tique) APP.tique(p, antes);
    var o = p.ordem[p.turno];
    if (o) APP.toast('Vez de ' + nomeIni(o) + (p.turno === 0 ? ' (rodada ' + p.rodada + ')' : '') + '.');
  };
  A['aula-todos'] = function () {
    var C = combate(); if (!C.ordem.length) return;
    gravarCombate(Object.assign({}, C, { aula: Date.now() }));
    APP.toast('A explicação do turno abre agora pra todo mundo.');
  };
  A['ini-ordenar'] = function () { var C = combate(); gravarCombate({ rodada: C.rodada, turno: 0, ordem: R.ordenar(C.ordem) }); };
  A['ini-fim'] = function () {
    APP.abrir({ tipo: 'confirmar', titulo: 'Encerrar o combate?', texto: 'A iniciativa some pra todo mundo.', acao: 'ini-fim-ok', v: '', botao: 'Encerrar' });
  };
  A['ini-fim-ok'] = function () {
    APP.estado.folha = null;
    Object.keys(APP.estado.fichas).forEach(function (id) {
      var f = APP.estado.fichas[id];
      if (f.d.combate && f.d.combate.limax) APP.set(id, 'combate.limax', false);
      /* o 120% de potencial do Flash Negro dura até o fim do combate */
      if (f.d.combate && f.d.combate.potencial) APP.set(id, 'combate.potencial', false);
      if (f.d.combate && (f.d.combate.domSimples || f.d.combate.domSimplesRec)) APP.mexer(id, { 'd.combate.domSimples': null, 'd.combate.domSimplesRec': null });
      /* ações da vez, contra-ataque, recargas e cargas são do combate que acabou */
      var cb = f.d.combate || {}, o = {};
      ['ac', 'perde', 'cta', 'limaxUsou'].forEach(function (k) { if (cb[k]) o['d.combate.' + k] = null; });
      if (f.d.recarga && Object.keys(f.d.recarga).length) o['d.recarga'] = null;
      if (Object.keys(o).length) APP.mexer(id, o);
    });
    gravarCombate(null);
  };
  A['ini-tirar'] = function (id) {
    var C = combate(), ordem = C.ordem.filter(function (o) { return o.id !== id; });
    gravarCombate({ rodada: C.rodada, turno: Math.min(C.turno, Math.max(0, ordem.length - 1)), ordem: ordem });
  };
  document.addEventListener('change', function (e) {
    var id = e.target.getAttribute && e.target.getAttribute('data-ini-vel'); if (!id) return;
    var C = combate();
    gravarCombate({ rodada: C.rodada, turno: C.turno, ordem: C.ordem.map(function (o) { return o.id === id ? Object.assign({}, o, { vel: n(e.target.value) }) : o; }) });
  });
  A.visivel = function (x, y, el) {
    var id = APP.fichaDe(el), f = APP.ficha(id);
    APP.mexer(id, { visivel: !f.visivel });
  };
  A['limpar-rolagens'] = function () {
    APP.abrir({ tipo: 'confirmar', titulo: 'Limpar as rolagens?', texto: 'Apaga o histórico pra todo mundo.', acao: 'limpar-ok', v: '', botao: 'Limpar' });
  };
  A['limpar-ok'] = function () {
    APP.estado.folha = null; APP.estado.secretas = [];
    APP.banco.limparRolagens().then(function () { APP.toast('Rolagens limpas.'); }, function (e) { APP.toast('Não limpou: ' + (e.code || e.message)); });
    APP.render();
  };
})(window);
