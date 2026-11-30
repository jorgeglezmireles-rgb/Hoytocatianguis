// Prueba con un Capacitor simulado (plugins falsos): voz, avisos de las 8:30, regreso del login, Preferences.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const WWW = path.join(__dirname, '..', 'www');
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(WWW, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'application/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.svg') ? 'image/svg+xml' : 'text/html' }); r.end(d); }); }).listen(8791);
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await c.addInitScript(() => {
    const L = {}; const on = (n, ev, fn) => { (L[n + ev] = L[n + ev] || []).push(fn); return Promise.resolve({ remove() {} }); };
    window.__emit = (n, ev, d) => (L[n + ev] || []).forEach(f => f(d));
    window.__log = []; const mem = {};
    const P = {
      Preferences: { get: async ({ key }) => ({ value: mem[key] ?? null }), set: async ({ key, value }) => { mem[key] = value; } },
      Network: { getStatus: async () => ({ connected: true }), addListener: (e, f) => on('Network', e, f) },
      Geolocation: { getCurrentPosition: async () => ({ coords: { latitude: 19.3766, longitude: -99.2219, accuracy: 10 } }) },
      App: { addListener: (e, f) => on('App', e, f), getLaunchUrl: async () => ({ url: 'hoytocatianguis://tianguis/adip-2' }) },
      Browser: { open: async o => __log.push(['browser', o.url]), close: async () => {} },
      SpeechRecognition: { available: async () => ({ available: true }), requestPermissions: async () => ({ speechRecognition: 'granted' }), addListener: (e, f) => on('Voz', e, f),
        start: async () => { setTimeout(() => __emit('Voz', 'partialResults', { matches: ['tlacoyos de haba buenísimos frente a la farmacia, solo efectivo'] }), 200); setTimeout(() => __emit('Voz', 'listeningState', { status: 'stopped' }), 500); }, stop: async () => {} },
      LocalNotifications: { requestPermissions: async () => ({ display: 'granted' }), cancel: async () => {}, schedule: async o => __log.push(['notis', o.notifications]), addListener: (e, f) => on('Notis', e, f) }
    };
    window.__mem = mem;
    window.Capacitor = { isNativePlatform: () => true, registerPlugin: n => P[n] };
  });
  await c.route('**/*', r => { const u = r.request().url();
    if (u.endsWith('/vendor/capacitor.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); // se usa el Capacitor simulado
    if (u.startsWith('http://localhost:8791')) return r.continue();
    if (u.startsWith('https://ozygcsqqbuenkqvehrsg.supabase.co')) {
      if (u.includes('/auth/v1/authorize')) return r.fulfill({ status: 200, body: '' });
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' });
    }
    return r.abort(); });
  await p.goto('http://localhost:8791/'); await p.waitForTimeout(4500);
  console.log('liga de arranque abre:', await p.evaluate(() => state.selected && state.selected.id));
  // login con Google: debe abrir el navegador del teléfono con redirectTo=hoytocatianguis://auth
  await p.evaluate(() => cloud.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href } })); await p.waitForTimeout(300);
  const br = await p.evaluate(() => __log.filter(x => x[0] === 'browser').map(x => x[1]));
  console.log('Google abre navegador con regreso a la app:', br.length === 1 && decodeURIComponent(br[0]).includes('redirect_to=hoytocatianguis://auth'));
  // de cabecera → aviso 8:30
  await p.evaluate(() => HTTApp.abrirTianguis('adip-1')); await p.waitForTimeout(1200);
  await p.$eval('[data-app-lista="cabecera"]', e => e.click()); await p.waitForTimeout(500);
  console.log('Preferences "listas":', await p.evaluate(() => Object.keys(JSON.parse(__mem.listas).tianguis)));
  console.log('avisos:', JSON.stringify(await p.evaluate(() => __log.filter(x => x[0] === 'notis').pop()[1])));
  // voz
  await p.evaluate(() => { cloud.session = { user: { id: 'u1' } }; cloud.perfil = { alias: 'J' }; openModalHallazgo(); }); await p.waitForTimeout(300);
  await p.$eval('#inputTitulo', e => { e.value = ''; }); await p.$eval('#inputTip', e => { e.value = ''; });
  await p.$eval('#appBtnVoz', e => e.click()); await p.waitForTimeout(900);
  console.log('voz →', await p.evaluate(() => ({ titulo: inputTitulo.value, cat: inputCat.value, ref: inputRefVis.value, tip: inputTip.value, efectivo: document.querySelector('input[value=Efectivo]').checked, nota: appVozTexto.textContent })));
  await p.screenshot({ path: path.join(__dirname, 'voz.png') });
  // tocar el aviso abre el tianguis
  await p.evaluate(() => { closeOverlay('modalHallazgo'); __emit('Notis', 'localNotificationActionPerformed', { notification: { extra: { url: 'hoytocatianguis://tianguis/adip-3' } } }); }); await p.waitForTimeout(1500);
  console.log('tocar aviso abre:', await p.evaluate(() => state.selected.id));
  console.log('errores:', errs);
  await b.close(); srv.close();
})();
