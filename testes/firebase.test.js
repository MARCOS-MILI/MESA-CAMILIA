/* node testes/firebase.test.js
   Troca o Firebase por um falso (no localStorage) que aplica as mesmas regras do firestore.rules.
   Mestre e jogador ficam em abas diferentes do mesmo navegador, pra testar o tempo real. */
'use strict';
const { chromium } = require('playwright');
const subir = require('./servidor');

let certos = 0, errados = 0;
const ok = (c, m) => { if (c) { certos++; console.log('ok   ' + m); } else { errados++; console.log('ERRO ' + m); } };
const quadro = (pg) => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0)))));
const MESTRE = 'mestre@teste.com';

function falso(R) {
  const K = 'fakefs';
  const ler = () => JSON.parse(localStorage.getItem(K) || '{}');
  const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  const erro = (code) => { const e = new Error(code); e.code = code; return e; };
  const DEL = { __del: true };
  let user = JSON.parse(sessionStorage.getItem('fakeuser') || 'null');
  const ouvAuth = [];
  const setUser = (u) => { user = u; sessionStorage.setItem('fakeuser', JSON.stringify(u)); setTimeout(() => ouvAuth.forEach((f) => f(u)), 0); };
  const logado = () => !!user && (user.provider === 'google.com' || user.provider === 'password');
  const mestre = () => logado() && ((user.emailVerified && user.email === R.mestre) || !!ler()['mestres/' + user.uid]);

  /* regras (iguais às do firestore.rules) */
  function podeLer(p, d) {
    const [c] = p.split('/');
    if (c === 'fichas') return mestre() || (logado() && !!d && (d.dono === user.uid || d.visivel === true));
    if (c === 'rolagens' || c === 'mesa' || c === 'linhas') return logado();
    if (c === 'mestre') return mestre();
    if (c === 'pessoas' || c === 'mestres') return mestre() || (logado() && p.split('/')[1] === user.uid);
    if (c === 'tokens') return mestre() || (logado() && !!d && d.oculto === false);
    if (c === 'msgs' || c === 'audios') return mestre() || (logado() && !!d && (d.para === 'todos' || d.para === user.uid || d.deUid === user.uid));
    return false;
  }
  function temSinal() {
    const c = ler()['mesa/celular'];
    return !c || (c.desligado !== true && !(c.cortados && Object.prototype.hasOwnProperty.call(c.cortados, user.uid)));
  }
  function podeEscrever(p, antes, depois) {
    const [c] = p.split('/');
    if (c === 'fichas') {
      if (mestre()) return true;
      if (!logado()) return false;
      if (antes === undefined) return depois.dono === user.uid && depois.tipo === 'pj';
      if (depois === undefined) return antes.dono === user.uid;
      return antes.dono === user.uid && depois.dono === antes.dono && depois.tipo === antes.tipo;
    }
    if (c === 'rolagens') {
      if (depois === undefined) return mestre();
      if (antes !== undefined) return false;
      /* falso:velhas = console com as regras da primeira versão (só os campos básicos) */
      const ks = localStorage.getItem('falso:velhas') === '1' ? ['uid', 'quem', 'ficha', 'titulo', 'texto', 'total', 'em', 'critico'] :
        ['uid', 'quem', 'ficha', 'titulo', 'texto', 'total', 'em', 'critico', 'acao', 'alvo', 'alvoId', 'dt', 'ok', 'efeito', 'fx', 'dano', 'danoTxt', 'cond', 'condT', 'cont', 'emp', 'tec', 'ap', 'vamp', 'sr'];
      const txt = (k, max) => !(k in depois) || (typeof depois[k] === 'string' && depois[k].length <= max);
      const num = (k) => !(k in depois) || typeof depois[k] === 'number';
      return logado() && depois.uid === user.uid && Object.keys(depois).every((k) => ks.includes(k)) && typeof depois.texto === 'string' && depois.texto.length <= 300 &&
        txt('efeito', 300) && txt('alvo', 40) && txt('fx', 12) && txt('danoTxt', 120) && txt('cond', 20) && txt('cont', 40) && num('dano') && num('condT') && num('emp') && num('vamp') && (!('tec' in depois) || typeof depois.tec === 'boolean') && (!('ap' in depois) || typeof depois.ap === 'boolean') && (!('sr' in depois) || typeof depois.sr === 'boolean');
    }
    if (c === 'mesa' || c === 'mestre' || c === 'mestres') return mestre();
    if (c === 'pessoas') {
      if (depois === undefined) return mestre();
      const ks = ['nome', 'tipo', 'login', 'gm', 'em'];
      return logado() && p.split('/')[1] === user.uid && Object.keys(depois).every((k) => ks.includes(k)) &&
        typeof depois.nome === 'string' && depois.nome.length <= 40 && (!('login' in depois) || (typeof depois.login === 'string' && depois.login.length <= 60));
    }
    if (c === 'tokens') {
      if (mestre()) return true;
      if (!logado()) return false;
      const foto = (d) => !('foto' in d) || (typeof d.foto === 'string' && d.foto.length < 120000);
      if (antes === undefined) return depois.dono === user.uid && depois.oculto === false && foto(depois);
      if (depois === undefined) return antes.dono === user.uid;
      return antes.dono === user.uid && depois.dono === antes.dono && depois.oculto === false && foto(depois);
    }
    if (c === 'linhas') {
      if (mestre()) return true;
      if (depois === undefined) return false;
      return logado() && p.split('/')[1] === user.uid && depois.dono === user.uid && depois.npc === false && typeof depois.nome === 'string' && depois.nome.length <= 30;
    }
    if (c === 'msgs') {
      if (depois === undefined) return mestre();
      if (antes !== undefined) return false;
      if (mestre()) return true;
      const ks = ['de', 'deUid', 'deNome', 'para', 'texto', 'em', 'ruido', 'aud', 'dur'];
      return logado() && temSinal() && depois.deUid === user.uid && depois.de === user.uid && Object.keys(depois).every((k) => ks.includes(k)) &&
        typeof depois.texto === 'string' && depois.texto.length <= 500 && typeof depois.deNome === 'string' && depois.deNome.length <= 30;
    }
    if (c === 'audios') {
      if (depois === undefined) return mestre();
      if (antes !== undefined) return false;
      return mestre() || (logado() && temSinal() && depois.deUid === user.uid && typeof depois.dado === 'string' && depois.dado.length < 650000);
    }
    return false;
  }
  /* consulta: o Firestore recusa a consulta inteira se ela puder trazer algo proibido */
  function podeConsultar(col, filtros) {
    if (col === 'fichas') {
      if (mestre()) return true;
      return logado() && filtros.some((f) => (f[0] === 'dono' && f[2] === user.uid) || (f[0] === 'visivel' && f[2] === true));
    }
    if (col === 'tokens') return mestre() || (logado() && filtros.some((f) => f[0] === 'oculto' && f[2] === false));
    if (col === 'msgs' || col === 'audios') return mestre() || (logado() && filtros.some((f) => (f[0] === 'para' && (f[2] === 'todos' || f[2] === user.uid)) || (f[0] === 'deUid' && f[2] === user.uid)));
    return podeLer(col + '/x', {});
  }

  const subs = [];
  const sinal = (v) => JSON.stringify(v);
  const avisar = () => subs.slice().forEach((s) => { const v = s.ler(); const g = sinal(v.sig); if (g !== s.sig) { s.sig = g; s.next(v.snap); } });
  window.addEventListener('storage', (e) => { if (e.key === K) avisar(); });
  const gravar = (db) => { localStorage.setItem(K, JSON.stringify(db)); window.__escritas = (window.__escritas || 0) + 1; setTimeout(avisar, 0); };
  const por = (o, ks, v) => { let t = o; for (let i = 0; i < ks.length - 1; i++) { if (!t[ks[i]] || typeof t[ks[i]] !== 'object') t[ks[i]] = {}; t = t[ks[i]]; } if (v === DEL) delete t[ks[ks.length - 1]]; else t[ks[ks.length - 1]] = clone(v); };
  const fundir = (alvo, src) => { Object.keys(src).forEach((k) => { const v = src[k]; if (v === DEL) delete alvo[k]; else if (v && typeof v === 'object' && !Array.isArray(v) && alvo[k] && typeof alvo[k] === 'object') fundir(alvo[k], v); else alvo[k] = clone(v); }); };
  const temDel = (o) => o && typeof o === 'object' && Object.keys(o).some((k) => o[k] === DEL || temDel(o[k]));
  let seq = 0;

  /* como o Firestore de verdade: dado com undefined (ou caminho pai e filho na mesma escrita) é recusado na hora, sem promessa */
  const invalido = (v) => v === undefined || typeof v === 'function' || (!!v && typeof v === 'object' && v !== DEL && Object.keys(v).some((k) => invalido(v[k])));
  const checar = (obj, upd) => {
    if (invalido(obj)) throw erro('invalid-argument');
    if (upd) { const ks = Object.keys(obj); if (ks.some((a) => ks.some((b) => b.indexOf(a + '.') === 0))) throw erro('invalid-argument'); }
  };
  function docSnap(p, d) { return { id: p.split('/').pop(), exists: d !== undefined, data: () => clone(d), ref: docRef(p) }; }
  function docRef(p) {
    return {
      id: p.split('/').pop(), path: p,
      async get() { const d = ler()[p]; if (!podeLer(p, d) && !(d === undefined && podeLer(p, {}))) throw erro('permission-denied'); return docSnap(p, d); },
      set(data, opt) { checar(data); return this.set0(data, opt); },
      async set0(data, opt) {
        const db = ler(), antes = db[p];
        let depois = opt && opt.merge && antes ? clone(antes) : {};
        if (opt && opt.merge) fundir(depois, data); else { if (temDel(data)) throw erro('invalid-argument'); depois = clone(data); }
        if (!podeEscrever(p, antes, depois)) throw erro('permission-denied');
        db[p] = depois; gravar(db);
      },
      update(obj) { checar(obj, true); return this.update0(obj); },
      async update0(obj) {
        const db = ler(), antes = db[p];
        if (antes === undefined) throw erro('not-found');
        const depois = clone(antes);
        Object.keys(obj).forEach((k) => por(depois, k.split('.'), obj[k]));
        if (!podeEscrever(p, antes, depois)) throw erro('permission-denied');
        db[p] = depois; gravar(db);
      },
      async delete() { const db = ler(), antes = db[p]; if (!podeEscrever(p, antes, undefined)) throw erro('permission-denied'); delete db[p]; gravar(db); },
      onSnapshot(next, err) {
        const d0 = ler()[p];
        if (!podeLer(p, d0) && !(d0 === undefined && podeLer(p, {}))) { setTimeout(() => err && err(erro('permission-denied')), 5); return () => { }; }
        const s = { next, sig: null, ler: () => { const d = ler()[p]; return { sig: d === undefined ? null : d, snap: docSnap(p, d) }; } };
        subs.push(s); setTimeout(() => { const v = s.ler(); s.sig = sinal(v.sig); next(v.snap); }, 5);
        return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
      }
    };
  }
  function consulta(col, filtros, ordem, lim) {
    const rodar = () => {
      const db = ler(), pre = col + '/';
      let ks = Object.keys(db).filter((k) => k.startsWith(pre) && k.slice(pre.length).indexOf('/') < 0);
      ks = ks.filter((k) => filtros.every((f) => db[k][f[0]] === f[2]));
      if (ordem) ks.sort((a, b) => (ordem[1] === 'desc' ? -1 : 1) * ((db[a][ordem[0]] > db[b][ordem[0]]) - (db[a][ordem[0]] < db[b][ordem[0]])));
      if (lim) ks = ks.slice(0, lim);
      const docs = ks.map((k) => docSnap(k, db[k]));
      return { sig: ks.map((k) => [k, db[k]]), snap: { docs, size: docs.length, forEach: (f) => docs.forEach(f) } };
    };
    const q = {
      where: (f, op, v) => consulta(col, filtros.concat([[f, op, v]]), ordem, lim),
      orderBy: (f, dir) => consulta(col, filtros, [f, dir || 'asc'], lim),
      limit: (n) => consulta(col, filtros, ordem, n),
      async get() { if (!podeConsultar(col, filtros)) throw erro('permission-denied'); return rodar().snap; },
      onSnapshot(next0, err) {
        if (!podeConsultar(col, filtros)) { setTimeout(() => err && err(erro('permission-denied')), 5); return () => { }; }
        /* docChanges, como o Firestore: o app só troca os documentos que mudaram */
        let prev = null;
        const next = (snap) => {
          const atual = {}, ch = [];
          snap.docs.forEach((d) => { atual[d.id] = JSON.stringify(d.data()); if (!prev || !(d.id in prev)) ch.push({ type: 'added', doc: d }); else if (prev[d.id] !== atual[d.id]) ch.push({ type: 'modified', doc: d }); });
          if (prev) Object.keys(prev).forEach((id) => { if (!(id in atual)) ch.push({ type: 'removed', doc: { id, data: () => undefined } }); });
          prev = atual; snap.docChanges = () => ch; next0(snap);
        };
        const s = { next, sig: null, ler: rodar };
        subs.push(s); setTimeout(() => { const v = rodar(); s.sig = sinal(v.sig); next(v.snap); }, 5);
        return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
      }
    };
    return q;
  }
  const fs = {
    enablePersistence: () => Promise.resolve(),
    doc: (p) => docRef(p),
    collection: (c) => Object.assign(consulta(c, [], null, 0), {
      doc: (id) => docRef(c + '/' + (id || ('auto' + Date.now().toString(36) + (seq++)))),
      add(data) { checar(data); const r = docRef(c + '/auto' + Date.now().toString(36) + (seq++)); return r.set(data).then(() => r); }
    }),
    batch() {
      const ops = [];
      return {
        set: (r, d, o) => ops.push(() => r.set(d, o)), update: (r, d) => ops.push(() => r.update(d)), delete: (r) => ops.push(() => r.delete()),
        commit: async () => { for (const f of ops) await f(); }
      };
    }
  };
  class Google { setCustomParameters() { } }
  const contas = () => JSON.parse(localStorage.getItem('fakeauth') || '{}');
  const comPerfil = (u) => Object.assign({}, u, {
    async updateProfile(p) { const c = contas(); if (c[u.email]) { c[u.email].nome = p.displayName; localStorage.setItem('fakeauth', JSON.stringify(c)); } if (user && user.uid === u.uid) { user.displayName = p.displayName; sessionStorage.setItem('fakeuser', JSON.stringify(user)); } }
  });
  const auth = {
    get currentUser() { return user; },
    async createUserWithEmailAndPassword(email, senha) {
      if (window.__senhaDesligada) throw erro('auth/operation-not-allowed');
      const c = contas();
      if (c[email]) throw erro('auth/email-already-in-use');
      if (String(senha).length < 6) throw erro('auth/weak-password');
      const uid = 'p-' + email.replace(/[^a-z]/g, '');
      c[email] = { senha, uid, nome: null }; localStorage.setItem('fakeauth', JSON.stringify(c));
      const u = { uid, email, emailVerified: false, displayName: null, provider: 'password', providerData: [{ providerId: 'password' }], isAnonymous: false };
      setUser(u); return { user: comPerfil(u) };
    },
    async signInWithEmailAndPassword(email, senha) {
      const c = contas()[email];
      if (!c || c.senha !== senha) throw erro('auth/invalid-credential');
      const u = { uid: c.uid, email, emailVerified: false, displayName: c.nome, provider: 'password', providerData: [{ providerId: 'password' }], isAnonymous: false };
      setUser(u); return { user: comPerfil(u) };
    },
    async sendPasswordResetEmail(email) { window.__resetPara = email; },
    onAuthStateChanged(cb) { ouvAuth.push(cb); setTimeout(() => cb(user), 5); },
    async signInWithPopup() {
      const g = window.__google; if (!g) throw erro('auth/popup-closed-by-user');
      const u = { uid: 'g-' + g.email.replace(/[^a-z]/g, ''), email: g.email, emailVerified: true, displayName: g.nome, provider: 'google.com', providerData: [{ providerId: 'google.com' }], isAnonymous: false };
      setUser(u); return { user: u };
    },
    async signInWithRedirect() { return this.signInWithPopup(); },
    async signOut() { setUser(null); }
  };
  const fsFn = () => fs; fsFn.FieldValue = { delete: () => DEL };
  const authFn = () => auth; authFn.GoogleAuthProvider = Google;
  window.firebase = { initializeApp() { }, auth: authFn, firestore: fsFn };
}

