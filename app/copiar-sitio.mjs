// Copia el sitio dentro de la app (carpeta www/) para que funcione sin internet.
// Uso: node copiar-sitio.mjs [carpeta-del-sitio]   (por omisión ../tianguis-web)
// - Leaflet y supabase-js se copian del proyecto (node_modules) en vez de bajarse de internet.
// - Agrega src/app.js (la capa de la app) al final de la página.
import fs from 'node:fs';
import path from 'node:path';

const aqui = path.dirname(new URL(import.meta.url).pathname);
const sitio = path.resolve(process.argv[2] || process.env.SITIO || path.join(aqui, '..', 'tianguis-web'));
const www = path.join(aqui, 'www');
const nm = path.join(aqui, 'node_modules');
if (!fs.existsSync(path.join(sitio, 'index.html'))) { console.error(`No encontré ${sitio}/index.html`); process.exit(1); }

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'vendor', 'images'), { recursive: true });

let html = fs.readFileSync(path.join(sitio, 'index.html'), 'utf8');
const cambios = [
  [/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet\/1\.9\.4\/leaflet\.min\.js/g, 'vendor/leaflet.js'],
  [/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet\/1\.9\.4\/leaflet\.min\.css/g, 'vendor/leaflet.css'],
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/leaflet@1\.9\.4\/dist\/leaflet\.js/g, 'vendor/leaflet.js'],
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/leaflet@1\.9\.4\/dist\/leaflet\.css/g, 'vendor/leaflet.css'],
  [/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pako\/2\.1\.0\/pako\.min\.js/g, 'vendor/pako.min.js'],
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@[\d.]+\/dist\/umd\/supabase\.js/g, 'vendor/supabase.js'],
];
for (const [re, por] of cambios) html = html.replace(re, por);
html = html.replace(/\s*crossorigin="anonymous"/g, '');
// En la app el contenido no va debajo de la barra de la hora ni de la barra de gestos:
// sin viewport-fit=cover, Android y iPhone dejan ese espacio solos.
html = html.replace(/,\s*viewport-fit=cover/, '');
// Sin analítica web dentro de la app
html = html.replace(/<script[^>]*cloudflareinsights[^>]*><\/script>/g, '');
if (!html.includes('</body>')) throw new Error('index.html sin </body>');
// capacitor.js conecta la página con las piezas nativas (Preferences, Browser, voz, avisos, Google...)
html = html.replace('</body>', '  <script src="vendor/capacitor.js"></script>\n  <script src="app.js"></script>\n</body>');
fs.writeFileSync(path.join(www, 'index.html'), html);

const copia = (de, a) => fs.cpSync(de, a, { recursive: true });
copia(path.join(nm, 'leaflet', 'dist', 'leaflet.js'), path.join(www, 'vendor', 'leaflet.js'));
copia(path.join(nm, 'leaflet', 'dist', 'leaflet.css'), path.join(www, 'vendor', 'leaflet.css'));
copia(path.join(nm, 'leaflet', 'dist', 'images'), path.join(www, 'vendor', 'images'));
copia(path.join(nm, '@supabase', 'supabase-js', 'dist', 'umd', 'supabase.js'), path.join(www, 'vendor', 'supabase.js'));
for (const f of ['static', 'favicon.ico', 'favicon-32.png', 'apple-touch-icon.png']) {
  if (fs.existsSync(path.join(sitio, f))) copia(path.join(sitio, f), path.join(www, f));
}
copia(path.join(nm, 'pako', 'dist', 'pako.min.js'), path.join(www, 'vendor', 'pako.min.js'));
copia(path.join(nm, '@capacitor', 'core', 'dist', 'capacitor.js'), path.join(www, 'vendor', 'capacitor.js'));
copia(path.join(aqui, 'src', 'app.js'), path.join(www, 'app.js'));
// Letras mal codificadas en los datos de origen (ADIP): Ã‘ → Ñ, Ã± → ñ
for (const f of fs.readdirSync(path.join(www, 'static')).filter(f => /\.(js|json)$/.test(f))) {
  const ruta = path.join(www, 'static', f), txt = fs.readFileSync(ruta, 'utf8');
  const bien = txt.replace(/Ã‘/g, 'Ñ').replace(/Ã±/g, 'ñ');
  if (bien !== txt) fs.writeFileSync(ruta, bien);
}

const quedan = html.match(/https:\/\/(cdnjs|cdn\.jsdelivr)[^"' )]+/g) || [];
console.log(`Sitio copiado de ${sitio} a www/ (${Math.round(html.length / 1024)} KB).`);
if (quedan.length) console.log('Aún se descargan de internet:', [...new Set(quedan)].join(', '));
