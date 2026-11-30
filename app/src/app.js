/* Hoy toca tianguis · capa de la app (Android + iPhone con Capacitor).
 *
 * Se carga DESPUÉS del index.html del sitio, sin modificarlo: reutiliza sus funciones globales
 * (selectRec, renderFicha, cloud, state, REC_BY_ID, toast, pinValue, subirFoto...).
 * Si el sitio cambia el nombre de alguna, esta capa deja de hacer esa parte y lo avisa en la consola.
 *
 * Qué agrega:
 *   1. Ligas y widgets que abren un tianguis: hoytocatianguis://tianguis/<id>, ...?t=<id>, páginas /tianguis/...
 *   2. Entrar con Google o con correo regresando a la app (hoytocatianguis://auth).
 *   3. Listas: De cabecera, Favoritos y Por explorar (tianguis) y Puestos guardados.
 *      Se guardan en el teléfono (Capacitor Preferences, clave "listas") para que los widgets las lean sin internet.
 *   4. Recomendaciones sin señal: se guardan en el teléfono con la ubicación del GPS y se suben solas al volver la señal.
 *   6. Dictar una recomendación con la voz (reconocimiento de voz del teléfono, sin servidores ni costo).
 *   7. Aviso a las 8:30 los días que se pone un tianguis "De cabecera".
 *   5. Páginas del sitio (Acerca de, términos, páginas de cada tianguis) se abren en hoytocatianguis.com.
 */
