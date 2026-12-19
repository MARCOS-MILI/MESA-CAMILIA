/* Banco da Mesa Camellia: dois adaptadores com a mesma interface.
   Local: localStorage, só neste aparelho (abas do mesmo navegador conversam pelo evento storage).
   Firebase: login do Google ou usuário e senha + Firestore ao vivo. O SDK só é baixado se firebase-config.js estiver preenchido.

   Interface:
     iniciar(cb)          cb({modo: 'entrada'|'ok'|'erro', user, gm, erro})  (pode ser chamado mais de uma vez)
     entrar() / entrarSenha(usuario, senha, criar) / recuperar(email) / sair()
     ouvir(h)             h.fichas(mapa), h.rolagens(lista), h.combate(c), h.mestre(notas),
                          h.mapa(m), h.fundo(f), h.tokens(mapa), h.cel(conf), h.linhas(mapa), h.msgs(lista). Devolve função pra parar.
     criar(doc)           Promise(id)
     gravar(id, caminhos) caminhos tipo {'d.attr.fisico': 3, visivel: true}; null apaga
     apagar(id), rolar(r), combate(c), mestre(qual, caminhos), limparRolagens()
     mapa(caminhos), fundo(doc|null), criarToken(doc), token(id, caminhos), apagarToken(id)
     mapas salvos (só o mestre): h.cenas(mapa), h.guardadas(mapa); cena(id, caminhos), apagarCena(id), cenaFundo(id, doc|null),
       lerCenaFundo(id), criarGuardada(doc), guardada(id, caminhos), apagarGuardada(id), novoId(),
       trocarCena({de, para, cfgDe, fundoDe, cfgPara}): guarda as peças do mapa da mesa (menos as dos jogadores) e põe as do outro
     cel(caminhos), linha(id, doc), apagarLinha(id), msg(doc), audio(doc) -> id, lerAudio(id), limparMsgs() */
