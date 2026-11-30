# App de Hoy toca tianguis (Android + iPhone)

Es el mismo mapa del sitio, empaquetado como app con **Capacitor**. Ya trae el sitio adentro (carpeta `www/`), así que abre aunque no haya señal.

Lo que agrega la app (archivo `src/app.js`):
- **Mis listas** (botón 📋 arriba): tianguis "De cabecera", "Favoritos" y "Por explorar", y "Puestos guardados". Se guardan en el teléfono para que los widgets las lean sin internet.
- **Sin señal**: si recomiendas un puesto sin señal, se guarda en el teléfono con el punto del GPS (y la foto, si pusiste una) y se sube solo al volver la señal.
- **Ligas**: `hoytocatianguis://tianguis/adip-1` abre ese tianguis. Las usarán los widgets.
- **Entrar con Google o con tu correo** regresa a la app.
- **🎙️ Dictar con tu voz** en el formulario de recomendación: llena el nombre del puesto, la categoría, la referencia visual y la forma de pago con lo que dices. Usa el reconocimiento de voz del teléfono: no se graba ni se sube audio y no cuesta.
- **Aviso a las 8:30** los días que se pone un tianguis que marcaste "De cabecera". Tocar el aviso abre ese tianguis.

---

## Una sola vez: preparar tu Mac

1. **Node.js**: entra a https://nodejs.org, descarga la versión "LTS" e instálala como cualquier programa.
2. **Android Studio**: https://developer.android.com/studio. Ábrelo una vez y deja que termine de descargar lo que pide ("SDK").
3. **Xcode**: búscalo en la App Store (pesa unos 15 GB). Ábrelo una vez y acepta lo que te pida instalar.
4. **Supabase**: entra a tu proyecto → **Authentication** → **URL Configuration** → **Redirect URLs** → **Add URL** y escribe exactamente:
   `hoytocatianguis://auth`
   Sin esto, al entrar con Google o con el correo no regresa a la app.

## Abrir el proyecto

1. Descomprime `hoytocatianguis-app.zip` en tu carpeta **Documentos**.
2. Abre la app **Terminal** (Cmd + Espacio, escribe "Terminal", Enter).
3. Copia y pega esto y presiona Enter. Entra a la carpeta:
   ```
   cd ~/Documents/hoytocatianguis-app
   ```
4. Instala lo que necesita el proyecto (tarda uno o dos minutos; solo la primera vez):
   ```
   npm install
   ```

## Probar en Android

1. En la Terminal, dentro de la carpeta:
   ```
   npm run android
   ```
   Se abre Android Studio con el proyecto. Espera a que termine la barra de abajo ("Gradle sync"). La primera vez tarda varios minutos.
2. Para probar en tu teléfono Android: en el teléfono ve a **Ajustes → Acerca del teléfono** y toca 7 veces "Número de compilación". Luego en **Ajustes → Sistema → Opciones de desarrollador** activa **Depuración por USB**. Conéctalo a la Mac con el cable y acepta el aviso en el teléfono.
3. Arriba en Android Studio elige tu teléfono en la lista de dispositivos y toca el botón verde ▶.

## Probar en iPhone

1. En la Terminal, dentro de la carpeta:
   ```
   npm run ios
   ```
   Se abre Xcode.
2. En la columna izquierda toca **App** (el ícono azul de arriba) → pestaña **Signing & Capabilities** → en **Team** elige tu Apple ID (si no aparece: **Add Account…** y entra con tu Apple ID; es gratis para probar en tu propio iPhone).
3. Conecta tu iPhone con cable. Arriba en Xcode elígelo en la lista de dispositivos y toca ▶.
4. La primera vez el iPhone pide activar el **Modo de desarrollador** (Ajustes → Privacidad y seguridad) y confiar en tu Apple ID (Ajustes → General → VPN y gestión de dispositivos).

## Qué probar

- [ ] Abre la app con señal: sale el mapa y tus recomendaciones.
- [ ] Abre un tianguis y toca **📌 De cabecera**. Luego toca **📋** arriba: debe aparecer en "Mis listas".
- [ ] En una recomendación toca **🤍 Guardar puesto**.
- [ ] Entra con Google y con tu correo: al terminar debe regresar a la app ya con tu cuenta.
- [ ] Pon el teléfono en **modo avión**, recomienda un puesto: debe decir "Guardado en tu teléfono…". Quita el modo avión: en unos segundos debe decir "Se subieron…" y la recomendación aparece en el sitio.
- [ ] Abre la app en modo avión: el mapa debe salir igual.
- [ ] En "Recomendar un puesto" toca **🎙️ Dictar con tu voz** y di algo como "tlacoyos de haba, frente a la farmacia, solo efectivo".
- [ ] Marca un tianguis como De cabecera: la app pide permiso de avisos. El día que se ponga debe llegar el aviso a las 8:30.
- [ ] En el navegador del teléfono escribe `hoytocatianguis://tianguis/adip-1`: debe abrir la app en el Tianguis Presidentes.

## Actualizar el sitio dentro de la app

Cuando cambie el sitio, hay que volver a copiarlo:
```
npm run sitio -- /ruta/a/tianguis-web
```
Luego `npm run android` o `npm run ios` otra vez.

## Para quien programe

- `src/app.js` usa funciones globales del sitio (`selectRec`, `renderFicha`, `cloud`, `state`, `REC_BY_ID`, `pinValue`, `fotoNueva`, `subirFoto`, `toast`…). Si el sitio las renombra, la consola avisa con `[app]`.
- Listas: Capacitor Preferences, clave `listas` (Android: SharedPreferences "CapacitorStorage"). Formato descrito arriba de `TIPOS` en `src/app.js`.
- Cola sin señal: IndexedDB `htt-app`, almacén `cola`.
- Prueba en Chromium sin teléfono: `npm run prueba` (Supabase simulado).
- Id de la app: `com.hoytocatianguis.app`. Se puede cambiar ahora; después de publicarla en las tiendas ya no.

## Versión 1.2 (versionCode 3) · 2026-11-30
- Trae el sitio 2.20: barra "Busca tu tianguis" arriba del mapa, búsqueda en toda la CDMX aunque haya filtros, días ("domingo Coyoacán", "hoy"), abreviaturas (av, calz, cda, GAM) y errores de dedo. Fue lo que confundió en la prueba cerrada.
- La liga `hoytocatianguis://buscar` abre el buscador. El recorrido de bienvenida señala la barra nueva.
- 📋 Mis listas → **Licencias y código fuente**: AGPL-3.0, liga al código, datos (ADIP, OpenStreetMap ODbL, comunidad CC BY-SA) y piezas de terceros. Textos completos en `LICENSE` y `AVISOS-DE-TERCEROS.md`.
