// Prueba de la capa de la app en Chromium (sin teléfono). Uso: node pruebas/prueba-app.cjs (sirve www/ en :8790)
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const WWW = path.join(__dirname, '..', 'www');
const srv = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'application/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.svg') ? 'image/svg+xml' : 'text/html' }); r.end(d); }); }).listen(8790);
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 }); const p = await c.newPage();
  const errs = [], externos = [], posts = [];
  p.on('pageerror', e => errs.push(e.message));
  await c.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost:8790')) return r.continue();
    if (u.startsWith('https://ozygcsqqbuenkqvehrsg.supabase.co')) {
      const m = r.request().method();
      if (m === 'POST' && u.includes('/rest/v1/hallazgos')) { posts.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"h77"}' }); }
      if (m === 'POST' && u.includes('/rest/v1/votos')) { posts.push({ voto: true }); return r.fulfill({ status: 201, body: '' }); }
      if (u.includes('hallazgos_publicos') && u.includes('tianguis_id=eq.adip-1')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 'h1', tianguis_id: 'adip-1', titulo: 'Barbacoa Don Chuy', cat: 'Comida preparada', pago: ['Efectivo'], creado: '2026-11-01T10:00:00Z', alias: 'Jorge', votos: 3 }]) });
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' });
    }
    externos.push(u.split('?')[0]); return r.abort();
  });
  // Recorrido de bienvenida: sale la primera vez, se recorre y no vuelve a salir
  await p.goto('http://localhost:8790/'); await p.waitForTimeout(5500);
  const pasos = [];
  for (let i = 0; i < 12 && await p.$('#appTour'); i++) { pasos.push(await p.$eval('#appTour h2', e => e.textContent)); await p.click('#appTour button.sig'); await p.waitForTimeout(350); }
  console.log('recorrido:', pasos.length, 'pasos ·', pasos[0], '→', pasos[pasos.length - 1]);
  await p.screenshot({ path: path.join(__dirname, 'tras-tour.png') });
  await p.reload(); await p.waitForTimeout(4000);
  console.log('recorrido ya no vuelve a salir:', !(await p.$('#appTour')));
  console.log('mapa cargado sin CDN:', await p.evaluate(() => !!window.L && !!map), '| supabase:', await p.evaluate(() => cloud.on));
  await p.evaluate(() => { cloud.session = { user: { id: 'u1', email: 'a@b.c' }, access_token: 'x' }; cloud.perfil = { alias: 'Jorge' }; cloud.cache.clear(); });
  // 1. liga de widget
  await p.evaluate(() => HTTApp.manejarUrl('hoytocatianguis://tianguis/adip-1')); await p.waitForTimeout(1500);
  console.log('liga abre:', await p.evaluate(() => state.selected && state.selected.id));
  await p.evaluate(() => HTTApp.manejarUrl('https://hoytocatianguis.com/tianguis/alvaro-obregon/reacomodo-el-cuernito-lunes-adip-2/')); await p.waitForTimeout(1200);
  console.log('página estática abre:', await p.evaluate(() => state.selected && state.selected.id));
  await p.evaluate(() => HTTApp.manejarUrl('hoytocatianguis://tianguis/adip-1')); await p.waitForTimeout(1500);
  // 2. listas
  await p.evaluate(() => setSheet('full')); await p.waitForTimeout(400); await p.screenshot({ path: path.join(__dirname, 'ficha.png') }); await p.evaluate(() => setSheet('half'));
  console.log('botones de listas:', await p.$$eval('#sheetBody .app-listas button', bs => bs.map(x => x.textContent)));
  await p.$eval('[data-app-lista="cabecera"]', e => e.click()); await p.waitForTimeout(300);
  console.log('guardado para widgets:', await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('app:listas')); return l.tianguis['adip-1']; }));
  console.log('botón de puesto:', await p.$$eval('.app-puesto', bs => bs.map(x => x.textContent)));
  await p.$eval('.app-puesto', e => e.click()); await p.waitForTimeout(200);
  console.log('puesto guardado:', await p.evaluate(() => JSON.parse(localStorage.getItem('app:listas')).puestos));
  await p.click('#appBtnListas'); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(__dirname, 'listas.png') });
  console.log('Mis listas:', (await p.$eval('#appListas .caja', e => e.innerText)).replace(/\n+/g, ' | ').slice(0, 300));
  await p.click('[data-app-cerrar]');
  // 3. sin señal
  await c.setOffline(true); await p.evaluate(() => dispatchEvent(new Event('offline')));
  await p.evaluate(() => openModalHallazgo()); await p.waitForTimeout(400);
  await p.fill('#inputTitulo', 'Tlacoyos de doña Mari'); await p.selectOption('#inputCat', 'Comida preparada');
  await p.$eval('input[name=inputPago][value=Efectivo]', e => { e.checked = true; });
  await p.fill('#inputRefVis', 'Lona azul frente a la farmacia');
  await p.$eval('#btnPublicar', e => e.click()); await p.waitForTimeout(1200);
  const cola = await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('htt-app', 1); r.onsuccess = () => { const q = r.result.transaction('cola').objectStore('cola').getAll(); q.onsuccess = () => ok(q.result); }; }));
  console.log('en cola:', cola.map(x => x.row), '| posts antes:', posts.length, '| modal abierto:', await p.$eval('#modalHallazgo', e => e.dataset.open));
  console.log('aviso:', await p.evaluate(() => document.body.innerText.includes('Guardado en tu teléfono')));
  await c.setOffline(false); await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForTimeout(2000);
  const cola2 = await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('htt-app', 1); r.onsuccess = () => { const q = r.result.transaction('cola').objectStore('cola').getAll(); q.onsuccess = () => ok(q.result.length); }; }));
  console.log('al volver la señal → posts:', JSON.stringify(posts), '| quedan en cola:', cola2);
  console.log('externos bloqueados:', [...new Set(externos)].filter(u => !/fonts\.g/.test(u)));
  console.log('errores:', errs);
  
  await p.evaluate(() => HTTApp.manejarUrl('hoytocatianguis://buscar')); await p.waitForTimeout(500);
  console.log('liga buscar abre directorio:', await p.evaluate(() => document.getElementById('listDrawer').dataset.open));
  await p.fill('#searchInput', 'tepitto'); await p.waitForTimeout(300);
  console.log('busca con error de dedo:', await p.$eval('#dirSub', e => e.textContent));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.click('#appBtnListas'); await p.waitForTimeout(400); await p.click('[data-app-licencias]'); await p.waitForTimeout(300);
  console.log('licencias:', await p.$eval('#appListas h2', e => e.textContent), await p.$$eval('#appListas li', x => x.length));
  await p.screenshot({ path: path.join(__dirname, 'licencias.png') });
await b.close(); srv.close();
})();
