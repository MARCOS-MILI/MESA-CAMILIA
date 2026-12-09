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
  const logado = () => !!user && user.provider === 'google.com';
  const mestre = () => logado() && user.emailVerified && user.email === R.mestre;

  /* regras (iguais às do firestore.rules) */
  function podeLer(p, d) {
    const [c] = p.split('/');
    if (c === 'fichas') return mestre() || (logado() && !!d && (d.dono === user.uid || d.visivel === true));
    if (c === 'rolagens' || c === 'mesa') return logado();
    if (c === 'mestre') return mestre();
    return false;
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
      const ks = ['uid', 'quem', 'ficha', 'titulo', 'texto', 'total', 'em', 'critico'];
      return logado() && depois.uid === user.uid && Object.keys(depois).every((k) => ks.includes(k)) && typeof depois.texto === 'string' && depois.texto.length <= 300;
    }
    if (c === 'mesa' || c === 'mestre') return mestre();
    return false;
  }
  /* consulta: o Firestore recusa a consulta inteira se ela puder trazer algo proibido */
  function podeConsultar(col, filtros) {
    if (col === 'fichas') {
      if (mestre()) return true;
      return logado() && filtros.some((f) => (f[0] === 'dono' && f[2] === user.uid) || (f[0] === 'visivel' && f[2] === true));
    }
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

  function docSnap(p, d) { return { id: p.split('/').pop(), exists: d !== undefined, data: () => clone(d), ref: docRef(p) }; }
  function docRef(p) {
    return {
      id: p.split('/').pop(), path: p,
      async get() { const d = ler()[p]; if (!podeLer(p, d) && !(d === undefined && podeLer(p, {}))) throw erro('permission-denied'); return docSnap(p, d); },
      async set(data, opt) {
        const db = ler(), antes = db[p];
        let depois = opt && opt.merge && antes ? clone(antes) : {};
        if (opt && opt.merge) fundir(depois, data); else { if (temDel(data)) throw erro('invalid-argument'); depois = clone(data); }
        if (!podeEscrever(p, antes, depois)) throw erro('permission-denied');
        db[p] = depois; gravar(db);
      },
      async update(obj) {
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
      onSnapshot(next, err) {
        if (!podeConsultar(col, filtros)) { setTimeout(() => err && err(erro('permission-denied')), 5); return () => { }; }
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
      async add(data) { const r = docRef(c + '/auto' + Date.now().toString(36) + (seq++)); await r.set(data); return r; }
    }),
    batch() { const ops = []; return { delete: (r) => ops.push(r), commit: () => Promise.all(ops.map((r) => r.delete())) }; }
  };
  class Google { setCustomParameters() { } }
  const auth = {
    get currentUser() { return user; },
    onAuthStateChanged(cb) { ouvAuth.push(cb); setTimeout(() => cb(user), 5); },
    async signInWithPopup() {
      const g = window.__google; if (!g) throw erro('auth/popup-closed-by-user');
      const u = { uid: 'g-' + g.email.replace(/[^a-z]/g, ''), email: g.email, emailVerified: true, displayName: g.nome, provider: 'google.com', isAnonymous: false };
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
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 400, height: 820 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await ctx.route('**/firebase-config.js', (r) => r.fulfill({ body: 'window.CAM_FIREBASE = { apiKey: "teste", projectId: "teste" };', contentType: 'application/javascript' }));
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
  await m.click('.folha-x');

  // sair
  await j.click('[data-a="sair"]');
  await j.waitForSelector('.entrada');
  ok(await j.isVisible('[data-a="entrar-google"]'), 'sair volta pra tela de entrada');

  ok(!erros.length, 'sem erro no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await br.close(); srv.fechar();
  console.log('\n' + certos + ' certos, ' + errados + ' errados');
  process.exit(errados ? 1 : 0);
})().catch((e) => { console.log('EXCEÇÃO', e); process.exit(2); });