(function () {
  'use strict';
  const C = window.Capacitor;
  const NATIVO = !!(C && C.isNativePlatform && C.isNativePlatform());
  const plugin = n => (NATIVO && C.registerPlugin ? C.registerPlugin(n) : null);
  const Voz = plugin('SpeechRecognition'), Notis = plugin('LocalNotifications');
  const Prefs = plugin('Preferences'), Red = plugin('Network'), GPS = plugin('Geolocation'), App = plugin('App'), Browser = plugin('Browser');
  const Social = NATIVO && C.isPluginAvailable && C.isPluginAvailable('SocialLogin') ? plugin('SocialLogin') : null;
  const SITIO = 'https://hoytocatianguis.com';
  const ESQUEMA = 'hoytocatianguis';
  const AUTH_URL = ESQUEMA + '://auth';
  const ZONA = 'America/Mexico_City';
  const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

  const existe = n => { try { return typeof eval(n) !== 'undefined'; } catch (e) { return false; } }; // eslint-disable-line no-eval
  const g = n => { try { return eval(n); } catch (e) { return undefined; } }; // lee los const/let globales del sitio
  const aviso = msg => { const t = g('toast'); if (typeof t === 'function') t(msg); else console.log(msg); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function hasta(cond, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (cond()) return true; } catch (e) {} await espera(150); } return false; }
  const hoyIdx = () => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    .indexOf(new Intl.DateTimeFormat('en-US', { timeZone: ZONA, weekday: 'long' }).format(new Date()));

  /* ---------- Almacén del teléfono (Preferences en la app; localStorage en el navegador para pruebas) ---------- */
  const almacen = {
    async get(k) { if (Prefs) return (await Prefs.get({ key: k })).value; try { return localStorage.getItem('app:' + k); } catch (e) { return null; } },
    async set(k, v) { if (Prefs) return Prefs.set({ key: k, value: v }); try { localStorage.setItem('app:' + k, v); } catch (e) {} }
  };

  /* ---------- Estilos de lo que agrega la app ---------- */
  const css = document.createElement('style');
  css.textContent = `
    .app-listas{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 2px}
    .app-listas button{font:600 13px/1 'Plus Jakarta Sans',system-ui,sans-serif;padding:8px 10px;border-radius:999px;border:1.5px solid #2B211833;background:#FBF7F0;color:#2B2118}
    .app-listas button[aria-pressed="true"]{background:#2B2118;color:#FBF7F0;border-color:#2B2118}
    .app-puesto{font:600 12px/1 'Plus Jakarta Sans',system-ui,sans-serif;align-self:flex-start;padding:6px 9px;border-radius:999px;border:1.5px solid #2B211833;background:transparent;color:#2B2118}
    .app-puesto[aria-pressed="true"]{background:#C85A32;color:#fff;border-color:#C85A32}
    #appBtnListas{min-width:44px}
    #appListas{position:fixed;inset:0;z-index:4000;background:#2B211866;display:none;align-items:flex-end;justify-content:center}
    #appListas[data-open="true"]{display:flex}
    #appListas .caja{background:#FBF7F0;color:#2B2118;width:100%;max-width:560px;max-height:85vh;overflow:auto;border-radius:20px 20px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom))}
    #appListas h2{font:700 22px/1.2 Fraunces,Georgia,serif;margin:0 0 8px}
    #appListas h3{font:700 15px/1.2 'Plus Jakarta Sans',system-ui,sans-serif;margin:16px 0 6px}
    #appListas ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
    #appListas li button{width:100%;text-align:left;background:#F3ECE0;border:0;border-radius:12px;padding:10px 12px;color:#2B2118;font:500 14px/1.35 'Plus Jakarta Sans',system-ui,sans-serif}
    #appListas .vacio{color:#2B2118aa;font-size:14px;margin:0}
    #appListas .hoy{color:#3A6B4C;font-weight:700}
    #appBanner{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:4100;background:#2B2118;color:#FBF7F0;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;font:500 14px/1.35 'Plus Jakarta Sans',system-ui,sans-serif}
    #appBanner button{margin-left:auto;background:#D99B26;color:#2B2118;border:0;border-radius:999px;padding:8px 12px;font-weight:700}
  `;
  document.head.appendChild(css);

  /* ========== 5. Páginas del sitio y avisos por correo ========== */
  // El sitio vive dentro de la app en https://localhost (Android) o capacitor://localhost (iPhone).
  // Lo que apunta a una página propia del sitio se abre en hoytocatianguis.com.
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (typeof input === 'string' && input.startsWith('/') && !input.startsWith('//')) input = SITIO + input; // avisos de Netlify Forms
    return fetchOriginal(input, init);
  };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    const raw = a.getAttribute('href') || '';
    if (!raw || raw.startsWith('#') || raw === './' || /^(mailto|tel):/i.test(raw)) return;
    let u; try { u = new URL(raw, location.href); } catch (err) { return; }
    if (u.origin !== location.origin) return; // ligas externas (Google Maps, etc.): Capacitor las abre fuera de la app
    if (u.pathname === '/' || u.pathname === '/index.html') return;
    e.preventDefault();
    abrirFuera(SITIO + u.pathname + u.search + u.hash);
  }, true);
  function abrirFuera(url) { if (Browser) Browser.open({ url }); else window.open(url, '_blank', 'noopener'); }

  /* ========== 1. Abrir un tianguis desde una liga o un widget ========== */
  function idDesdeUrl(url) {
    let u; try { u = new URL(url); } catch (e) { return null; }
    if (u.protocol === ESQUEMA + ':') {
      const partes = (u.host + u.pathname).split('/').filter(Boolean); // hoytocatianguis://tianguis/adip-1
      if (partes[0] === 'tianguis' && partes[1]) return { id: decodeURIComponent(partes[1]) };
      if (['buscar', 'recomendar', 'ruleta', 'listas'].includes(partes[0])) return { accion: partes[0] };
    }
    const t = u.searchParams.get('t') || (u.hash.match(/t=([^&]+)/) || [])[1];
    if (t) return { id: decodeURIComponent(t) };
    const com = u.pathname.startsWith('/tianguis/comunidad') && u.searchParams.get('id');
    if (com) return { id: 'com-' + com };
    const m = u.pathname.match(/-((?:adip|coy|azc)-\d+)\/?$/);
    return m ? { id: m[1] } : null;
  }
  async function abrirTianguis(id) {
    // Los tianguis de la comunidad llegan de Supabase unos segundos después de abrir la app
    if (!await hasta(() => g('REC_BY_ID') && g('REC_BY_ID')[id] && g('map'), 20000)) { aviso('No encontré ese tianguis.'); return false; }
    cerrarListas();
    g('selectRec')(g('REC_BY_ID')[id], { fly: true });
    if (innerWidth < 1024 && typeof g('setSheet') === 'function') g('setSheet')('half');
    return true;
  }
  async function manejarUrl(url) {
    if (!url) return;
    if (url.startsWith(AUTH_URL)) return manejarAuth(url);
    const r = idDesdeUrl(url); if (!r) return;
    if (r.id) return abrirTianguis(r.id);
    await hasta(() => g('REC_BY_ID') && g('map'));
    if (r.accion === 'buscar') { const b = document.getElementById('btnBuscar') || document.getElementById('btnLista'); if (b) b.click(); }
    if (r.accion === 'recomendar') { const b = document.getElementById('btnRecomendar'); if (b) b.click(); }
    if (r.accion === 'listas') abrirListas();
    if (r.accion === 'ruleta') ruleta();
  }
  async function ruleta() {
    const recs = (g('RECS') || []).filter(r => r.mask & (1 << hoyIdx()) && !r.cerrado);
    if (!recs.length) return;
    let pool = recs, pos = null;
    try { pos = await posicion(6000); } catch (e) {}
    if (pos) { const cerca = recs.filter(r => distKm(pos, r.sede) <= 5); if (cerca.length) pool = cerca; }
    const r = pool[Math.floor(Math.random() * pool.length)];
    aviso(`🎲 Te tocó: ${r.nombre}`);
    abrirTianguis(r.id);
  }
  if (App) {
    App.addListener('appUrlOpen', ({ url }) => manejarUrl(url));
    App.getLaunchUrl().then(r => r && r.url && manejarUrl(r.url)).catch(() => {});
    App.addListener('appStateChange', ({ isActive }) => { if (isActive) subirCola(); });
    // Botón Atrás de Android: cierra la ventana de arriba; luego la ficha; si no hay nada abierto, manda la app al fondo
    App.addListener('backButton', () => {
      const tour = document.getElementById('appTour'); if (tour) { terminarTour(); return; }
      const abiertas = [...document.querySelectorAll('[data-open="true"][id]')];
      const arriba = abiertas.sort((x, y) => (+getComputedStyle(y).zIndex || 0) - (+getComputedStyle(x).zIndex || 0))[0];
      if (arriba) { if (arriba.id === 'appListas') arriba.dataset.open = 'false'; else { try { g('closeOverlay')(arriba.id); } catch (e) { arriba.dataset.open = 'false'; } } return; }
      const st = g('state');
      if (st && (st.selected || (innerWidth < 1024 && st.sheet && st.sheet !== 'min'))) { try { g('deselect')(); return; } catch (e) {} }
      if (App.minimizeApp) App.minimizeApp(); else if (App.exitApp) App.exitApp();
    });
  }
  window.HTTApp = { abrirTianguis, manejarUrl }; // para pruebas

  /* ========== 2. Entrar con Google o correo y regresar a la app ========== */
  (async () => {
    if (!NATIVO) return;
    if (!await hasta(() => g('cloud') && g('cloud').sb, 20000)) return;
    const auth = g('cloud').sb.auth;
    const oauth = auth.signInWithOAuth.bind(auth), otp = auth.signInWithOtp.bind(auth);
    auth.signInWithOAuth = async (args = {}) => {
      if (args.provider === 'google' && Social && C.getPlatform && C.getPlatform() === 'android') return googleNativo(auth);
      let r;
      try { r = await oauth({ ...args, options: { ...(args.options || {}), redirectTo: AUTH_URL, skipBrowserRedirect: true } }); }
      catch (e) { aviso('No se pudo abrir Google: ' + (e.message || e)); console.warn('[app] signInWithOAuth', e); return { data: null, error: e }; }
      if (r.error) { aviso('No se pudo abrir Google: ' + r.error.message); return r; }
      const url = r.data && r.data.url;
      if (!url) { aviso('No se pudo abrir Google (sin dirección).'); return r; }
      try { await Browser.open({ url }); }
      catch (e) {
        // Si la pestaña del navegador no abre, se manda a Chrome: Capacitor abre afuera las ligas de otros sitios
        console.warn('[app] Browser.open falló; se abre en el navegador', e);
        location.href = url;
      }
      return r;
    };
    auth.signInWithOtp = (args = {}) => otp({ ...args, options: { ...(args.options || {}), emailRedirectTo: AUTH_URL } });
  })();
  // Google con la cuenta del teléfono (Android): sin navegador, el sistema muestra "Elige una cuenta".
  // El nonce va cifrado a Google y en claro a Supabase, igual que en el sitio.
  const GOOGLE_WEB_ID = '976374131564-1buh35toicuo53ld5m5fhcblqjlncl5k.apps.googleusercontent.com';
  let socialListo = null;
  async function googleNativo(auth) {
    try {
      if (!socialListo) socialListo = Social.initialize({ google: { webClientId: GOOGLE_WEB_ID, mode: 'online' } }).catch(e => { socialListo = null; throw e; });
      await socialListo;
      const raw = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      const hashed = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      const res = await Social.login({ provider: 'google', options: { nonce: hashed } });
      const token = res && res.result && res.result.idToken;
      if (!token) throw new Error('Google no regresó la credencial');
      const { data, error } = await auth.signInWithIdToken({ provider: 'google', token, nonce: raw });
      if (error) throw error;
      const cloud = g('cloud'); cloud.session = data.session;
      try { if (typeof g('loadPerfil') === 'function') await g('loadPerfil')(); } catch (e) {}
      try { cloud.cache.clear(); g('renderCuenta')(); const st = g('state'); if (st.selected) g('renderHallazgos')(st.selected); } catch (e) {}
      try { g('closeOverlay')('modalCuenta'); } catch (e) {}
      if (!cloud.perfil && typeof g('openCuenta') === 'function') g('openCuenta')('alias'); else aviso(`Entraste como ${cloud.perfil.alias}.`);
      return { data: { provider: 'google', url: null }, error: null };
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (/cancel/i.test(msg)) return { data: null, error: null }; // la persona cerró la ventana
      aviso('No se pudo entrar con Google: ' + msg.slice(0, 140));
      console.warn('[app] Google nativo', e);
      return { data: null, error: null };
    }
  }

  async function manejarAuth(url) {
    try { if (Browser) await Browser.close(); } catch (e) {}
    if (!await hasta(() => g('cloud') && g('cloud').sb, 20000)) return;
    const sb = g('cloud').sb;
    const u = new URL(url.replace(AUTH_URL, 'https://x/auth'));
    const p = new URLSearchParams(u.hash.slice(1)); u.searchParams.forEach((v, k) => p.set(k, v));
    let error = null;
    if (p.get('error_description')) error = { message: p.get('error_description') };
    else if (p.get('access_token')) ({ error } = await sb.auth.setSession({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token') }));
    else if (p.get('code')) ({ error } = await sb.auth.exchangeCodeForSession(p.get('code')));
    if (error) { aviso('No se pudo entrar. Intenta de nuevo.'); console.warn(error); return; }
    // El sitio escucha onAuthStateChange y carga el perfil; espera a que termine
    await hasta(() => g('cloud').session && g('cloud').perfil !== undefined, 8000); await espera(600);
    try { g('closeOverlay')('modalCuenta'); } catch (e) {}
    if (!g('cloud').perfil && typeof g('openCuenta') === 'function') g('openCuenta')('alias');
    else aviso(`Entraste como ${g('cloud').perfil.alias}.`);
  }

  /* ========== 3. Listas ========== */
  // Formato (lo leen los widgets): { v:1, actualizado, tianguis:{ id:{ cabecera, favorito, explorar, nombre, colonia,
  //   alcaldia, dias (bits: lunes=1 … domingo=64), horario, lat, lng } }, puestos:{ id:{ titulo, tianguis_id, tianguis } } }
  const TIPOS = [['cabecera', '📌 De cabecera'], ['favorito', '❤️ Favorito'], ['explorar', '🧭 Por explorar']];
  let listas = { v: 1, tianguis: {}, puestos: {} };
  const listo = almacen.get('listas').then(v => { if (v) try { listas = { ...listas, ...JSON.parse(v) }; } catch (e) {} });
  async function guardarListas() {
    listas.actualizado = new Date().toISOString();
    await almacen.set('listas', JSON.stringify(listas));
    window.dispatchEvent(new CustomEvent('htt:listas', { detail: listas })); // aquí se avisará a los widgets (Paso 3)
  }
  function fichaDe(rec) {
    const tc = typeof g('titleCase') === 'function' ? g('titleCase') : x => x;
    return { nombre: rec.nombre, colonia: tc(rec.colonia), alcaldia: tc(rec.alcaldia), dias: rec.mask, horario: rec.horario,
      lat: +(+rec.sede.lat).toFixed(6), lng: +(+rec.sede.lng).toFixed(6) };
  }
  async function alternar(tipo, rec) {
    await listo;
    const t = listas.tianguis[rec.id] || {};
    t[tipo] = !t[tipo];
    Object.assign(t, fichaDe(rec));
    if (TIPOS.some(([k]) => t[k])) listas.tianguis[rec.id] = t; else delete listas.tianguis[rec.id];
    await guardarListas();
    aviso(t[tipo] ? `Agregado a ${TIPOS.find(x => x[0] === tipo)[1].slice(3)}.` : 'Quitado de la lista.');
    pintarBotonesFicha(rec);
  }
  function pintarBotonesFicha(rec) {
    const box = document.querySelector('#sheetBody .app-listas'); if (!box) return;
    const t = listas.tianguis[rec.id] || {};
    box.innerHTML = TIPOS.map(([k, l]) => `<button type="button" data-app-lista="${k}" aria-pressed="${!!t[k]}">${l}</button>`).join('');
  }
  if (existe('renderFicha')) {
    const original = window.renderFicha;
    window.renderFicha = function (rec) {
      const r = original.apply(this, arguments);
      try {
        const card = document.querySelector('#sheetBody .card');
        if (card && !card.querySelector('.app-listas')) {
          const box = document.createElement('div'); box.className = 'app-listas';
          const ancla = card.querySelector('.ficha-links') || card.querySelector('.facts');
          if (ancla) ancla.after(box); else card.prepend(box);
          listo.then(() => pintarBotonesFicha(rec));
        }
      } catch (e) { console.warn('[app] No se pudieron poner los botones de listas', e); }
      return r;
    };
  } else console.warn('[app] El sitio ya no tiene renderFicha: las listas no aparecen en la ficha.');

  // Puestos guardados: un botón en cada recomendación
  function hzActual(id) { try { return g('hallazgoActual')(id); } catch (e) { return null; } }
  function marcarPuestos() {
    document.querySelectorAll('#hallazgos article.hallazgo').forEach(art => {
      if (art.querySelector('.app-puesto')) return;
      const v = art.querySelector('[data-vote]'); if (!v) return;
      const id = v.dataset.vote;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'app-puesto'; b.dataset.appPuesto = id;
      b.setAttribute('aria-pressed', String(!!listas.puestos[id])); b.textContent = listas.puestos[id] ? '❤️ Puesto guardado' : '🤍 Guardar puesto';
      art.appendChild(b);
    });
  }
  new MutationObserver(() => { if (document.querySelector('#hallazgos article.hallazgo')) listo.then(marcarPuestos); })
    .observe(document.body, { childList: true, subtree: true });

  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-app-lista],[data-app-puesto],[data-app-abrir]'); if (!b) return;
    const rec = g('state') && g('state').selected;
    if (b.dataset.appLista && rec) return alternar(b.dataset.appLista, rec);
    if (b.dataset.appAbrir) return abrirTianguis(b.dataset.appAbrir);
    const id = b.dataset.appPuesto; await listo;
    if (listas.puestos[id]) delete listas.puestos[id];
    else { const h = hzActual(id) || {}; listas.puestos[id] = { titulo: h.titulo || 'Puesto', tianguis_id: rec ? rec.id : h.tianguis_id, tianguis: rec ? rec.nombre : '' }; }
    await guardarListas();
    b.setAttribute('aria-pressed', String(!!listas.puestos[id])); b.textContent = listas.puestos[id] ? '❤️ Puesto guardado' : '🤍 Guardar puesto';
  });

  // "Mis listas": botón en la cabecera y una hoja con las listas
  const panel = document.createElement('div'); panel.id = 'appListas'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Mis listas');
  document.body.appendChild(panel);
  panel.addEventListener('click', e => { if (e.target.closest('[data-app-tour]')) { cerrarListas(); iniciarTour(); return; }
    if (e.target.closest('[data-app-licencias]')) { verLicencias(); return; }
    if (e.target.closest('[data-app-volver]')) { abrirListas(); return; }
    const fuera = e.target.closest('[data-app-fuera]'); if (fuera) { abrirFuera(fuera.dataset.appFuera); return; } if (e.target === panel || e.target.closest('[data-app-cerrar]')) cerrarListas(); });
  function cerrarListas() { panel.dataset.open = 'false'; }
  async function abrirListas() {
    await listo;
    const hoy = hoyIdx(), dt = Object.entries(listas.tianguis);
    const dias = m => DIAS.filter((d, i) => m & (1 << i)).join(', ');
    const falta = m => { for (let k = 1; k <= 7; k++) if (m & (1 << ((hoy + k) % 7))) return k; return null; };
    const item = ([id, t]) => {
      const hoySi = t.dias & (1 << hoy), f = falta(t.dias);
      return `<li><button type="button" data-app-abrir="${esc(id)}"><strong>${esc(t.nombre)}</strong><br>
        <span class="${hoySi ? 'hoy' : ''}">${hoySi ? `🟢 Hoy se pone, ${esc(t.horario)}` : f ? `⏳ Faltan ${f} día${f > 1 ? 's' : ''} (${esc(dias(t.dias))})` : esc(dias(t.dias))}</span> · ${esc(t.colonia || '')}</button></li>`;
    };
    const seccion = (k, titulo) => { const xs = dt.filter(([, t]) => t[k]); return `<h3>${titulo}</h3>${xs.length ? `<ul>${xs.map(item).join('')}</ul>` : '<p class="vacio">Todavía no hay ninguno. Ábrelo en el mapa y toca el botón.</p>'}`; };
    const ps = Object.entries(listas.puestos);
    const cola = await leerCola();
    panel.innerHTML = `<div class="caja">
      <div style="display:flex;justify-content:space-between;align-items:center"><h2>Mis listas</h2><button type="button" class="btn btn-suave" data-app-cerrar>Cerrar</button></div>
      ${cola.length ? `<p class="vacio">📤 ${cola.length} recomendación${cola.length > 1 ? 'es' : ''} guardada${cola.length > 1 ? 's' : ''} en tu teléfono, por subir.</p>` : ''}
      ${seccion('cabecera', '📌 De cabecera')}${seccion('favorito', '❤️ Favoritos')}${seccion('explorar', '🧭 Por explorar')}
      <h3>🛍️ Puestos guardados</h3>${ps.length ? `<ul>${ps.map(([, p]) => `<li><button type="button" data-app-abrir="${esc(p.tianguis_id)}"><strong>${esc(p.titulo)}</strong><br>${esc(p.tianguis)}</button></li>`).join('')}</ul>` : '<p class="vacio">Toca “Guardar puesto” en una recomendación.</p>'}
      <p style="margin:18px 0 0;text-align:center"><button type="button" class="btn btn-suave" data-app-tour>❓ Cómo usar la app</button></p>
      <p style="margin:10px 0 0;text-align:center"><button type="button" class="link-btn" data-app-licencias>Licencias y código fuente</button></p>
    </div>`;
    panel.dataset.open = 'true';
  }
  // Licencias: lo exige la AGPL-3.0 del código y las licencias de las piezas de terceros
  const REPO = 'https://github.com/jorgeglezmireles-rgb/Hoytocatianguis';
  const TERCEROS = [
    ['Capacitor y sus complementos oficiales', 'MIT', 'https://github.com/ionic-team/capacitor'],
    ['@capgo/capacitor-social-login', 'MPL-2.0', 'https://github.com/Cap-go/capacitor-social-login'],
    ['@capacitor-community/speech-recognition', 'MIT', 'https://github.com/capacitor-community/speech-recognition'],
    ['Leaflet', 'BSD-2-Clause', 'https://github.com/Leaflet/Leaflet'],
    ['supabase-js', 'MIT', 'https://github.com/supabase/supabase-js'],
    ['pako', 'MIT y Zlib', 'https://github.com/nodeca/pako'],
    ['Tipografías Lilita One y Plus Jakarta Sans', 'SIL Open Font License 1.1', 'https://openfontlicense.org'],
  ];
  function verLicencias() {
    const li = ([n, l, u]) => `<li><button type="button" data-app-fuera="${esc(u)}"><strong>${esc(n)}</strong><br>${esc(l)}</button></li>`;
    panel.innerHTML = `<div class="caja">
      <div style="display:flex;justify-content:space-between;align-items:center"><h2>Licencias</h2><button type="button" class="btn btn-suave" data-app-volver>← Volver</button></div>
      <h3>Código de Hoy toca tianguis</h3>
      <p class="vacio">Software libre bajo la licencia GNU AGPL-3.0. Puedes ver, copiar y modificar el código fuente de la app y del sitio.</p>
      <ul><li><button type="button" data-app-fuera="${REPO}"><strong>Código fuente en GitHub</strong><br>${esc(REPO.replace('https://', ''))}</button></li></ul>
      <h3>Datos</h3>
      <p class="vacio">Catálogo de tianguis: Agencia Digital de Innovación Pública (ADIP), Portal de Datos Abiertos de la CDMX. Calles y mapa base: © colaboradores de OpenStreetMap, licencia ODbL. Lo que aporta la comunidad (recomendaciones, fotos, correcciones): CC BY-SA 4.0.</p>
      <h3>Piezas de terceros</h3>
      <ul>${TERCEROS.map(li).join('')}</ul>
      <p class="vacio" style="margin-top:12px">El texto completo de cada licencia está en el código fuente, en el archivo AVISOS-DE-TERCEROS.md.</p>
    </div>`;
    panel.scrollTop = 0; const c = panel.querySelector('.caja'); if (c) c.scrollTop = 0;
  }
  (function botonListas() {
    const cuenta = document.getElementById('btnCuenta'); if (!cuenta) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'appBtnListas'; b.className = 'btn btn-suave btn-top';
    b.title = 'Mis listas'; b.setAttribute('aria-label', 'Mis listas'); b.textContent = '📋';
    b.addEventListener('click', abrirListas);
    cuenta.before(b);
  })();

  /* ========== 4. Recomendaciones sin señal ========== */
  let enLinea = navigator.onLine;
  if (Red) {
    Red.getStatus().then(s => { enLinea = s.connected; }).catch(() => {});
    Red.addListener('networkStatusChange', s => { const antes = enLinea; enLinea = s.connected; if (s.connected && !antes) alVolverSenal(); });
  } else {
    addEventListener('online', () => { enLinea = true; alVolverSenal(); });
    addEventListener('offline', () => { enLinea = false; });
  }

  // La cola vive en IndexedDB del teléfono (acepta fotos sin convertirlas a texto)
  const db = new Promise((ok, no) => {
    const r = indexedDB.open('htt-app', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('cola', { keyPath: 'uid' });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const tx = async (modo, fn) => { const d = await db; return new Promise((ok, no) => { const t = d.transaction('cola', modo); const s = t.objectStore('cola'); const r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
  const leerCola = () => tx('readonly', s => s.getAll()).then(x => (x || []).sort((a, b) => a.creado.localeCompare(b.creado))).catch(() => []);
  const ponerEnCola = item => tx('readwrite', s => s.put(item));
  const quitarDeCola = uid => tx('readwrite', s => s.delete(uid));

  function posicion(timeout = 10000) {
    if (GPS) return GPS.getCurrentPosition({ enableHighAccuracy: true, timeout, maximumAge: 0 }).then(p => ({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }));
    return new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }), no, { enableHighAccuracy: true, timeout, maximumAge: 0 }) : no(new Error('sin GPS')));
  }
  const distKm = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng);
    return 2 * R * Math.asin(Math.sqrt(Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2)); };

  // Antes que el formulario del sitio: si no hay señal, guarda en el teléfono
  document.addEventListener('submit', async e => {
    if (!e.target || e.target.id !== 'formHallazgo' || enLinea) return;
    const $ = id => document.getElementById(id);
    const titulo = $('inputTitulo').value.trim(), cat = $('inputCat').value;
    const pago = [...document.querySelectorAll('input[name="inputPago"]:checked')].map(el => el.value);
    const CATS = g('CATEGORIAS') || {};
    if (!titulo || !CATS[cat] || !pago.length) return; // el sitio muestra el error que toque
    e.preventDefault(); e.stopImmediatePropagation();
    if (g('editando')) { $('formError').textContent = 'Para editar una recomendación necesitas señal. Inténtalo al rato.'; return; }
    const foto = g('fotoNueva') && g('fotoNueva').foto;
    if (foto && $('fotoPermiso') && !$('fotoPermiso').checked) { $('formError').textContent = 'Confirma que la foto cumple con las reglas, o quítala.'; return; }
    const rec = g('state').selected;
    const row = { tianguis_id: rec.id, titulo, cat, esquina: $('inputEsquina').value.trim() || null, tip: $('inputTip').value.trim() || null, pago };
    const rv = $('inputRefVis') ? $('inputRefVis').value.trim().slice(0, 80) : ''; if (rv) row.referencia_visual = rv;
    const btn = e.submitter; if (btn) btn.disabled = true;
    let pin = null; try { pin = g('pinValue')(); } catch (err) {}
    if (pin) Object.assign(row, pin);
    else {
      // GPS del teléfono en este instante (funciona sin señal celular). Solo si estás cerca del tianguis.
      try { const p = await posicion(8000); if (p.acc <= 60 && distKm(p, rec.sede) <= 1.5) { row.lat = +p.lat.toFixed(6); row.lng = +p.lng.toFixed(6); } } catch (err) {}
    }
    const item = { uid: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), creado: new Date().toISOString(), row, tianguis: rec.nombre,
      foto: foto ? { blob: foto.blob, ext: foto.ext, ancho: foto.ancho, alto: foto.alto } : null };
    try { await ponerEnCola(item); }
    catch (err) { if (btn) btn.disabled = false; $('formError').textContent = 'No se pudo guardar en el teléfono.'; return; }
    if (btn) btn.disabled = false;
    $('formHallazgo').reset(); try { g('limpiarFoto')('foto'); } catch (err) {}
    try { g('closeOverlay')('modalHallazgo'); } catch (err) {}
    aviso('Guardado en tu teléfono. Se subirá a Hoy toca tianguis en cuanto recuperes señal.');
  }, true);

  let subiendo = false;
  async function subirCola() {
    if (subiendo || !enLinea) return;
    const cola = await leerCola(); if (!cola.length) return;
    const cloud = g('cloud');
    if (!cloud || !cloud.on || !cloud.sb) { pedirActualizar(); return; }
    if (!cloud.session) { aviso(`Entra a tu cuenta para subir ${cola.length} recomendación${cola.length > 1 ? 'es' : ''} que guardaste sin señal.`); return; }
    subiendo = true; let ok = 0;
    try {
      for (const it of cola) {
        const row = { ...it.row };
        let { data, error } = await cloud.sb.from('hallazgos').insert(row).select('id').single();
        for (const col of ['referencia_visual', 'lat']) { // columnas que quizá aún no existen en Supabase
          if (error && row[col] !== undefined && new RegExp(col, 'i').test(error.message || '')) {
            delete row[col]; if (col === 'lat') delete row.lng;
            ({ data, error } = await cloud.sb.from('hallazgos').insert(row).select('id').single());
          }
        }
        if (error) {
          if (/fetch|network|failed/i.test(error.message || '')) break; // se fue la señal otra vez
          console.warn('[app] No se pudo subir una recomendación guardada', error);
          it.errores = (it.errores || 0) + 1;
          if (it.errores >= 5) { await quitarDeCola(it.uid); aviso(`No se pudo subir “${it.row.titulo}”. Se descartó.`); } else await ponerEnCola(it);
          continue;
        }
        await cloud.sb.from('votos').insert({ hallazgo_id: data.id });
        if (it.foto && typeof g('subirFoto') === 'function') {
          const fn = g('fotoNueva'), antes = fn.foto; fn.foto = it.foto;
          const rec = (g('REC_BY_ID') || {})[it.row.tianguis_id] || { id: it.row.tianguis_id, nombre: it.tianguis };
          try { await g('subirFoto')('foto', rec, data.id, it.row.titulo); } catch (err) { console.warn(err); }
          fn.foto = antes;
        }
        await quitarDeCola(it.uid); ok++;
        cloud.cache.delete(it.row.tianguis_id);
      }
    } finally { subiendo = false; }
    if (ok) {
      aviso(`📤 Se subieron ${ok} recomendación${ok > 1 ? 'es' : ''} que guardaste sin señal.`);
      const st = g('state'); if (st && st.selected && typeof g('renderHallazgos') === 'function') g('renderHallazgos')(st.selected);
    }
  }
  function alVolverSenal() {
    const cloud = g('cloud');
    if (cloud && !cloud.on) pedirActualizar(); else subirCola();
  }
  // Si la app abrió sin señal, el sitio quedó en modo sin conexión: hay que recargarlo para usar Supabase
  function pedirActualizar() {
    if (document.getElementById('appBanner')) return;
    const b = document.createElement('div'); b.id = 'appBanner'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>Recuperaste señal.</span><button type="button">Actualizar</button>';
    b.querySelector('button').onclick = () => location.reload();
    document.body.appendChild(b);
  }

  /* ========== 6. Dictar con la voz ========== */
  // Usa el reconocimiento de voz del propio teléfono (Google en Android, Apple en iPhone). No se graba ni se sube audio.
  // Sin señal funciona en iPhone y en Android si el teléfono tiene descargado el español sin conexión.
  const CAT_PALABRAS = [
    ['Comida preparada', /taco|barbacoa|quesadilla|garnacha|tlacoyo|gordita|pozole|consom|tamal|torta|elote|esquite|caldo|mole|carnitas|pambazo|huarache|sope|birria|antojito|comida/],
    ['Frutas y verduras', /fruta|verdura|jitomate|aguacate|mango|papaya|naranja|chile|limón|limon|nopal/],
    ['Para preparar', /carne|pollo|pescado|mariscos|queso|crema|semilla|chile seco|especia|abarrote/],
    ['Paca', /paca|ropa usada|segunda mano/],
    ['Ropa y calzado nuevo', /ropa|zapato|tenis|calzado|playera|pantal/],
    ['Plantas y flores', /planta|flor|maceta/],
    ['Chácharas', /chachar|disco|antig|juguete viejo|coleccion/],
    ['Herramientas y refacciones', /herramienta|refacci|tornill/],
    ['Electrónica y celulares', /celular|cargador|electr|audífono|audifono|funda/],
    ['Mascotas', /perro|gato|mascota|croqueta/]
  ];
  function rellenarConVoz(texto) {
    const $ = id => document.getElementById(id); const t = texto.trim(); if (!t) return;
    const bajo = t.toLowerCase();
    if (!$('inputTitulo').value.trim()) {
      const corto = t.split(/[.,;]| porque | que | donde /i)[0].replace(/\s+(frente a|junto a|al lado de|enfrente de|en la esquina de|a un lado de)\b.*$/i, '').trim();
      $('inputTitulo').value = (corto.length > 70 ? corto.slice(0, 70).replace(/\s+\S*$/, '') : corto).replace(/^./, c => c.toUpperCase());
    }
    $('inputTip').value = ($('inputTip').value.trim() ? $('inputTip').value.trim() + ' ' : '') + t.replace(/^./, c => c.toUpperCase());
    const cat = $('inputCat');
    if (cat && !(g('CATEGORIAS') || {})[cat.value]) { const m = CAT_PALABRAS.find(([, re]) => re.test(bajo)); if (m && (g('CATEGORIAS') || {})[m[0]]) cat.value = m[0]; }
    document.querySelectorAll('input[name="inputPago"]').forEach(el => {
      if (el.value === 'Efectivo' && /efectivo|cash/.test(bajo)) el.checked = true;
      if (el.value === 'Transferencia' && /transferencia|transfer|tarjeta|qr|mercado pago/.test(bajo)) el.checked = true;
    });
    const esq = bajo.match(/(?:frente a|junto a|al lado de|enfrente de|en la esquina de|a un lado de)[^.,;]{3,60}/);
    if (esq && $('inputRefVis') && !$('inputRefVis').value.trim()) $('inputRefVis').value = esq[0].replace(/^./, c => c.toUpperCase()).slice(0, 80);
  }
  (function botonVoz() {
    const form = document.getElementById('formHallazgo'); if (!form || !Voz) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-suave'; b.id = 'appBtnVoz';
    b.style.cssText = 'width:100%;min-height:46px;justify-content:center;margin:4px 0 6px;font-size:15px';
    b.textContent = '🎙️ Dictar con tu voz';
    const nota = document.createElement('p'); nota.className = 'small muted'; nota.id = 'appVozTexto'; nota.style.margin = '0 0 8px';
    nota.textContent = 'Di qué vale la pena, dónde está y cómo se paga. Ej.: “Tlacoyos de haba buenísimos, frente a la farmacia, solo efectivo”.';
    const primero = form.querySelector('.field'); (primero || form.firstChild).before(b, nota);
    let oyendo = false, ultimo = '';
    const terminar = async () => {
      if (!oyendo) return; oyendo = false;
      try { await Voz.stop(); } catch (e) {}
      b.textContent = '🎙️ Dictar con tu voz';
      if (ultimo) { rellenarConVoz(ultimo); nota.textContent = '✅ Listo. Revisa lo que entendí y corrige lo que haga falta.'; ultimo = ''; }
    };
    Voz.addListener('partialResults', d => { if (d && d.matches && d.matches[0]) { ultimo = d.matches[0]; nota.textContent = '“' + ultimo + '”'; } });
    Voz.addListener('listeningState', d => { if (d && d.status === 'stopped') terminar(); });
    b.addEventListener('click', async () => {
      if (oyendo) return terminar();
      try {
        const disp = await Voz.available();
        if (!disp || !disp.available) { nota.textContent = 'Tu teléfono no tiene reconocimiento de voz disponible.'; return; }
        const perm = await Voz.requestPermissions();
        if (perm && perm.speechRecognition && perm.speechRecognition !== 'granted') { nota.textContent = 'Necesito permiso del micrófono para dictar.'; return; }
        oyendo = true; ultimo = ''; b.textContent = '⏹️ Listo, terminé'; nota.textContent = 'Te escucho…';
        await Voz.start({ language: 'es-MX', partialResults: true, popup: false, maxResults: 1 });
      } catch (e) {
        oyendo = false; b.textContent = '🎙️ Dictar con tu voz';
        nota.textContent = enLinea ? 'No se pudo usar el micrófono. Intenta otra vez.' : 'Sin señal tu teléfono no pudo pasar la voz a texto. Escríbelo, o descarga el español sin conexión en los ajustes de voz de tu teléfono.';
        console.warn('[app] voz', e);
      }
    });
  })();

  /* ========== 7. Aviso a las 8:30 ========== */
  // Un aviso semanal por cada día que se pone algún tianguis "De cabecera". Ids 830..836 (lunes..domingo).
  async function programarAvisos() {
    if (!Notis) return;
    await listo;
    const porDia = [[], [], [], [], [], [], []];
    for (const [id, t] of Object.entries(listas.tianguis)) if (t.cabecera) for (let d = 0; d < 7; d++) if (t.dias & (1 << d)) porDia[d].push({ id, ...t });
    try {
      await Notis.cancel({ notifications: [0, 1, 2, 3, 4, 5, 6].map(d => ({ id: 830 + d })) });
      if (!porDia.some(x => x.length)) return;
      const p = await Notis.requestPermissions(); if (p.display !== 'granted') return;
      const notifications = porDia.map((xs, d) => xs.length ? {
        id: 830 + d,
        title: xs.length === 1 ? `Hoy toca ${xs[0].nombre}` : `Hoy tocan ${xs.length} de tus tianguis`,
        body: xs.length === 1 ? `Se pone de ${xs[0].horario}. ${xs[0].colonia || ''}`.trim() : xs.map(x => x.nombre).join(', '),
        schedule: { on: { weekday: ((d + 1) % 7) + 1, hour: 8, minute: 30 }, allowWhileIdle: true }, // weekday: domingo=1 … sábado=7
        extra: { url: xs.length === 1 ? `${ESQUEMA}://tianguis/${xs[0].id}` : `${ESQUEMA}://listas` }
      } : null).filter(Boolean);
      await Notis.schedule({ notifications });
    } catch (e) { console.warn('[app] avisos', e); }
  }
  if (Notis) {
    Notis.addListener('localNotificationActionPerformed', a => { const u = a && a.notification && a.notification.extra && a.notification.extra.url; if (u) manejarUrl(u); });
    addEventListener('htt:listas', programarAvisos);
    listo.then(programarAvisos);
  }

  /* ========== 8. Recorrido de bienvenida ========== */
  // La primera vez que se abre la app: pasos que iluminan cada botón. Se puede saltar y volver a ver desde 📋 Mis listas.
  const PASOS = [
    { t: '¡Bienvenido a Hoy toca tianguis!', d: 'El mapa de los más de 1,300 tianguis de la CDMX, ahora en tu teléfono. Te enseño lo básico en medio minuto.' },
    { sel: '.days', t: '¿Qué día vas?', d: 'Elige el día y el mapa muestra solo los tianguis que se ponen ese día. Hoy ya viene marcado.' },
    { sel: '#btnCerca', t: 'Cerca de ti', d: 'Toca aquí para ver los tianguis de hoy a menos de 5 km de donde estás.' },
    { sel: '#btnBuscar', t: 'Busca tu tianguis', d: 'Escribe el nombre, la colonia, una calle o el día. Busca en toda la ciudad aunque tengas filtros puestos.' },
    { sel: '#map', t: 'Toca un punto del mapa', d: 'Se abre la ficha del tianguis: horario, calles, cómo llegar y lo que recomienda la comunidad. Ahí lo puedes marcar como 📌 De cabecera, ❤️ Favorito o 🧭 Por explorar.', centro: true },
    { sel: '#appBtnListas', t: 'Mis listas', d: 'Aquí quedan tus tianguis y puestos guardados, aunque no tengas señal. Los días que se pone un tianguis “De cabecera”, te aviso a las 8:30.' },
    { sel: '#btnRecomendar', t: 'Recomienda un puesto', d: '¿Probaste unos tlacoyos buenísimos? Recomiéndalos. Puedes dictar con tu voz 🎙️, y si en el tianguis no hay señal, se guarda y se sube solo después.' },
    { sel: '#btnCuenta', t: 'Tu cuenta', d: 'Entra con Google o con tu correo para recomendar, votar y subir fotos. Para ver el mapa no hace falta.' },
    { t: '¡Listo, a tianguear!', d: 'Puedes volver a ver este recorrido cuando quieras desde 📋 Mis listas.', fin: true }
  ];
  const cssTour = document.createElement('style');
  cssTour.textContent = `
    #appTour{position:fixed;inset:0;z-index:5000}
    #appTour .velo{position:absolute;inset:0;background:#2B2118B3}
    #appTour .luz{position:absolute;border-radius:16px;box-shadow:0 0 0 9999px #2B2118B3;transition:all .25s ease;pointer-events:none}
    #appTour .tarjeta{position:absolute;left:16px;right:16px;max-width:420px;margin:0 auto;background:#FBF7F0;color:#2B2118;border-radius:18px;padding:16px 16px 12px;box-shadow:0 12px 40px #0006;transition:top .25s ease}
    #appTour h2{font:700 20px/1.2 Fraunces,Georgia,serif;margin:0 0 6px}
    #appTour p{font:400 15px/1.45 'Plus Jakarta Sans',system-ui,sans-serif;margin:0}
    #appTour .pie{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:14px}
    #appTour .puntos{display:flex;gap:5px}
    #appTour .puntos i{width:7px;height:7px;border-radius:50%;background:#2B211833}
    #appTour .puntos i.on{background:#C8102E}
    #appTour button{font:700 14px/1 'Plus Jakarta Sans',system-ui,sans-serif;border-radius:999px;padding:10px 14px;border:1.5px solid #2B211833;background:transparent;color:#2B2118}
    #appTour button.sig{background:#B3261E;border-color:#B3261E;color:#fff}
    #appTour button:focus:not(:focus-visible){outline:none}
    #appTour button.saltar{border:0;padding:10px 4px;text-decoration:underline;font-weight:600}`;
  document.head.appendChild(cssTour);
  let tourCaja = null, tourPaso = 0, tourPasos = [];
  const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  function iniciarTour() {
    tourPasos = PASOS.filter(x => !x.sel || visible(document.querySelector(x.sel)));
    tourPaso = 0;
    if (!tourCaja) {
      tourCaja = document.createElement('div'); tourCaja.id = 'appTour'; tourCaja.setAttribute('role', 'dialog'); tourCaja.setAttribute('aria-modal', 'true');
      tourCaja.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('saltar') || b.dataset.fin) return terminarTour();
        tourPaso = Math.max(0, Math.min(tourPasos.length - 1, tourPaso + (b.classList.contains('sig') ? 1 : -1))); pintarTour();
      });
      addEventListener('resize', () => tourCaja && tourCaja.isConnected && pintarTour());
    }
    try { const st = g('state'); if (innerWidth < 1024 && st && st.sheet !== 'min') g('setSheet')('min'); } catch (e) {}
    document.body.appendChild(tourCaja); pintarTour();
  }
  function pintarTour() {
    const x = tourPasos[tourPaso], ult = tourPaso === tourPasos.length - 1;
    const el = x.sel && document.querySelector(x.sel);
    let luz = '', top = Math.round(innerHeight * 0.3);
    if (el) {
      const r = el.getBoundingClientRect(), m = 6;
      let L = r.left - m, T = r.top - m, W = r.width + m * 2, H = r.height + m * 2;
      if (x.centro) { W = Math.min(220, r.width - 40); H = Math.min(220, r.height - 40); L = r.left + (r.width - W) / 2; T = r.top + (r.height - H) / 2; }
      luz = `<div class="luz" style="left:${L}px;top:${T}px;width:${W}px;height:${H}px"></div>`;
      top = T + H + 14 + 230 < innerHeight ? T + H + 14 : Math.max(16, T - 14 - 230);
    }
    tourCaja.innerHTML = `${el ? '' : '<div class="velo"></div>'}${luz}
      <div class="tarjeta" style="top:${top}px" aria-live="polite">
        <h2>${esc(x.t)}</h2><p>${esc(x.d)}</p>
        <div class="pie">
          ${ult ? '<span></span>' : '<button type="button" class="saltar">Saltar</button>'}
          <div class="puntos">${tourPasos.map((_, i) => `<i class="${i === tourPaso ? 'on' : ''}"></i>`).join('')}</div>
          <div style="display:flex;gap:6px">${tourPaso > 0 && !ult ? '<button type="button" class="atras">Atrás</button>' : ''}
            ${ult ? '<button type="button" class="sig" data-fin="1">Empezar a explorar</button>' : `<button type="button" class="sig">${tourPaso === 0 ? 'Empezar' : 'Siguiente'}</button>`}</div>
        </div>
      </div>`;
    const sig = tourCaja.querySelector('.sig'); if (sig) sig.focus();
  }
  function terminarTour() { if (tourCaja) tourCaja.remove(); almacen.set('tour', 'visto'); }
  (async () => {
    if (await almacen.get('tour')) return;
    if (!await hasta(() => g('map') && document.querySelector('#btnLista'), 20000)) return;
    await espera(1200);
    // Si la app se abrió con una liga a un tianguis, primero se muestra ese tianguis; el recorrido queda para la próxima vez
    try { if (g('state').selected) return; } catch (e) {}
    iniciarTour();
  })();
  window.HTTApp.iniciarTour = iniciarTour;

  // Al abrir la app con señal, sube lo pendiente cuando el sitio ya esté conectado
  hasta(() => g('cloud') && g('cloud').on && g('cloud').session !== undefined, 20000).then(ok => ok && setTimeout(subirCola, 1500));
})();