(async () => {
  const srv = await subir();
  const br = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await br.newContext({ viewport: { width: 400, height: 820 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await ctx.route(/firebase-config\.js/, (r) => r.fulfill({ body: 'window.CAM_FIREBASE = { apiKey: "teste", projectId: "teste" };', contentType: 'application/javascript' }));
  await ctx.route('**/gstatic.com/firebasejs/**', (r) => r.fulfill({ body: '', contentType: 'application/javascript' }));
  const erros = [];
  const abrir = async (h) => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erros.push(m.text()); });
    await p.addInitScript(falso, { mestre: MESTRE });
    await p.goto(srv.url + (h || ''));
    await p.waitForSelector('.entrada, .inicio, .mesa, .ficha');
    return p;
  };
  const entrar = async (p, email, nome) => {
    await p.evaluate((g) => { window.__google = g; }, { email, nome });
    await p.click('[data-a="entrar-google"]');
    await p.waitForSelector('.inicio');
  };
  const db = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('fakefs') || '{}'));
  const esperar = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 4000 }).then(() => true, () => false);

  // entrada
  const m = await abrir();
  ok(await m.isVisible('[data-a="entrar-google"]'), 'com Firebase configurado, mostra o botão do Google');
  await m.click('.entrada .guia-l'); await m.waitForSelector('.guia');
  ok(/Entrar/.test(await m.textContent('.guia')), 'como usar abre antes de entrar');
  await m.click('.guia a[href="#/"]'); await m.waitForSelector('.entrada');
  await entrar(m, MESTRE, 'Mestre Lucas');
  ok(await m.isVisible('.nav a[href="#/mesa"]'), 'mestre ganha a aba Mesa');

  const j = await abrir();
  await entrar(j, 'ana@teste.com', 'Ana Souza');
  ok(!(await j.isVisible('.nav a[href="#/mesa"]')), 'jogador não tem a aba Mesa');

  // jogador cria a ficha
  await j.click('[data-a="nova"][data-v="pj"]');
  await j.waitForSelector('.ficha');
  const idAna = await j.evaluate(() => APP.rota().id);
  await j.fill('input[data-k="nome"]', 'Kaori');
  await j.click('.at[data-key="at-fisico"] [data-n="1"]');
  await j.waitForTimeout(700);
  let base = await db(j);
  const doc = base['fichas/' + idAna];
  ok(doc && doc.dono === 'g-anatestecom' && doc.tipo === 'pj', 'ficha do jogador grava com dono e tipo');
  ok(doc && doc.d.nome === 'Kaori' && doc.d.attr.fisico === 2, 'campos gravam no Firestore (debounce)');
  ok(doc && doc.d.jogador === 'Ana Souza', 'nome do jogador vem do Google');
  ok(!JSON.stringify(base).includes('@'), 'e-mail não vai pro banco');

  // mestre vê ao vivo
  await m.goto(srv.url + '#/mesa');
  await m.waitForSelector('.mesa');
  ok(await esperar(m, () => /KAORI|Kaori/.test(document.querySelector('.mcs') && document.querySelector('.mcs').textContent)), 'mestre vê a ficha do jogador na Mesa');
  await j.goto(srv.url + '#/f/' + idAna + '/combate'); await j.waitForSelector('.st-pv');
  await m.click('.mc [data-a="st"][data-v="pv"][data-n="-5"]');
  ok(await esperar(j, () => document.querySelector('.st-pv .st-num b').textContent.trim() === '23'), 'jogador vê o dano que o mestre deu');

  // rolagem
  await j.click('.at-bt[data-v="fisico"]');
  ok(await esperar(m, () => /Teste de Físico/.test(document.querySelector('.feed') && document.querySelector('.feed').textContent)), 'mestre vê a rolagem do jogador');
  await j.click('.folha-x');

  // NPC escondido
  await m.click('[data-a="nova"][data-v="npc"]');
  await m.waitForSelector('.ficha');
  const idNpc = await m.evaluate(() => APP.rota().id);
  await m.fill('input[data-k="nome"]', 'Sukuna Falso');
  await m.waitForTimeout(600);
  await j.goto(srv.url + '#/'); await j.waitForSelector('.inicio'); await quadro(j);
  ok(!/Sukuna/.test(await j.textContent('#tela')), 'jogador não vê NPC oculto');
  await m.click('[data-a="esconder-nome"]');
  await m.check('input[data-raiz="visivel"]');
  await m.waitForTimeout(600);
  ok(await esperar(j, () => /Desconhecido/.test(document.querySelector('#tela').textContent)), 'NPC visível aparece como Desconhecido');
  ok(!/Sukuna/.test(await j.textContent('#tela')), 'nome real do NPC continua escondido');
  base = await db(m);
  ok(base['mestre/notas'] && base['mestre/notas'].nomes && base['mestre/notas'].nomes[idNpc] === 'Sukuna Falso', 'nome real fica em mestre/notas');
  ok(/Sukuna Falso/.test(await m.textContent('.ficha-id h1')), 'mestre continua vendo o nome real');

  // iniciativa
  await m.goto(srv.url + '#/mesa'); await m.waitForSelector('.mesa');
  await m.click('[data-a="ini-todos"]'); await quadro(m);
  await m.click('.mc.npc [data-a="ini-um"]'); await quadro(m);
  ok(await esperar(j, () => document.querySelectorAll('.ini-i').length === 2), 'jogador vê a iniciativa');
  ok(/Desconhecido/.test(await j.textContent('.ini')), 'NPC escondido aparece como Desconhecido na iniciativa');
  ok(!(await j.isVisible('[data-a="ini-prox"]')), 'jogador não mexe na iniciativa');
  ok(await esperar(j, () => !!document.querySelector('#aula.on .aula-c')) && !(await m.isVisible('#aula.on')), 'começou o combate: a explicação animada abre sozinha na jogadora (no mestre não)');
  await j.click('#aula [data-a="aula-x"]'); await quadro(j);

  // vez, alvo, ataque e reação entre aparelhos
  ok(await esperar(j, () => /Rodada 1/.test((document.querySelector('.vez-b') || {}).textContent || '')), 'jogador vê de quem é a vez em qualquer tela');
  for (let i = 0; i < 2 && !(await j.isVisible('.vez-b.minha')); i++) { await m.click('.mesa [data-a="ini-prox"]'); await j.waitForTimeout(250); }
  ok(await j.isVisible('.vez-b.minha') && /Sua vez/.test(await j.textContent('.vez-b')), 'na vez do jogador o botão avisa "Sua vez"');

  // permissões
  const negado = await j.evaluate(async () => {
    const r = {};
    try { await firebase.firestore().doc('mestre/notas').get(); r.notas = 'leu'; } catch (e) { r.notas = e.code; }
    try { await firebase.firestore().doc('mesa/combate').set({ rodada: 9, turno: 0, ordem: [] }); r.mesa = 'gravou'; } catch (e) { r.mesa = e.code; }
    try { await firebase.firestore().collection('fichas').doc(APP.R.novoId()).set({ dono: 'outro', tipo: 'pj', d: {} }); r.alheia = 'gravou'; } catch (e) { r.alheia = e.code; }
    return r;
  });
  ok(negado.notas === 'permission-denied' && negado.mesa === 'permission-denied' && negado.alheia === 'permission-denied', 'regras barram o jogador onde devem');

  // rolagem secreta do mestre não vai pro banco
  const antes = Object.keys(await db(m)).filter((k) => k.startsWith('rolagens/')).length;
  await m.click('#flutua'); await quadro(m);
  await m.check('input[data-a-chk="secreta"]');
  await m.click('[data-a="rolar-expr"][data-v="1d20"]'); await m.waitForTimeout(300);
  const depois = Object.keys(await db(m)).filter((k) => k.startsWith('rolagens/')).length;
  ok(antes === depois, 'rolagem secreta não vai pro banco');
  await m.click('.folha-x'); await quadro(m);
  await m.click('#flutua'); await quadro(m);
  await m.uncheck('input[data-a-chk="secreta"]'); await quadro(m);
  ok(await m.evaluate(() => !APP.estado.secreta), 'mestre desliga a rolagem secreta');
  await m.click('.folha-x');

  // ---------- mapa ----------
  await j.goto(srv.url + '#/mapa'); await j.waitForSelector('.tab'); await quadro(j);
  ok(!(await j.isVisible('[data-a="tab-moldes"]')), 'jogador não troca o mapa');
  await j.click('[data-a="tab-pecas"]'); await quadro(j);
  ok(await j.isVisible('.pc[data-v="' + idAna + '"]'), 'jogador pode pôr a própria ficha no mapa');
  ok(!(await j.isVisible('.pc[data-v="' + idNpc + '"]')), 'jogador não põe NPC no mapa');
  await j.click('.pc[data-v="' + idAna + '"]');
  await j.waitForSelector('.tk');
  await j.waitForTimeout(200);
  base = await db(j);
  const tkAna = Object.keys(base).find((k) => k.startsWith('tokens/') && base[k].ficha === idAna);
  ok(tkAna && base[tkAna].dono === 'g-anatestecom' && base[tkAna].nome === 'Kaori' && base[tkAna].oculto === false, 'peça do jogador grava com dono e nome da ficha');
  const idTkAna = tkAna ? tkAna.split('/')[1] : '';
  await m.goto(srv.url + '#/mapa'); await m.waitForSelector('.tab');
  ok(await esperar(m, (id) => !!document.querySelector('.tk[data-tk="' + id + '"]'), idTkAna), 'mestre vê a peça do jogador');
  const zj = await j.evaluate(() => APP.vista.z);
  const bx = await j.locator('.tk[data-tk="' + idTkAna + '"]').boundingBox();
  const x0 = base[tkAna].x;
  await j.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await j.mouse.down();
  await j.mouse.move(bx.x + bx.width / 2 + 2 * 64 * zj, bx.y + bx.height / 2, { steps: 8 });
  ok(/\d+ m/.test(await j.textContent('.tab-m')), 'arrastando mostra a distância em metros');
  await j.mouse.up();
  ok(await esperar(m, (a) => APP.estado.tokens[a.id] && APP.estado.tokens[a.id].x === a.x, { id: idTkAna, x: x0 + 2 }), 'mestre vê a peça andar dois quadrados');
  await m.click('[data-a="tab-pecas"]'); await quadro(m);
  await m.click('.pc[data-v="' + idNpc + '"]');
  ok(await esperar(j, () => [...document.querySelectorAll('.tk-n')].some((e) => e.textContent === 'Desconhecido')), 'jogador vê a peça do NPC como Desconhecido');
  base = await db(m);
  const tkNpc = Object.keys(base).find((k) => k.startsWith('tokens/') && base[k].ficha === idNpc);
  const idTkNpc = tkNpc ? tkNpc.split('/')[1] : '';
  ok(tkNpc && !/Sukuna/.test(JSON.stringify(base[tkNpc])), 'nome real do NPC não vai pra peça');
  ok(!(await j.$eval('.tk[data-tk="' + idTkNpc + '"]', (e) => e.classList.contains('meu'))), 'jogador não arrasta a peça do NPC');
  const negTk = await j.evaluate(async (id) => { try { await firebase.firestore().collection('tokens').doc(id).update({ x: 0 }); return 'mexeu'; } catch (e) { return e.code; } }, idTkNpc);
  ok(negTk === 'permission-denied', 'regras barram o jogador de mexer na peça dos outros');
  const dtTk = await m.evaluate((i) => APP.c(i).vel, idNpc);
  ok(base[tkNpc].dt === dtTk && base[tkNpc].preso === false, 'peça do NPC leva a DT pra acertar');

  // alvo (só quem está no mapa), ataque e reação entre aparelhos
  await m.goto(srv.url + '#/mesa'); await m.waitForSelector('.mesa');
  await j.goto(srv.url + '#/f/' + idAna + '/combate'); await j.waitForSelector('.alvo-cartao');
  ok(/Desconhecido/.test(await j.textContent('.alvo-cartao')) && !/Sukuna/.test(await j.textContent('.alvo-cartao')), 'jogador escolhe o alvo sem ver o nome escondido');
  await j.click('.alvo-c[data-v="' + idNpc + '"]'); await quadro(j);
  const dtNpc = await m.evaluate((i) => APP.c(i).vel, idNpc);
  ok(Number((await j.textContent('.dt-l b')).trim()) === dtNpc, 'jogador vê a DT do alvo (' + dtNpc + ')');
  await j.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await j.click('.at-bt[data-v="fisico"]'); await quadro(j);
  await j.evaluate(() => { Math.random = window.__r; });
  ok(await esperar(m, () => document.querySelector('#pop.on .pop-c') && /Kaori/.test(document.querySelector('#pop').textContent) && /contra Desconhecido/.test(document.querySelector('#pop').textContent)), 'mestre recebe o aviso do ataque na hora');
  ok(await m.isVisible('#pop [data-a="reagir"][data-v="bloquear"]'), 'o dono do alvo pode reagir pelo aviso');
  base = await db(m);
  const rAt = Object.values(base).find((r) => r && r.acao === 'ataque');
  ok(rAt && rAt.alvo === 'Desconhecido' && rAt.alvoId === idNpc && rAt.ok === true && rAt.critico === true, 'ataque vai pro banco com alvo, DT e crítico');
  ok(!JSON.stringify(Object.keys(base).filter((k) => k.startsWith('rolagens/')).map((k) => base[k])).includes('Sukuna'), 'nome real do NPC não vai pras rolagens');
  await m.click('#pop [data-a="reagir"][data-v="bloquear"]'); await quadro(m);
  ok(/Bloquear/.test(await m.textContent('.folha .res-tit')), 'mestre rola o bloqueio');
  await m.click('.folha-x');
  ok(await esperar(j, () => document.querySelector('#pop.on') && /Bloquear/.test(document.querySelector('#pop').textContent) && /contra o ataque de Kaori/.test(document.querySelector('#pop').textContent)), 'jogador vê a reação do alvo');
  ok(await esperar(j, () => /Bloquear/.test(document.querySelector('.aba-corpo').textContent)), 'rolagens da mesa aparecem na aba Combate do jogador');
  await j.click('#pop [data-a="pop-ver"]'); await quadro(j);
  ok(await j.isVisible('.folha .res-alvo') && !(await j.isVisible('.folha .reage')), 'tocar no aviso abre a rolagem, sem reação pra quem não é o alvo');
  await j.click('.folha-x');
  const velhas = await j.evaluate(async () => {
    try { await firebase.firestore().collection('rolagens').add({ uid: APP.estado.user.uid, quem: 'x', ficha: '', titulo: 't', texto: 'y', total: 1, em: Date.now(), critico: false, efeito: 'z'.repeat(301) }); return 'gravou'; } catch (e) { return e.code; }
  });
  ok(velhas === 'permission-denied', 'efeito grande demais é barrado');

  // agir pelo mapa: o jogador toca no NPC e ataca; o mestre vê grande no meio do mapa e reage por lá
  await m.goto(srv.url + '#/mapa'); await m.waitForSelector('.tab');
  await j.goto(srv.url + '#/mapa'); await j.waitForSelector('.tk[data-tk="' + idTkNpc + '"]'); await quadro(j);
  await j.click('.tk[data-tk="' + idTkNpc + '"]'); await quadro(j);
  ok(await j.isVisible('.tp-agir') && /Desconhecido/.test(await j.textContent('.tab-sel')) && !/Sukuna/.test(await j.textContent('.tab-sel')), 'jogador toca no NPC e vê o que pode fazer nele');
  ok(!(await j.isVisible('[data-a="tk-tirar"]')), 'jogador age no NPC mas não mexe na peça dele');
  await j.click('.tp-agir .tp-teste summary'); await quadro(j);
  await j.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await j.click('.tp-agir .at-bt[data-v="teste:agilidade"]'); await quadro(j);
  await j.evaluate(() => { Math.random = window.__r; });
  ok(await j.isVisible('.palco-c') && /Acertou/.test(await j.textContent('.palco-c')), 'jogador vê o próprio ataque grande no meio do mapa');
  ok(await esperar(m, () => { const c = document.querySelector('.palco-c'); return !!c && /Kaori/.test(c.textContent) && /Agilidade/.test(c.textContent); }), 'mestre vê o ataque grande no meio do mapa');
  ok(await m.isVisible('.palco-c [data-a="reagir"][data-v="desviar"]') && !(await m.isVisible('#pop.on')), 'mestre reage pelo aviso grande (sem o aviso do topo)');
  ok(await esperar(m, () => document.querySelectorAll('.tab-fx .fxm').length > 0), 'efeito aparece no mapa do mestre');
  await m.click('.palco-c [data-a="reagir"][data-v="desviar"]'); await quadro(m);
  ok(/Desviar/.test(await m.textContent('.palco-c')), 'a reação também aparece grande');
  ok(await esperar(j, () => /Desviar/.test((document.querySelector('.palco-c') || {}).textContent || '')), 'jogador vê a reação do NPC no mapa');
  await m.click('.palco-c'); await m.waitForSelector('.palco-c', { state: 'detached' });
  await j.click('[data-a="tab-sel-x"]');
  await m.click('.tk[data-tk="' + idTkNpc + '"]'); await quadro(m);
  await m.click('[data-a="tk-oculto"]');
  ok(await esperar(j, (id) => !document.querySelector('.tk[data-tk="' + id + '"]'), idTkNpc), 'peça escondida some pro jogador');
  ok(await esperar(m, (id) => !!document.querySelector('.tk.oculto[data-tk="' + id + '"]'), idTkNpc), 'mestre continua vendo a peça escondida');
  await m.click('[data-a="tab-sel-x"]');
  await m.click('[data-a="tab-moldes"]'); await quadro(m);
  await m.click('.trocar-fundo summary'); await quadro(m);
  await m.click('.molde[data-v="metro"]');
  ok(await esperar(j, () => APP.mapaAtual().molde === 'metro'), 'jogador vê o mapa que o mestre escolheu');
  await m.click('.folha-x');

  // névoa: o jogador não vê nem ataca o que está no escuro
  await m.evaluate((id) => APP.banco.token(id, { oculto: false }), idTkNpc);
  await esperar(j, (id) => !!document.querySelector('.tk[data-tk="' + id + '"]'), idTkNpc);
  await m.evaluate((id) => {
    const t = APP.estado.tokens[id], mp = APP.mapaAtual(), a = new Array(mp.w * mp.h + 1).join('0').split('');
    a[Math.min(t.y, mp.h - 1) * mp.w + Math.min(t.x, mp.w - 1)] = '1';
    return APP.banco.mapa({ nevoa: a.join('') });
  }, idTkNpc);
  ok(await esperar(j, (id) => !document.querySelector('.tk[data-tk="' + id + '"]') && !!document.querySelector('.tab-nevoa:not(.gm)'), idTkNpc), 'peça na névoa some pro jogador');
  ok(await j.evaluate((a) => !APP.alvos(a.ana).some((x) => x.id === a.npc), { ana: idAna, npc: idNpc }), 'jogador não escolhe de alvo quem está na névoa');
  ok(await esperar(m, (id) => !!document.querySelector('.tk[data-tk="' + id + '"]') && !!document.querySelector('.tab-nevoa.gm'), idTkNpc), 'mestre vê através da névoa');
  await m.evaluate(() => APP.banco.mapa({ nevoa: null }));
  ok(await esperar(j, (id) => !!document.querySelector('.tk[data-tk="' + id + '"]') && !document.querySelector('.tab-nevoa'), idTkNpc), 'tirar a névoa mostra a peça de novo');

  // ataque completo entre aparelhos: o NPC do mestre bate na Kaori; o aparelho dela pergunta a reação e tira o PV uma vez só
  const pvAna0 = await j.evaluate((id) => APP.c(id).atual.pv, idAna);
  // golpe só alcança quem está do lado: o mestre põe o NPC junto da Kaori 
  await m.evaluate((a) => { const t = APP.estado.tokens[a.ana]; return APP.banco.token(a.npc, { x: t.x + 1, y: t.y }); }, { ana: idTkAna, npc: idTkNpc });
  await esperar(m, (a) => APP.estado.tokens[a.npc].x === APP.estado.tokens[a.ana].x + 1, { ana: idTkAna, npc: idTkNpc });
  await m.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  const atq1 = await m.evaluate((a) => !!APP.atacar(a.npc, a.ana, { tipo: 'golpe', qual: 'punho' }), { npc: idNpc, ana: idAna });
  await m.evaluate(() => { Math.random = window.__r; });
  ok(await esperar(j, () => !!document.querySelector('.palco-c [data-a="nao-reagir"]')), 'jogadora vê o golpe chegando e pode reagir' + (atq1 ? '' : ' (' + await m.textContent('#toast') + ')'));
  ok(!(await m.isVisible('.palco-c [data-a="nao-reagir"]')), 'o mestre não reage pela ficha da jogadora');
  base = await db(m);
  const rGolpe = Object.values(base).filter((r) => r && r.acao === 'ataque' && r.alvoId === idAna).pop();
  ok(rGolpe && rGolpe.dano > 0 && /\d/.test(rGolpe.danoTxt) && rGolpe.ap === true, 'o dano já vai junto com o ataque, e o mestre já aplicou (' + (rGolpe && rGolpe.dano) + ')');
  const t0 = Date.now();
  ok(await esperar(m, (a) => APP.c(a.id).atual.pv === a.pv, { id: idAna, pv: pvAna0 - rGolpe.dano }) && Date.now() - t0 < 5000, 'PV da Kaori cai na hora no aparelho do mestre, antes de ela reagir (' + (Date.now() - t0) + ' ms)');
  await j.click('.palco-c [data-a="nao-reagir"]'); await quadro(j);
  base = await db(m);
  const marcas = Object.keys(base['fichas/' + idAna].levou || {});
  ok(marcas.length === 1 && base['fichas/' + idAna].levou[marcas[0]].v === rGolpe.dano, 'a ficha guarda a marca do golpe');
  await j.evaluate((id) => { const r = Object.values(APP.estado.rolagens || {}).find((x) => x && x.alvoId === id && x.acao === 'ataque' && x.dano); APP.resolver(r); }, idAna);
  await j.waitForTimeout(600);
  base = await db(m);
  ok(Object.keys(base['fichas/' + idAna].levou || {}).length === 1 && await j.evaluate((a) => APP.c(a.id).atual.pv === a.pv, { id: idAna, pv: await m.evaluate((id) => APP.c(id).atual.pv, idAna) }), 'o mesmo golpe não tira PV duas vezes');
  ok(await esperar(m, () => /levou o golpe/.test((document.querySelector('.palco-c') || {}).textContent || '')), 'mestre vê que ela levou o golpe');
  await m.click('.palco-c'); await m.waitForSelector('.palco-c', { state: 'detached' });
  if (await j.isVisible('.palco-c')) { await j.click('.palco-c'); await j.waitForSelector('.palco-c', { state: 'detached' }); }

  // peça sem ficha do mestre: a jogadora agarra e a condição aparece na peça pra ela na hora
  const idGu = await m.evaluate(() => APP.banco.criarToken({ dono: APP.estado.user.uid, ficha: '', nome: 'Guerreiro', foto: '', tipo: 'peca', x: 2, y: 2, tam: 1, oculto: false, em: Date.now() }));
  ok(await esperar(j, (k) => !!APP.estado.tokens[k], idGu), 'jogadora vê a peça avulsa do mestre');
  await m.evaluate((a) => { const t = APP.estado.tokens[a.ana]; return APP.banco.token(a.gu, { x: t.x, y: t.y + 1 }); }, { ana: idTkAna, gu: idGu });
  await esperar(j, (a) => APP.estado.tokens[a.gu].y === APP.estado.tokens[a.ana].y + 1, { ana: idTkAna, gu: idGu });
  await j.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await j.evaluate((a) => APP.atacar(a.ana, 'tk:' + a.tk, { tipo: 'fisica', id: 'agarrar' }), { ana: idAna, tk: idGu });
  await j.evaluate(() => { Math.random = window.__r; });
  ok(await esperar(j, (k) => { const t = APP.estado.tokens[k]; return !!(t && t.cond && t.cond.agarrado); }, idGu), 'o aparelho do mestre põe Agarrado na peça e a jogadora vê na hora');
  await m.evaluate((k) => APP.banco.apagarToken(k), idGu);
  if (await m.isVisible('.palco-c')) { await m.click('.palco-c'); await m.waitForSelector('.palco-c', { state: 'detached' }); }
  if (await j.isVisible('.palco-c')) { await j.click('.palco-c'); await j.waitForSelector('.palco-c', { state: 'detached' }); }

  // Imobilizado: a jogadora não arrasta a própria peça
  await m.evaluate((id) => APP.mexer(id, { 'd.cond.imobilizado': true }), idAna);
  ok(await esperar(j, (id) => !!document.querySelector('.tk.presa[data-tk="' + id + '"] .tk-preso'), idTkAna), 'peça da jogadora mostra que está presa');
  const tkPreso = await j.evaluate((id) => ({ x: APP.estado.tokens[id].x, y: APP.estado.tokens[id].y }), idTkAna);
  const bPreso = await j.locator('.tk[data-tk="' + idTkAna + '"]').boundingBox();
  await j.waitForFunction(() => !document.querySelector('.palco-c'), null, { timeout: 8000 }).catch(() => { }); await quadro(j);
  const bPreso2 = await j.locator('.tk[data-tk="' + idTkAna + '"]').boundingBox(); Object.assign(bPreso, bPreso2);
  await j.mouse.move(bPreso.x + bPreso.width / 2, bPreso.y + bPreso.height / 2); await j.mouse.down();
  await j.mouse.move(bPreso.x + bPreso.width / 2 + 2 * 64, bPreso.y + bPreso.height / 2, { steps: 8 }); await j.mouse.up(); await j.waitForTimeout(300);
  base = await db(m);
  ok(base['tokens/' + idTkAna].x === tkPreso.x && base['tokens/' + idTkAna].y === tkPreso.y && /preso/.test(await j.textContent('#toast')), 'presa, a peça não sai do lugar e avisa');
  await m.evaluate((id) => APP.mexer(id, { 'd.cond.imobilizado': null }), idAna);
  ok(await esperar(j, (id) => !document.querySelector('.tk.presa[data-tk="' + id + '"]'), idTkAna), 'solta, a peça volta ao normal');

  // ações da vez: o agarrar já gastou a Principal, então o soco não sai até o mestre liberar
  ok(await j.evaluate((a) => APP.atacar(a.ana, a.npc, { tipo: 'golpe', qual: 'punho' }) === null, { ana: idAna, npc: idNpc }) && /gasta a Principal/.test(await j.textContent('#toast')), 'jogadora: a segunda Principal na mesma vez não sai');
  const liberar = async () => { await m.evaluate((id) => APP.acoes['ac-liberar'](id), idAna); return esperar(j, (id) => !((APP.ficha(id).d.combate || {}).ac || {}).p, idAna); };
  ok(await liberar(), 'Liberar ações do mestre chega na jogadora');
  // a jogadora soca o NPC: quem aplica é o aparelho do mestre
  const pvNpc0 = await m.evaluate((id) => APP.c(id).atual.pv, idNpc);
  await j.click('.tk[data-tk="' + idTkNpc + '"]'); await quadro(j);
  await j.evaluate(() => { window.__r = Math.random; Math.random = () => 0.99; });
  await j.click('.tp-agir [data-v="golpe:punho"]'); await quadro(j);
  await j.evaluate(() => { Math.random = window.__r; });
  ok(await esperar(m, () => !!document.querySelector('.palco-c [data-a="nao-reagir"]')), 'o mestre pode reagir pelo NPC');
  base = await db(m);
  const rSoco = Object.values(base).filter((r) => r && r.acao === 'ataque' && r.alvoId === idNpc && r.dano).pop();
  ok(rSoco && await esperar(m, (a) => APP.c(a.id).atual.pv === a.pv, { id: idNpc, pv: pvNpc0 - rSoco.dano }), 'PV do NPC cai na hora, sem esperar o mestre (' + (rSoco && rSoco.dano) + ')');
  await m.click('.palco-c [data-a="nao-reagir"]'); await quadro(m);
  ok(await m.evaluate((a) => APP.c(a.id).atual.pv === a.pv, { id: idNpc, pv: pvNpc0 - rSoco.dano }), 'deixar assim não tira de novo');
  ok(await esperar(j, () => /levou o golpe/.test((document.querySelector('.palco-c') || {}).textContent || '')), 'jogadora vê que o NPC levou o golpe');
  await m.click('.palco-c'); await m.waitForSelector('.palco-c', { state: 'detached' });
  await j.click('.palco-c'); await j.waitForSelector('.palco-c', { state: 'detached' });
  await j.click('[data-a="tab-sel-x"]');

  // Vampirismo entre aparelhos: o preso perde PV e quem prendeu recupera metade, grave quem puder gravar
  await j.evaluate((id) => APP.mexer(id, { 'd.dano.pv': 10 }), idAna);
  await esperar(m, (id) => APP.ficha(id).d.dano.pv === 10, idAna);
  await m.evaluate((a) => APP.mexer(a.npc, { 'd.dano.pv': 0, 'd.cond.imobilizado': true, 'd.condT.imobilizado': { t: 3, de: 'Kaori', por: 'Laço', dt: 12, fid: a.ana, vamp: 50 } }), { npc: idNpc, ana: idAna });
  await m.evaluate((id) => APP.status(id, 'pv', -6), idNpc);
  ok(await esperar(j, (id) => APP.ficha(id).d.dano.pv === 7, idAna) && await esperar(j, () => /recupera 3 PV/.test(document.querySelector('#toast').textContent)), 'Vampirismo: o mestre tira 6 PV do preso e a Kaori recupera 3 na hora, com aviso');
  await m.evaluate((a) => { APP.mexer(a.npc, { 'd.cond.imobilizado': null, 'd.condT': null, 'd.dano.pv': 8 }); APP.mexer(a.ana, { 'd.cond.imobilizado': true, 'd.condT.imobilizado': { t: 3, de: 'Bruto', por: 'Laço', dt: 12, fid: a.npc, vamp: 50 } }); }, { npc: idNpc, ana: idAna });
  await esperar(j, (id) => !!(APP.ficha(id).d.condT || {}).imobilizado, idAna);
  await j.evaluate((id) => APP.status(id, 'pv', -4), idAna);
  ok(await esperar(m, (id) => APP.ficha(id).d.dano.pv === 6, idNpc), 'a jogadora não grava no NPC: o aparelho do mestre cura ao receber o aviso');
  base = await db(m);
  const rVamp = Object.values(base).filter((r) => r && r.acao === 'vamp').pop();
  ok(rVamp && rVamp.dano === 2 && !rVamp.ap && rVamp.ficha === idNpc && Object.values(base['fichas/' + idNpc].levou || {}).some((l) => l.cura === 2), 'o aviso vai com quanto curar, e a cura fica marcada pra não repetir');
  await m.evaluate((a) => { APP.mexer(a.npc, { 'd.dano.pv': 0 }); APP.mexer(a.ana, { 'd.cond.imobilizado': null, 'd.condT': null, 'd.dano.pv': 0 }); }, { npc: idNpc, ana: idAna });
  await esperar(j, (id) => !(APP.ficha(id).d.cond || {}).imobilizado, idAna);

  // mapas salvos: só o mestre lê; ele prepara a escola com um corpo e põe na mesa
  const negCena = await j.evaluate(async () => Promise.all(['cena', 'peca', 'fundo'].map((k) => firebase.firestore().collection('mestre').where('k', '==', k).get().then(() => 'leu', (e) => e.code))));
  ok(negCena.every((c) => c === 'permission-denied'), 'jogador não lê os mapas guardados');
  await m.click('[data-a="tab-moldes"]'); await quadro(m);
  await m.click('[data-a="cena-novo"]'); await quadro(m);
  await m.fill('#cena-nome', 'Escola');
  await m.click('.molde[data-v="jujutsu"]'); await m.waitForSelector('.tab-prep');
  await m.click('[data-a="tab-pecas"]'); await quadro(m);
  await m.click('.obj-b[data-v="corpo"]'); await m.waitForSelector('.tk-obj');
  await j.waitForTimeout(200);
  ok(await j.evaluate(() => APP.mapaAtual().molde === 'metro' && !document.querySelector('.tk-obj')), 'jogador não vê o mapa que o mestre prepara');
  await m.click('.tab-prep [data-a="cena-mesa"]'); await quadro(m);
  await m.click('.folha [data-a="cena-mesa-ok"]');
  ok(await esperar(j, () => APP.mapaAtual().molde === 'jujutsu' && !!document.querySelector('.tk-obj')), 'pôr na mesa: jogador passa a ver a escola com o corpo');
  ok(await esperar(j, (a) => !!document.querySelector('.tk[data-tk="' + a.ana + '"]') && !document.querySelector('.tk[data-tk="' + a.npc + '"]'), { ana: idTkAna, npc: idTkNpc }), 'a peça do jogador vai junto; o NPC fica no mapa guardado');
  base = await db(m);
  ok(base['mestre/peca-' + idTkNpc] && base['mestre/peca-' + idTkNpc].cena && !base['tokens/' + idTkNpc], 'NPC guardado no mapa velho');
  const salvos = Object.keys(base).filter((k) => /^(cenas|cenaFundos|guardadas)\//.test(k));
  ok(!salvos.length && Object.keys(base).some((k) => k.startsWith('mestre/cena-')), 'mapas salvos só na coleção mestre (funciona com as regras velhas)');

  // duas peças no mesmo quadrado: lado a lado, e o jogador pega a dele
  const ana0 = base['tokens/' + idTkAna];
  await m.evaluate((a) => APP.banco.criarToken({ dono: APP.estado.user.uid, ficha: '', nome: 'Guarda', foto: '', tipo: 'peca', x: a.x, y: a.y, tam: 1, oculto: false, em: Date.now() }), ana0);
  ok(await esperar(j, () => document.querySelectorAll('.tk.junto').length === 2), 'jogador vê as duas peças lado a lado');
  await j.evaluate((a) => { const s = document.querySelector('.tab').getBoundingClientRect(); APP.vista = { x: s.width / 2 - (a.x * 64 + 32), y: 200 - (a.y * 64 + 32), z: 1 }; APP.render(); }, ana0);
  await quadro(j); await j.waitForTimeout(350);
  const bAna = await j.locator('.tk[data-tk="' + idTkAna + '"]').boundingBox();
  const meio = { x: 200, y: bAna.y + bAna.height / 2 };
  /* no combate, a peça de quem não é mestre anda até o limite da rodada (metade da Velocidade); ela já andou nesta rodada, então começa do zero aqui */
  const limAna = await j.evaluate((id) => { APP.movIni = {}; const mv = APP.movDe(id, APP.estado.tokens[id]); return mv ? mv.lim : 99; }, idTkAna);
  await j.mouse.move(meio.x, meio.y); await j.mouse.down();
  await j.mouse.move(meio.x, meio.y + 3 * 64, { steps: 10 }); await j.waitForTimeout(400);
  ok(await esperar(m, (a) => APP.estado.tokens[a.id] && APP.estado.tokens[a.id].y === a.y, { id: idTkAna, y: ana0.y + 3 }), 'mestre vê a peça andando antes do jogador soltar');
  await j.mouse.up(); await j.waitForTimeout(200);
  base = await db(m);
  const guarda = Object.keys(base).find((k) => k.startsWith('tokens/') && base[k].nome === 'Guarda');
  const anda = Math.min(3, Math.trunc(limAna / 2));
  ok(base['tokens/' + idTkAna].y === ana0.y + anda && base[guarda].y === ana0.y, 'no meio das duas, o jogador pega a peça dele (lim ' + limAna + ', y ' + base['tokens/' + idTkAna].y + ' de ' + ana0.y + ', guarda ' + base[guarda].y + ')');
  if (anda < 3) ok(/parou no limite/.test(await j.textContent('#toast')), 'no combate, a peça do jogador para no limite de ' + limAna + ' m (' + await j.textContent('#toast') + ')');
  if (limAna < 99) {
    const xAna = base['tokens/' + idTkAna].x;
    await m.evaluate((a) => APP.banco.token(a.id, { x: a.x + 5 }), { id: idTkAna, x: xAna });
    await esperar(j, (a) => APP.estado.tokens[a.id].x === a.x + 5, { id: idTkAna, x: xAna });
    const andouAna = await j.evaluate((id) => APP.movDe(id, APP.estado.tokens[id]).andou, idTkAna);
    ok(andouAna === 2 * anda, 'o mestre mudar a peça de lugar não conta como passo dela (' + andouAna + ' m)');
    await m.evaluate((a) => APP.banco.token(a.id, { x: a.x }), { id: idTkAna, x: xAna });
    await esperar(j, (a) => APP.estado.tokens[a.id].x === a.x, { id: idTkAna, x: xAna });
  }
  ok(await esperar(j, () => !document.querySelector('.tk.junto')), 'separadas, voltam ao tamanho normal');
  await m.evaluate((k) => APP.banco.apagarToken(k), guarda.split('/')[1]);

  // ---------- celular ----------
  await j.goto(srv.url + '#/cel'); await j.waitForSelector('.cel');
  ok(await esperar(j, () => { const l = APP.estado.linhas[APP.estado.user.uid]; return !!l && l.nome === 'Kaori'; }), 'linha do jogador nasce com o nome do personagem');
  await m.goto(srv.url + '#/cel'); await m.waitForSelector('.cel');
  await m.fill('#cel-npc', 'Número desconhecido'); await m.click('form[data-a-submit="cel-npc"] button');
  ok(await esperar(m, () => /Número desconhecido/.test((document.querySelector('select[data-a-mudar="cel-como"]') || {}).textContent || '')), 'mestre cria um contato NPC e fala como ele');
  base = await db(m);
  const npcL = (Object.keys(base).find((k) => k.startsWith('linhas/npc-')) || '').split('/')[1];
  ok(!(await j.isVisible('.cel-conv[href="#/cel/' + npcL + '"]')), 'contato do mestre não aparece pro jogador antes de falar');
  await m.click('.cel-conv[href="#/cel/g-anatestecom"]'); await m.waitForSelector('#cel-txt');
  await m.fill('#cel-txt', 'Oi Kaori. Sei o que você viu.'); await m.press('#cel-txt', 'Enter');
  ok(await esperar(j, () => (document.querySelector('.nav-n') || {}).textContent === '1'), 'jogador ganha o aviso de mensagem nova');
  ok(await esperar(j, (id) => !!document.querySelector('.cel-conv.nova[href="#/cel/' + id + '"]'), npcL), 'conversa nova aparece na lista do jogador');
  await j.click('.cel-conv[href="#/cel/' + npcL + '"]'); await j.waitForSelector('#cel-txt'); await quadro(j);
  ok(/Sei o que você viu/.test(await j.textContent('.cel-msgs')), 'jogador lê a mensagem do NPC');
  ok(!(await j.isVisible('.nav-n')), 'abriu a conversa, conta como lida');
  await j.fill('#cel-txt', 'Quem é você?'); await j.press('#cel-txt', 'Enter');
  ok(await esperar(m, () => /Quem é você/.test((document.querySelector('.cel-msgs') || {}).textContent || '')), 'mestre recebe a resposta na hora');
  await m.click('.cel-ctrl summary'); await quadro(m);
  await m.click('[data-a="cel-ruido"][data-v="3"]');
  await esperar(j, () => APP.estado.cel.ruido === 3);
  await j.goto(srv.url + '#/cel/todos'); await j.waitForSelector('#cel-txt');
  const orig = 'Estou indo pra estação agora mesmo, me esperem perto da saída norte do metrô';
  await j.fill('#cel-txt', orig); await j.press('#cel-txt', 'Enter');
  await j.waitForTimeout(300);
  base = await db(j);
  const grupo = Object.keys(base).filter((k) => k.startsWith('msgs/') && base[k].para === 'todos').map((k) => base[k]);
  ok(grupo.length === 1 && grupo[0].texto !== orig && grupo[0].ruido === 3, 'com interferência a mensagem chega embaralhada');
  ok(await esperar(m, () => APP.estado.msgs.some((x) => x.para === 'todos')), 'mestre vê o grupo');
  await m.click('[data-a="cel-sinal"]');
  ok(await esperar(j, () => !!document.querySelector('.cel-aviso.mudo')), 'linha cortada: jogador fica sem serviço');
  const negMsg = await j.evaluate(async () => { const u = APP.estado.user.uid; try { await firebase.firestore().collection('msgs').add({ de: u, deUid: u, deNome: 'Kaori', para: 'todos', texto: 'fura', em: Date.now(), ruido: 0 }); return 'foi'; } catch (e) { return e.code; } });
  ok(negMsg === 'permission-denied', 'regras barram mensagem sem sinal');
  await m.click('[data-a="cel-sinal"]');
  ok(await esperar(j, () => !!document.querySelector('#cel-txt')), 'mestre religa a linha');
  await m.click('[data-a="cel-cortar"][data-v="g-anatestecom"]');
  ok(await esperar(j, () => !!document.querySelector('.cel-aviso.mudo')), 'mestre corta o sinal só de um jogador');
  await m.click('[data-a="cel-cortar"][data-v="g-anatestecom"]');
  await m.click('[data-a="cel-ruido"][data-v="0"]');
  ok(await esperar(j, () => !!document.querySelector('#cel-txt') && APP.estado.cel.ruido === 0), 'sinal volta pro jogador');
  // áudio (microfone falso do Chrome)
  await j.click('[data-a="cel-gravar"]');
  ok(await j.waitForSelector('.cel-grav', { timeout: 4000 }).then(() => true, () => false), 'grava áudio');
  await j.waitForTimeout(1300);
  await j.click('.cel-grav [data-a="cel-gravar"]');
  ok(await esperar(m, () => APP.estado.msgs.some((x) => x.aud)), 'mestre recebe o áudio');
  base = await db(m);
  const aud = Object.keys(base).find((k) => k.startsWith('audios/'));
  ok(!!aud && /^data:audio\//.test(base[aud].dado) && base[aud].dado.length < 650000, 'áudio fica pequeno no banco');
  await m.goto(srv.url + '#/cel/todos'); await m.waitForSelector('.msg-aud');
  await m.click('.msg-aud');
  ok(await esperar(m, (id) => !!APP.cel.audios[id], aud ? aud.split('/')[1] : ''), 'mestre baixa e toca o áudio');

  // ---------- usuário e senha ----------
  const k = await abrir();
  ok(await k.isVisible('[data-a="com-senha"]'), 'entrada tem a opção de usuário e senha');
  await k.click('[data-a="com-senha"]'); await quadro(k);
  await k.fill('#s-user', 'Rin Teste'); await k.fill('#s-senha', '123');
  await k.click('[data-a="senha-criar"]'); await quadro(k);
  ok(/Senha fraca/.test(await k.textContent('.aviso-erro')), 'senha curta é recusada');
  await k.fill('#s-senha', 'segredo1'); await k.click('[data-a="senha-criar"]');
  await k.waitForSelector('.inicio');
  ok(await k.evaluate(() => APP.estado.user.nome) === 'Rin Teste', 'conta com senha usa o nome de usuário');
  ok(!(await k.isVisible('.nav a[href="#/mesa"]')), 'conta com senha não vira mestre');
  ok(!!(await k.evaluate(() => JSON.parse(localStorage.getItem('fakeauth'))['rin.teste@marcos-mili.github.io'])), 'usuário sem e-mail vira um e-mail interno');
  await k.click('[data-a="nova"][data-v="pj"]'); await k.waitForSelector('.ficha');
  const idRin = await k.evaluate(() => APP.rota().id);
  await k.waitForTimeout(200);
  ok(((await db(k))['fichas/' + idRin] || {}).dono === 'p-rintestemarcosmiligithubio', 'conta com senha salva ficha no banco');
  await k.goto(srv.url + '#/cel/g-anatestecom'); await k.waitForSelector('#cel-txt');
  await k.fill('#cel-txt', 'Kaori, sou eu, a Rin'); await k.press('#cel-txt', 'Enter');
  ok(await esperar(j, () => !!document.querySelector('.nav-n')), 'jogador recebe mensagem de outro jogador');
  await m.goto(srv.url + '#/cel'); await m.waitForSelector('.cel-lista');
  ok(await esperar(m, () => /Grampo/.test(document.querySelector('.cel-lista').textContent)), 'mestre ouve a conversa entre jogadores (grampo)');
  base = await db(m);
  ok(Object.keys(base).filter((x) => x.startsWith('msgs/')).every((x) => base[x].deNome && base[x].deNome !== 'Número desconhecido' || base[x].de.startsWith('npc-')), 'quem manda aparece com o próprio nome');
  ok(!JSON.stringify(base).includes('@'), 'e-mail continua fora do banco');
  await k.click('[data-a="sair"]'); await k.waitForSelector('.entrada');
  await k.click('[data-a="com-senha"]'); await quadro(k);
  await k.fill('#s-user', 'Rin Teste'); await k.fill('#s-senha', 'errada1'); await k.click('.senha button[type="submit"]');
  ok(await esperar(k, () => /errados/.test((document.querySelector('.aviso-erro') || {}).textContent || '')), 'senha errada avisa');
  await k.fill('#s-senha', 'segredo1'); await k.click('[data-a="senha-criar"]');
  ok(await esperar(k, () => /já existe/.test((document.querySelector('.aviso-erro') || {}).textContent || '')), 'criar de novo avisa que já existe');
  await k.fill('#s-senha', 'segredo1'); await k.click('.senha button[type="submit"]');
  ok(await k.waitForSelector('.inicio', { timeout: 4000 }).then(() => true, () => false), 'entra de novo com usuário e senha');

  // ---------- mestre escolhido no site (pra quem entra com usuário e senha) ----------
  const uidRin = 'p-rintestemarcosmiligithubio';
  ok(await k.evaluate((u) => firebase.firestore().doc('mestres/' + u).set({ nome: 'eu' }).then(() => false, () => true), uidRin), 'jogador não vira mestre sozinho');
  ok(await k.evaluate(() => firebase.firestore().collection('pessoas').get().then(() => false, () => true)), 'jogador não lê a lista de quem entrou');
  await m.goto(srv.url + '#/mesa'); await m.waitForSelector('.quem-m');
  ok(await esperar(m, () => /usuário e senha: rin\.teste/.test(document.querySelector('.quem-m').textContent)), 'mestre vê quem entrou com usuário e senha');
  ok(/você/.test(await m.textContent('.quem-m')) && !/@/.test(await m.textContent('.quem-m')), 'lista mostra "você" e nenhum e-mail');
  await m.click('[data-a="mestre-por"][data-v="' + uidRin + '"]'); await quadro(m);
  await m.click('.folha [data-a="mestre-por-ok"]');
  ok(await k.waitForSelector('.nav a[href="#/mesa"]', { timeout: 8000 }).then(() => true, () => false), 'conta com senha vira mestre e a tela dela recarrega sozinha');
  await k.goto(srv.url + '#/'); await k.waitForSelector('.inicio');
  ok(await esperar(k, () => Object.values(APP.estado.fichas).some((f) => f.dono === 'g-anatestecom')), 'mestre pelo site vê a ficha dos outros');
  await m.waitForSelector('[data-a="mestre-tirar"]');
  await m.click('[data-a="mestre-tirar"]');
  ok(await esperar(k, () => !document.querySelector('.nav a[href="#/mesa"]') && APP.gm === false).then(async (r) => r || await k.waitForFunction(() => APP.gm === false, null, { timeout: 8000 }).then(() => true, () => false)), 'tirar de mestre volta a ser jogador');

  // loja: o jogador compra com as regras de verdade (grava só a ficha dele e a rolagem), o aparelho do mestre baixa o estoque
  await m.evaluate((id) => { APP.mexer(id, { 'd.dinheiro': 20000 }); APP.enviar(id); return APP.banco.loja({ aberta: true, 'itens.faca.estoque': 3 }); }, idAna);
  await j.goto(srv.url + '#/loja'); await j.waitForSelector('.lj-l');
  ok(await esperar(j, () => !!document.querySelector('[data-key="itfaca"] [data-a="loja-comprar"]') && /20\.000¥/.test(document.querySelector('.lj-quem').textContent)), 'jogador vê a loja aberta com o dinheiro da ficha');
  await j.click('[data-key="itfaca"] [data-a="loja-comprar"]'); await quadro(j);
  await j.click('.folha [data-a="loja-ok"]'); await j.waitForTimeout(500);
  base = await db(j);
  const fAna = base['fichas/' + idAna].d;
  ok(fAna.dinheiro === 18500 && Object.values(fAna.equip || {}).some((e) => e.loja === 'faca'), 'compra tira o dinheiro e põe o item na Bolsa (Firestore)');
  ok(Object.keys(base).some((x) => x.startsWith('rolagens/') && base[x].acao === 'compra' && base[x].alvoId === 'faca'), 'compra vai pro histórico com as regras de hoje');
  ok(await esperar(m, () => { const l = JSON.parse(localStorage.getItem('fakefs') || '{}')['mesa/loja']; return l && l.itens.faca.estoque === 2 && Object.keys(l.contadas || {}).length === 1; }), 'aparelho do mestre baixa o estoque da compra do jogador');
  ok(await j.evaluate(() => firebase.firestore().doc('mesa/loja').set({ aberta: true, itens: { faca: { estoque: 99 } } }, { merge: true }).then(() => 'gravou', (e) => e.code)) === 'permission-denied', 'jogador não mexe na loja (só o mestre)');
  await m.reload(); await m.waitForSelector('.nav'); await m.waitForTimeout(800);
  ok((await db(m))['mesa/loja'].itens.faca.estoque === 2, 'mestre abrindo de novo não conta a mesma compra duas vezes');

  // console com as regras antigas: a rolagem vai sem os campos novos, o aviso sai uma vez e a Mesa mostra o cartão pra copiar as regras novas
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: srv.url.replace(/\/$/, '') });
  await m.evaluate(() => { localStorage.setItem('falso:velhas', '1'); localStorage.removeItem('cam:regrasAviso'); });
  await m.goto(srv.url + '#/mesa'); await m.waitForSelector('.mesa');
  await m.evaluate(() => { const id = Object.keys(APP.estado.fichas)[0]; APP.rolarTeste(id, 'Teste velho', 2, 0, { acao: 'teste', quieto: true }); });
  ok(await esperar(m, () => !!document.querySelector('.regras-c [data-a="regras-copiar"]:not([disabled])')), 'regras antigas no console: a Mesa mostra o cartão Regras do Firebase');
  base = await db(m);
  ok(Object.keys(base).some((x) => x.startsWith('rolagens/') && base[x].titulo === 'Teste velho' && !('acao' in base[x])), 'com as regras antigas a rolagem ainda vai pra mesa (só os campos básicos)');
  ok(await m.evaluate(() => { const r = APP.estado.rolagens.find((x) => x.titulo === 'Teste velho'); return !!r && r.acao === 'teste' && !/\u2063|\{/.test(r.texto); }), 'o que não cabe nas regras antigas vai escondido no texto e volta ao ler (sem aparecer)');
  // regras antigas: a jogadora soca o NPC e o PV dele cai e fica (antes a rolagem ia sem o dano e nada entrava)
  await j.evaluate(() => localStorage.setItem('falso:velhas', '1'));
  await m.evaluate((id) => { APP.mexer(id, { 'd.dano.pv': 0 }); APP.enviar(id); }, idNpc);
  await j.goto(srv.url + '#/f/' + idAna + '/combate'); await j.waitForSelector('.nav'); await j.waitForTimeout(600);
  const pvV0 = await m.evaluate((id) => APP.c(id).atual.pv, idNpc);
  await liberar();
  await j.evaluate((a) => { window.__r = Math.random; Math.random = () => 0.99; APP.atacar(a.ana, a.npc, { tipo: 'golpe', qual: 'punho' }); Math.random = window.__r; }, { ana: idAna, npc: idNpc });
  base = await db(j);
  const rVelho = Object.values(base).filter((r) => r && r.alvoId === undefined && /\u2063/.test(r.texto || '') && /"acao":"ataque"/.test(r.texto)).pop();
  ok(!!rVelho && Object.keys(rVelho).every((x) => ['uid', 'quem', 'ficha', 'titulo', 'texto', 'total', 'em', 'critico'].includes(x)) && rVelho.texto.length <= 300, 'regras antigas: o ataque da jogadora grava só os campos básicos, com o golpe no texto');
  const danoV = rVelho ? JSON.parse(rVelho.texto.split('\u2063')[1]).dano : 0;
  ok(danoV > 0 && await esperar(m, (a) => APP.c(a.id).atual.pv === a.pv, { id: idNpc, pv: pvV0 - danoV }), 'regras antigas: o aparelho do mestre tira o PV do NPC (' + danoV + ')');
  await m.waitForTimeout(1500);
  ok(await m.evaluate((a) => APP.c(a.id).atual.pv === a.pv, { id: idNpc, pv: pvV0 - danoV }) && (await db(m))['fichas/' + idNpc].d.dano.pv === danoV, 'e o PV não volta sozinho (fica gravado)');
  if (await m.$('.palco-c [data-a="nao-reagir"]')) { await m.click('.palco-c [data-a="nao-reagir"]'); await quadro(m); }
  if (await m.$('.palco-c')) { await m.click('.palco-c'); await m.waitForSelector('.palco-c', { state: 'detached' }).catch(() => { }); }
  // regras antigas e Vampirismo: a jogadora perde PV presa pelo NPC, o aparelho do mestre cura o NPC
  await m.evaluate((a) => { APP.mexer(a.npc, { 'd.dano.pv': 6 }); APP.mexer(a.ana, { 'd.dano.pv': 0, 'd.cond.imobilizado': true, 'd.condT.imobilizado': { t: 3, de: 'Bruto', por: 'Laço', dt: 12, fid: a.npc, vamp: 50 } }); APP.enviarTudo(); }, { npc: idNpc, ana: idAna });
  await esperar(j, (id) => !!(APP.ficha(id).d.condT || {}).imobilizado, idAna);
  await j.evaluate((id) => APP.status(id, 'pv', -4), idAna);
  ok(await esperar(m, (id) => APP.ficha(id).d.dano.pv === 4, idNpc) && await esperar(j, (id) => APP.c(id).atual.pv === APP.c(id).pv - 4, idAna), 'regras antigas: Vampirismo cura quem prendeu e o preso continua com o dano');
  await m.evaluate((a) => { APP.mexer(a.npc, { 'd.dano.pv': 0 }); APP.mexer(a.ana, { 'd.cond.imobilizado': null, 'd.condT': null, 'd.dano.pv': 0 }); APP.enviarTudo(); }, { npc: idNpc, ana: idAna });
  await j.evaluate(() => { localStorage.removeItem('falso:velhas'); APP.estado.folha = null; APP.estado.palco = null; APP.render(); });
  await m.fill('#rg-emails', MESTRE + ', outro@teste.com');
  await m.click('[data-a="regras-copiar"]');
  const copiado = await m.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  ok(copiado.includes("['" + MESTRE + "', 'outro@teste.com']") && !copiado.includes('email.do.mestre') && /rules_version/.test(copiado), 'Copiar regras põe os e-mails de mestre só no texto copiado');
  ok(!JSON.stringify(await db(m)).includes('outro@teste.com'), 'e-mail de mestre não vai pro banco');
  await m.evaluate(() => localStorage.removeItem('falso:velhas'));
  await m.reload(); await m.waitForSelector('.mesa');
  await m.evaluate(() => { const id = Object.keys(APP.estado.fichas)[0]; APP.rolarTeste(id, 'Teste novo', 2, 0, { acao: 'teste', quieto: true }); });
  ok(await esperar(m, () => !document.querySelector('.regras-c')), 'regras novas coladas: o cartão some sozinho');

  // sair
  await j.click('[data-a="sair"]');
  await j.waitForSelector('.entrada');
  ok(await j.isVisible('[data-a="entrar-google"]'), 'sair volta pra tela de entrada');

  const tecs = await k.evaluate(async () => {
    const base = { uid: APP.estado.user.uid, quem: 'x', ficha: '', titulo: 't', texto: 'y', total: 1, em: Date.now(), critico: false, acao: 'ataque', tec: true };
    const um = await firebase.firestore().collection('rolagens').add(base).then(() => 'gravou', (e) => e.code);
    const dois = await firebase.firestore().collection('rolagens').add(Object.assign({}, base, { tec: 'sim' })).then(() => 'gravou', (e) => e.code);
    return [um, dois];
  });
  ok(tecs[0] === 'gravou' && tecs[1] === 'permission-denied', 'rolagem marca se veio de técnica (só sim ou não)');
  ok(!erros.length, 'sem erro no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await br.close(); srv.fechar();
  console.log('\n' + certos + ' certos, ' + errados + ' errados');
  process.exit(errados ? 1 : 0);
})().catch((e) => { console.log('EXCEÇÃO', e); process.exit(2); });
