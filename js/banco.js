/* Banco da Mesa Camellia: dois adaptadores com a mesma interface.
   Local: localStorage, só neste aparelho (abas do mesmo navegador conversam pelo evento storage).
   Firebase: login do Google + Firestore ao vivo. O SDK só é baixado se firebase-config.js estiver preenchido.

   Interface:
     iniciar(cb)          cb({modo: 'entrada'|'ok'|'erro', user, gm, erro})  (pode ser chamado mais de uma vez)
     entrar() / sair()
     ouvir(h)             h.fichas(mapa), h.rolagens(lista), h.combate(c), h.mestre(notas). Devolve função pra parar.
     criar(doc)           Promise(id)
     gravar(id, caminhos) caminhos tipo {'d.attr.fisico': 3, visivel: true}; null apaga
     apagar(id), rolar(r), combate(c), mestre(qual, caminhos), limparRolagens() */
(function (g) {
  'use strict';
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-';
  var MAX_ROL = 40;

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
  function idNovo() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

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
    ['fichas', 'rolagens', 'mesa', 'mestre'].forEach(function (k) { if (!obj(db[k])) db[k] = {}; });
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
  };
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
          self.user = { uid: u.uid, nome: String(u.displayName || 'Jogador').slice(0, 40) };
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
  Fire.prototype.sair = function () { return this.auth.signOut(); };
  Fire.prototype.ouvir = function (h) {
    var fs = this.fs, uid = this.user.uid, paradas = [];
    function erro(e) { h.erro && h.erro(e); }
    if (this.gm) {
      paradas.push(fs.collection('fichas').onSnapshot(function (s) {
        var m = {}; s.forEach(function (d) { m[d.id] = d.data(); }); h.fichas(m);
      }, erro));
      paradas.push(fs.doc('mestre/notas').onSnapshot(function (s) { h.mestre(s.exists ? s.data() : {}); }, erro));
    } else {
      /* jogador: as próprias e as visíveis (duas consultas, porque as regras do Firestore exigem) */
      var minhas = {}, visiveis = {};
      var juntar = function () { h.fichas(Object.assign({}, visiveis, minhas)); };
      paradas.push(fs.collection('fichas').where('dono', '==', uid).onSnapshot(function (s) {
        minhas = {}; s.forEach(function (d) { minhas[d.id] = d.data(); }); juntar();
      }, erro));
      paradas.push(fs.collection('fichas').where('visivel', '==', true).onSnapshot(function (s) {
        visiveis = {}; s.forEach(function (d) { visiveis[d.id] = d.data(); }); juntar();
      }, erro));
    }
    paradas.push(fs.collection('rolagens').orderBy('em', 'desc').limit(MAX_ROL).onSnapshot(function (s) {
      var l = []; s.forEach(function (d) { l.push(Object.assign({ id: d.id }, d.data())); }); h.rolagens(l);
    }, erro));
    paradas.push(fs.doc('mesa/combate').onSnapshot(function (s) { h.combate(s.exists ? s.data() : null); }, erro));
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
  Fire.prototype.limparRolagens = function () {
    var fs = this.fs;
    return fs.collection('rolagens').get().then(function (s) {
      var b = fs.batch(); s.forEach(function (d) { b.delete(d.ref); }); return b.commit();
    });
  };
  Fire.prototype.combate = function (c) { var ref = this.fs.doc('mesa/combate'); return c ? ref.set(c) : ref.delete(); };
  Fire.prototype.mestre = function (qual, caminhos) {
    return this.fs.doc('mestre/' + qual).set(aninhar(caminhos, this.FV.delete()), { merge: true });
  };

  g.BANCO = { Local: Local, Fire: Fire, configurado: configurado, por: por, aninhar: aninhar };
})(window);