(function (g) {
  'use strict';
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-';
  var MAX_ROL = 40, MAX_MSG = 200, MAX_AUD = 30;
  /* quem entra só com nome de usuário ganha um e-mail que não existe, num domínio do Marcos que não recebe nada */
  var DOMINIO = 'marcos-mili.github.io';
  function emailDe(u) {
    u = String(u || '').trim();
    if (u.indexOf('@') > 0) return u.toLowerCase();
    var s = u.normalize ? u.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : u;
    s = s.toLowerCase().replace(/\s+/g, '.').replace(/[^a-z0-9._-]/g, '').replace(/^[._-]+|[._-]+$/g, '');
    return s.length >= 3 ? s + '@' + DOMINIO : '';
  }
  function nomeDe(u) { u = String(u || '').trim(); return (u.indexOf('@') > 0 ? u.split('@')[0] : u).slice(0, 40); }

  function obj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function por(o, caminho, v) {
    var ks = caminho.split('.'), t = o;
    for (var i = 0; i < ks.length - 1; i++) { if (!obj(t[ks[i]])) t[ks[i]] = {}; t = t[ks[i]]; }
    if (v === null) delete t[ks[ks.length - 1]]; else t[ks[ks.length - 1]] = v;
  }
  function aninhar(caminhos, apagar) {
    var o = {};
    Object.keys(caminhos).forEach(function (k) { por(o, k, caminhos[k] === null ? apagar : caminhos[k]); });
    return o;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  /* mapas salvos no Firebase: prefixo do id na coleção mestre e o campo k que separa cada tipo */
  var SALVO = { cena: 'cena-', fundo: 'fundo-', peca: 'peca-' };
  function semK(d) { var o = Object.assign({}, d); delete o.k; return o; }
  var seq = 0;
  function idNovo() { return Date.now().toString(36) + (seq++ % 1296).toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---------------- local ---------------- */
  function Local() {
    var self = this;
    this.chave = 'cam:db';
    this.h = null;
    window.addEventListener('storage', function (e) { if (e.key === self.chave) self.avisar(); });
  }
  Local.prototype.tipo = 'local';
  Local.prototype.ler = function () {
    var db; try { db = JSON.parse(localStorage.getItem(this.chave)); } catch (e) { db = null; }
    db = obj(db) ? db : {};
    ['fichas', 'rolagens', 'mesa', 'mestre', 'tokens', 'linhas', 'msgs', 'audios', 'cenas', 'cenaFundos', 'guardadas'].forEach(function (k) { if (!obj(db[k])) db[k] = {}; });
    return db;
  };
  Local.prototype.salvar = function (db) {
    try { localStorage.setItem(this.chave, JSON.stringify(db)); }
    catch (e) { return Promise.reject(new Error('O armazenamento do navegador encheu. Tente uma foto menor.')); }
    var self = this; setTimeout(function () { self.avisar(); }, 0);
    return Promise.resolve();
  };
  Local.prototype.avisar = function () {
    var h = this.h; if (!h) return;
    var db = this.ler();
    h.fichas && h.fichas(clone(db.fichas));
    var rs = Object.keys(db.rolagens).map(function (k) { return Object.assign({ id: k }, db.rolagens[k]); })
      .sort(function (a, b) { return b.em - a.em; }).slice(0, MAX_ROL);
    h.rolagens && h.rolagens(rs);
    h.combate && h.combate(db.mesa.combate || null);
    h.mestre && h.mestre(db.mestre.notas || {});
    h.mapa && h.mapa(db.mesa.mapa || null);
    h.fundo && h.fundo(db.mesa.fundo || null);
    h.tokens && h.tokens(clone(db.tokens));
    h.cenas && h.cenas(clone(db.cenas));
    h.guardadas && h.guardadas(clone(db.guardadas));
    h.cel && h.cel(db.mesa.celular || {});
    h.ajuda && h.ajuda(db.mesa.ajuda || {});
    h.loja && h.loja(clone(db.mesa.loja || {}));
    h.linhas && h.linhas(clone(db.linhas));
    h.msgs && h.msgs(lista(db.msgs).sort(function (a, b) { return a.em - b.em; }));
  };
  function lista(m) { return Object.keys(m).map(function (k) { return Object.assign({ id: k }, m[k]); }); }
  function cortar(m, max) {
    var ks = Object.keys(m).sort(function (a, b) { return m[b].em - m[a].em; });
    ks.slice(max).forEach(function (k) { delete m[k]; });
  }
  Local.prototype.iniciar = function (cb) { cb({ modo: 'ok', user: { uid: 'local', nome: 'Você' }, gm: true }); };
  Local.prototype.entrar = function () { return Promise.resolve(); };
  Local.prototype.sair = function () { return Promise.resolve(); };
  Local.prototype.ouvir = function (h) { var self = this; this.h = h; setTimeout(function () { self.avisar(); }, 0); return function () { self.h = null; }; };
  Local.prototype.criar = function (doc) { var db = this.ler(), id = idNovo(); db.fichas[id] = clone(doc); return this.salvar(db).then(function () { return id; }); };
  Local.prototype.gravar = function (id, caminhos) {
    var db = this.ler(); if (!db.fichas[id]) return Promise.reject(new Error('Ficha não encontrada.'));
    Object.keys(caminhos).forEach(function (k) { por(db.fichas[id], k, caminhos[k]); });
    db.fichas[id].atualizadoEm = Date.now();
    return this.salvar(db);
  };
  Local.prototype.apagar = function (id) { var db = this.ler(); delete db.fichas[id]; return this.salvar(db); };
  Local.prototype.rolar = function (r) {
    var db = this.ler(); db.rolagens[idNovo()] = r;
    var ks = Object.keys(db.rolagens).sort(function (a, b) { return db.rolagens[b].em - db.rolagens[a].em; });
    ks.slice(MAX_ROL).forEach(function (k) { delete db.rolagens[k]; });
    return this.salvar(db);
  };
  Local.prototype.limparRolagens = function () { var db = this.ler(); db.rolagens = {}; return this.salvar(db); };
  Local.prototype.combate = function (c) { var db = this.ler(); if (c) db.mesa.combate = c; else delete db.mesa.combate; return this.salvar(db); };
  Local.prototype.mestre = function (qual, caminhos) {
    var db = this.ler(); if (!obj(db.mestre[qual])) db.mestre[qual] = {};
    Object.keys(caminhos).forEach(function (k) { por(db.mestre[qual], k, caminhos[k]); });
    return this.salvar(db);
  };

  Local.prototype.mexerEm = function (onde, caminhos) {
    var db = this.ler(), alvo = onde(db);
    Object.keys(caminhos).forEach(function (k) { por(alvo, k, caminhos[k]); });
    return this.salvar(db);
  };
  Local.prototype.mapa = function (c) { return this.mexerEm(function (db) { if (!obj(db.mesa.mapa)) db.mesa.mapa = {}; return db.mesa.mapa; }, c); };
  Local.prototype.fundo = function (f) { var db = this.ler(); if (f) db.mesa.fundo = f; else delete db.mesa.fundo; return this.salvar(db); };
  Local.prototype.criarToken = function (doc) { var db = this.ler(), id = idNovo(); db.tokens[id] = clone(doc); return this.salvar(db).then(function () { return id; }); };
  Local.prototype.token = function (id, c) {
    var db = this.ler(); if (!db.tokens[id]) return Promise.reject(new Error('Peça não encontrada.'));
    Object.keys(c).forEach(function (k) { por(db.tokens[id], k, c[k]); });
    return this.salvar(db);
  };
  Local.prototype.apagarToken = function (id) { var db = this.ler(); delete db.tokens[id]; return this.salvar(db); };
  Local.prototype.novoId = function () { return idNovo(); };
  Local.prototype.cena = function (id, c) { return this.mexerEm(function (db) { if (!obj(db.cenas[id])) db.cenas[id] = {}; return db.cenas[id]; }, c); };
  Local.prototype.apagarCena = function (id) {
    var db = this.ler(); delete db.cenas[id]; delete db.cenaFundos[id];
    Object.keys(db.guardadas).forEach(function (k) { if (db.guardadas[k].cena === id) delete db.guardadas[k]; });
    return this.salvar(db);
  };
  Local.prototype.cenaFundo = function (id, f) { var db = this.ler(); if (f) db.cenaFundos[id] = clone(f); else delete db.cenaFundos[id]; return this.salvar(db); };
  Local.prototype.lerCenaFundo = function (id) { return Promise.resolve(clone(this.ler().cenaFundos[id] || null)); };
  Local.prototype.criarGuardada = function (doc) { var db = this.ler(), id = idNovo(); db.guardadas[id] = clone(doc); return this.salvar(db).then(function () { return id; }); };
  Local.prototype.guardada = function (id, c) {
    var db = this.ler(); if (!db.guardadas[id]) return Promise.reject(new Error('Peça não encontrada.'));
    Object.keys(c).forEach(function (k) { por(db.guardadas[id], k, c[k]); });
    return this.salvar(db);
  };
  Local.prototype.apagarGuardada = function (id) { var db = this.ler(); delete db.guardadas[id]; return this.salvar(db); };
  Local.prototype.trocarCena = function (o) {
    var db = this.ler();
    Object.keys(db.tokens).forEach(function (k) {
      var t = db.tokens[k]; if (t.tipo === 'pj' || t.tipo === 'sh') return;
      db.guardadas[k] = Object.assign({}, t, { cena: o.de }); delete db.tokens[k];
    });
    Object.keys(db.guardadas).forEach(function (k) {
      var t = db.guardadas[k]; if (t.cena !== o.para) return;
      var n = Object.assign({}, t); delete n.cena; db.tokens[k] = n; delete db.guardadas[k];
    });
    var c = db.cenas[o.de] || {}; delete c.nevoa; delete c.mini; /* sem névoa agora: não volta a velha */
    db.cenas[o.de] = Object.assign(c, clone(o.cfgDe));
    if (o.fundoDe) db.cenaFundos[o.de] = clone(o.fundoDe);
    var f = db.cenaFundos[o.para];
    db.mesa.mapa = Object.assign(clone(o.cfgPara), { cena: o.para });
    if (f && o.cfgPara.molde === 'proprio') db.mesa.fundo = clone(f); else delete db.mesa.fundo;
    return this.salvar(db);
  };
  Local.prototype.ajuda = function (c) { return this.mexerEm(function (db) { if (!obj(db.mesa.ajuda)) db.mesa.ajuda = {}; return db.mesa.ajuda; }, c); };
  Local.prototype.loja = function (c) { return this.mexerEm(function (db) { if (!obj(db.mesa.loja)) db.mesa.loja = {}; return db.mesa.loja; }, c); };
  Local.prototype.cel = function (c) { return this.mexerEm(function (db) { if (!obj(db.mesa.celular)) db.mesa.celular = {}; return db.mesa.celular; }, c); };
  Local.prototype.linha = function (id, doc) { var db = this.ler(); db.linhas[id] = Object.assign(db.linhas[id] || {}, clone(doc)); return this.salvar(db); };
  Local.prototype.apagarLinha = function (id) { var db = this.ler(); delete db.linhas[id]; return this.salvar(db); };
  Local.prototype.msg = function (doc) { var db = this.ler(); db.msgs[idNovo()] = clone(doc); cortar(db.msgs, MAX_MSG); return this.salvar(db); };
  Local.prototype.audio = function (doc) {
    var db = this.ler(), id = idNovo(); db.audios[id] = clone(doc); cortar(db.audios, MAX_AUD);
    return this.salvar(db).then(function () { return id; });
  };
  Local.prototype.lerAudio = function (id) { return Promise.resolve(this.ler().audios[id] || null); };
  Local.prototype.limparMsgs = function () { var db = this.ler(); db.msgs = {}; db.audios = {}; return this.salvar(db); };

  /* ---------------- Firebase ---------------- */
  function configurado() {
    var c = g.CAM_FIREBASE;
    return !!(c && c.apiKey && c.projectId && String(c.apiKey + c.projectId).indexOf('COLE') < 0);
  }
  function script(src) {
    return new Promise(function (ok, erro) {
      var s = document.createElement('script'); s.src = src; s.async = false;
      s.onload = ok; s.onerror = function () { erro(new Error('Não consegui baixar o Firebase. Confira a internet.')); };
      document.head.appendChild(s);
    });
  }
  function carregarSDK() {
    if (g.firebase && g.firebase.firestore && g.firebase.auth) return Promise.resolve();
    return script(SDK + 'app-compat.js').then(function () {
      return Promise.all([script(SDK + 'auth-compat.js'), script(SDK + 'firestore-compat.js')]);
    });
  }

  function Fire() { this.h = null; this.user = null; this.gm = false; }
  Fire.prototype.tipo = 'firebase';
  Fire.prototype.iniciar = function (cb) {
    var self = this;
    carregarSDK().then(function () {
      var fb = g.firebase;
      try { fb.initializeApp(g.CAM_FIREBASE); } catch (e) { /* já iniciado */ }
      self.auth = fb.auth(); self.fs = fb.firestore();
      if (self.fs.enablePersistence) self.fs.enablePersistence({ synchronizeTabs: true }).catch(function () { });
      self.FV = fb.firestore.FieldValue;
      self.auth.onAuthStateChanged(function (u) {
        if (!u || u.isAnonymous) { self.user = null; cb({ modo: 'entrada' }); return; }
        self.fs.doc('mestre/notas').get().then(function () { return true; }, function () { return false; }).then(function (gm) {
          self.gm = gm;
          self.user = { uid: u.uid, nome: String(u.displayName || self.nomePendente || 'Jogador').slice(0, 40) };
          /* ficha de quem entrou, pra o mestre poder tornar alguém mestre pelo site (sem e-mail no banco) */
          var prov = (u.providerData && u.providerData[0] && u.providerData[0].providerId) || '';
          var pessoa = { nome: self.user.nome, tipo: prov === 'password' ? 'senha' : 'google', gm: gm, em: Date.now() };
          if (pessoa.tipo === 'senha') pessoa.login = String(u.email || '').split('@')[0].slice(0, 60);
          self.fs.doc('pessoas/' + u.uid).set(pessoa).catch(function () { });
          cb({ modo: 'ok', user: self.user, gm: gm });
        });
      });
    }, function (e) { cb({ modo: 'erro', erro: e.message }); });
  };
  Fire.prototype.entrar = function () {
    var fb = g.firebase, p = new fb.auth.GoogleAuthProvider(), auth = this.auth;
    p.setCustomParameters({ prompt: 'select_account' });
    return auth.signInWithPopup(p).catch(function (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return auth.signInWithRedirect(p);
      throw e;
    });
  };
  Fire.prototype.entrarSenha = function (usuario, senha, criar) {
    var email = emailDe(usuario), nome = nomeDe(usuario), auth = this.auth;
    if (!email) { var e = new Error('usuario-curto'); e.code = 'usuario-curto'; return Promise.reject(e); }
    this.nomePendente = nome;
    if (!criar) return auth.signInWithEmailAndPassword(email, senha);
    return auth.createUserWithEmailAndPassword(email, senha).then(function (c) {
      return c && c.user && c.user.updateProfile ? c.user.updateProfile({ displayName: nome }).catch(function () { }) : null;
    });
  };
  Fire.prototype.recuperar = function (email) { return this.auth.sendPasswordResetEmail(String(email).trim()); };
  Fire.prototype.sair = function () { return this.auth.signOut(); };
  /* só o que mudou: os documentos que não mudaram ficam o mesmo objeto (a conta da ficha fica guardada e o desenho é menor) */
  function juntarSnap(m, s) {
    if (!s.docChanges) { var n = {}; s.forEach(function (d) { n[d.id] = d.data(); }); return n; }
    s.docChanges().forEach(function (c) { if (c.type === 'removed') delete m[c.doc.id]; else m[c.doc.id] = c.doc.data(); });
    return Object.assign({}, m);
  }
  Fire.prototype.ouvir = function (h) {
    var fs = this.fs, uid = this.user.uid, paradas = [];
    /* erro de uma escuta: diz qual parte do banco falhou (o app mostra o que fazer pelo código) */
    function erro(onde) { return function (e) { h.erro && h.erro(e, onde); }; }
    if (this.gm) {
      var todas = {};
      paradas.push(fs.collection('fichas').onSnapshot(function (s) { h.fichas(juntarSnap(todas, s)); }, erro('fichas')));
      paradas.push(fs.doc('mestre/notas').onSnapshot(function (s) { h.mestre(s.exists ? s.data() : {}); }, erro('anotações do mestre')));
      if (h.pessoas) paradas.push(fs.collection('pessoas').onSnapshot(function (s) { var m = {}; s.forEach(function (d) { m[d.id] = d.data(); }); h.pessoas(m); }, erro('pessoas')));
      if (h.mestres) paradas.push(fs.collection('mestres').onSnapshot(function (s) { var m = {}; s.forEach(function (d) { m[d.id] = d.data(); }); h.mestres(m); }, erro('mestres')));
    } else {
      /* jogador: as próprias e as visíveis (duas consultas, porque as regras do Firestore exigem) */
      var minhas = {}, visiveis = {}, mm = {}, vv = {};
      var juntar = function () { h.fichas(Object.assign({}, visiveis, minhas)); };
      paradas.push(fs.collection('fichas').where('dono', '==', uid).onSnapshot(function (s) { minhas = juntarSnap(mm, s); juntar(); }, erro('fichas')));
      paradas.push(fs.collection('fichas').where('visivel', '==', true).onSnapshot(function (s) { visiveis = juntarSnap(vv, s); juntar(); }, erro('fichas visíveis')));
    }
    /* virou mestre (ou deixou de ser) pelo site: avisa pra recarregar */
    var gm = this.gm, era = false;
    if (h.virouMestre) paradas.push(fs.doc('mestres/' + uid).onSnapshot(function (s) {
      if (s.metadata && s.metadata.fromCache) return;
      if (s.exists && !gm) h.virouMestre(true);
      else if (!s.exists && gm && era) h.virouMestre(false);
      era = s.exists;
    }, function () { }));
    paradas.push(fs.collection('rolagens').orderBy('em', 'desc').limit(MAX_ROL).onSnapshot(function (s) {
      var l = []; s.forEach(function (d) { l.push(Object.assign({ id: d.id }, d.data())); }); h.rolagens(l);
    }, erro('rolagens')));
    paradas.push(fs.doc('mesa/combate').onSnapshot(function (s) { h.combate(s.exists ? s.data() : null); }, erro('iniciativa')));
    function doc(p, f, vazio) { paradas.push(fs.doc(p).onSnapshot(function (s) { f(s.exists ? s.data() : vazio); }, erro(p))); }
    function mapa(q, f, onde) { var m = {}; paradas.push(q.onSnapshot(function (s) { f(juntarSnap(m, s)); }, erro(onde))); }
    if (h.mapa) doc('mesa/mapa', h.mapa, null);
    if (h.fundo) doc('mesa/fundo', h.fundo, null);
    if (h.cel) doc('mesa/celular', h.cel, {});
    if (h.ajuda) doc('mesa/ajuda', h.ajuda, {});
    if (h.loja) doc('mesa/loja', h.loja, {});
    if (h.tokens) mapa(this.gm ? fs.collection('tokens') : fs.collection('tokens').where('oculto', '==', false), h.tokens, 'peças do mapa');
    function salvos(k, f) {
      paradas.push(fs.collection('mestre').where('k', '==', k).onSnapshot(function (s) {
        var m = {}; s.forEach(function (d) { m[d.id.slice(SALVO[k].length)] = semK(d.data()); }); f(m);
      }, erro('mapas salvos')));
    }
    if (this.gm && h.cenas) salvos('cena', h.cenas);
    if (this.gm && h.guardadas) salvos('peca', h.guardadas);
    if (h.linhas) mapa(fs.collection('linhas'), h.linhas, 'contatos do celular');
    if (h.msgs) {
      /* jogador: grupo, as que chegaram pra ele e as que ele mandou (três consultas, por causa das regras) */
      /* mestre: só as últimas (a conversa toda de semanas pesava pra abrir) */
      var partes = {}, qs = this.gm ? { tudo: fs.collection('msgs').orderBy('em', 'desc').limit(MAX_MSG) } : {
        grupo: fs.collection('msgs').where('para', '==', 'todos'),
        pra: fs.collection('msgs').where('para', '==', uid),
        de: fs.collection('msgs').where('deUid', '==', uid)
      };
      Object.keys(qs).forEach(function (k) {
        mapa(qs[k], function (m) {
          partes[k] = m;
          var tudo = {};
          Object.keys(partes).forEach(function (p) { Object.assign(tudo, partes[p]); });
          h.msgs(Object.keys(tudo).map(function (id) { return Object.assign({ id: id }, tudo[id]); }).sort(function (a, b) { return a.em - b.em; }).slice(-MAX_MSG));
        }, 'mensagens');
      });
    }
    return function () { paradas.forEach(function (p) { p(); }); };
  };
  Fire.prototype.criar = function (doc) { var ref = this.fs.collection('fichas').doc(); return ref.set(doc).then(function () { return ref.id; }); };
  Fire.prototype.gravar = function (id, caminhos) {
    var FV = this.FV, u = { atualizadoEm: Date.now() };
    Object.keys(caminhos).forEach(function (k) { u[k] = caminhos[k] === null ? FV.delete() : caminhos[k]; });
    return this.fs.collection('fichas').doc(id).update(u);
  };
  Fire.prototype.apagar = function (id) { return this.fs.collection('fichas').doc(id).delete(); };
  Fire.prototype.rolar = function (r) { return this.fs.collection('rolagens').add(r); };
  /* apaga a coleção inteira, de 400 em 400 (o lote do Firestore aceita até 500) */
  Fire.prototype.apagarTodos = function (col) {
    var fs = this.fs;
    return fs.collection(col).get().then(function (s) {
      var refs = [], lotes = [];
      s.forEach(function (d) { refs.push(d.ref); });
      for (var i = 0; i < refs.length; i += 400) {
        var b = fs.batch(); refs.slice(i, i + 400).forEach(function (r) { b.delete(r); }); lotes.push(b.commit());
      }
      return Promise.all(lotes);
    });
  };
  Fire.prototype.limparRolagens = function () { return this.apagarTodos('rolagens'); };
  Fire.prototype.combate = function (c) { var ref = this.fs.doc('mesa/combate'); return c ? ref.set(c) : ref.delete(); };
  Fire.prototype.mestre = function (qual, caminhos) {
    return this.fs.doc('mestre/' + qual).set(aninhar(caminhos, this.FV.delete()), { merge: true });
  };

  Fire.prototype.juntar = function (p, c) { return this.fs.doc(p).set(aninhar(c, this.FV.delete()), { merge: true }); };
  Fire.prototype.mapa = function (c) { return this.juntar('mesa/mapa', c); };
  Fire.prototype.fundo = function (f) { var ref = this.fs.doc('mesa/fundo'); return f ? ref.set(f) : ref.delete(); };
  Fire.prototype.criarToken = function (doc) { var ref = this.fs.collection('tokens').doc(); return ref.set(doc).then(function () { return ref.id; }); };
  Fire.prototype.token = function (id, c) {
    var FV = this.FV, u = {};
    Object.keys(c).forEach(function (k) { u[k] = c[k] === null ? FV.delete() : c[k]; });
    return this.fs.collection('tokens').doc(id).update(u);
  };
  Fire.prototype.apagarToken = function (id) { return this.fs.collection('tokens').doc(id).delete(); };
  /* mapas salvos: moram na coleção mestre, que as regras guardam só pro mestre desde a primeira versão
     (assim funcionam mesmo com as regras velhas no console). O mapa da mesa continua em mesa/mapa, mesa/fundo e tokens.
     mestre/cena-ID {k: 'cena', nome, molde, ...}, mestre/fundo-ID {k: 'fundo', img, w, h}, mestre/peca-ID {k: 'peca', cena, ...a peça} */
  function salvo(fs, k, id) { return fs.doc('mestre/' + SALVO[k] + id); }
  function pecasDe(fs, id) {
    return fs.collection('mestre').where('cena', '==', id).get().then(function (s) {
      var l = []; s.forEach(function (d) { if (d.data().k === 'peca') l.push(d); }); return l;
    });
  }
  Fire.prototype.novoId = function () { return this.fs.collection('mestre').doc().id; };
  Fire.prototype.cena = function (id, c) { return salvo(this.fs, 'cena', id).set(Object.assign(aninhar(c, this.FV.delete()), { k: 'cena' }), { merge: true }); };
  Fire.prototype.apagarCena = function (id) {
    var fs = this.fs;
    return pecasDe(fs, id).then(function (l) {
      var b = fs.batch(); l.forEach(function (d) { b.delete(d.ref); });
      b.delete(salvo(fs, 'cena', id)); b.delete(salvo(fs, 'fundo', id));
      return b.commit();
    });
  };
  Fire.prototype.cenaFundo = function (id, f) { var ref = salvo(this.fs, 'fundo', id); return f ? ref.set(Object.assign({}, f, { k: 'fundo' })) : ref.delete(); };
  Fire.prototype.lerCenaFundo = function (id) { return salvo(this.fs, 'fundo', id).get().then(function (s) { return s.exists ? semK(s.data()) : null; }); };
  Fire.prototype.criarGuardada = function (doc) {
    var id = this.novoId();
    return salvo(this.fs, 'peca', id).set(Object.assign({}, doc, { k: 'peca' })).then(function () { return id; });
  };
  Fire.prototype.guardada = function (id, c) {
    var FV = this.FV, u = {};
    Object.keys(c).forEach(function (k) { u[k] = c[k] === null ? FV.delete() : c[k]; });
    return salvo(this.fs, 'peca', id).update(u);
  };
  Fire.prototype.apagarGuardada = function (id) { return salvo(this.fs, 'peca', id).delete(); };
  /* troca o mapa da mesa num lote só: quem está no meio da troca não vê mapa pela metade */
  Fire.prototype.trocarCena = function (o) {
    var fs = this.fs, FV = this.FV;
    return Promise.all([fs.collection('tokens').get(), pecasDe(fs, o.para),
      o.cfgPara.molde === 'proprio' ? this.lerCenaFundo(o.para) : Promise.resolve(null)]).then(function (r) {
      var b = fs.batch();
      r[0].forEach(function (d) {
        var t = d.data(); if (t.tipo === 'pj' || t.tipo === 'sh') return;
        b.set(salvo(fs, 'peca', d.id), Object.assign({}, t, { cena: o.de, k: 'peca' })); b.delete(d.ref);
      });
      r[1].forEach(function (d) {
        var t = semK(d.data()), id = d.id.slice(SALVO.peca.length); delete t.cena;
        b.set(fs.doc('tokens/' + id), t); b.delete(d.ref);
      });
      b.set(salvo(fs, 'cena', o.de), Object.assign({ nevoa: FV.delete(), mini: FV.delete() }, o.cfgDe, { k: 'cena' }), { merge: true });
      if (o.fundoDe) b.set(salvo(fs, 'fundo', o.de), Object.assign({}, o.fundoDe, { k: 'fundo' }));
      b.set(fs.doc('mesa/mapa'), Object.assign({}, o.cfgPara, { cena: o.para }));
      if (r[2]) b.set(fs.doc('mesa/fundo'), r[2]); else b.delete(fs.doc('mesa/fundo'));
      return b.commit();
    });
  };
  Fire.prototype.cel = function (c) { return this.juntar('mesa/celular', c); };
  Fire.prototype.ajuda = function (c) { return this.juntar('mesa/ajuda', c); };
  /* loja: catálogo, aberta ou fechada, salários (todo logado lê, só o mestre grava: regra de mesa/*) */
  Fire.prototype.loja = function (c) { return this.juntar('mesa/loja', c); };
  Fire.prototype.linha = function (id, doc) { return this.fs.collection('linhas').doc(id).set(doc, { merge: true }); };
  Fire.prototype.apagarLinha = function (id) { return this.fs.collection('linhas').doc(id).delete(); };
  Fire.prototype.msg = function (doc) { return this.fs.collection('msgs').add(doc); };
  Fire.prototype.audio = function (doc) { var ref = this.fs.collection('audios').doc(); return ref.set(doc).then(function () { return ref.id; }); };
  Fire.prototype.lerAudio = function (id) { return this.fs.collection('audios').doc(id).get().then(function (s) { return s.exists ? s.data() : null; }); };
  Fire.prototype.mestreSet = function (uid, sim, nome) {
    var r = this.fs.doc('mestres/' + uid);
    return sim ? r.set({ nome: String(nome || '').slice(0, 40), por: this.user.uid, em: Date.now() }) : r.delete();
  };
  Fire.prototype.limparMsgs = function () { return Promise.all([this.apagarTodos('msgs'), this.apagarTodos('audios')]); };

  g.BANCO = { Local: Local, Fire: Fire, configurado: configurado, por: por, aninhar: aninhar, emailDe: emailDe, nomeDe: nomeDe };
})(window);
