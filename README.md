# Hoy toca tianguis

Versión actual: **2.25** (diciembre 2026).

Mapa colaborativo de los tianguis de la Ciudad de México y su zona metropolitana: https://hoytocatianguis.com

- `tianguis-web/`: el sitio estático tal como se publica (Netlify lo sirve sin build).
- Datos base: catálogo de tianguis de la ADIP (CDMX) y respuestas de transparencia de los ayuntamientos de Nezahualcóyotl (SAIMEX 00389/NEZA/IP/2026), Texcoco (00195/TEXCOCO/IP/2026) y Tlalnepantla de Baz (00978/TLALNEPANTLA/IP/2026). Mapa base: © colaboradores de OpenStreetMap (ODbL).
- Datos comunitarios y cuentas: Supabase. La llave incluida en el código es la *publishable key*, pública por diseño; el acceso está protegido con RLS.

Cada cambio que llega a `main` se publica automáticamente.

## Novedades

### 2.25

- **Tres municipios más del Estado de México: Ecatepec, Chalco e Ixtapaluca.** Suman 374 tianguis: Ecatepec de Morelos (264, SAIMEX 00889/ECATEPEC/IP/2026), Ixtapaluca (59, SAIMEX 00184/IXTAPALU/IP/2026) y Chalco (51, padrón que dio el Ayuntamiento por SAIMEX). Los ayuntamientos dieron calle y cruces pero no coordenadas: los tramos se ubicaron con las calles de OpenStreetMap y del Marco Geoestadístico 2024 del INEGI. Donde se encontraron los dos cruces el tramo va completo; donde no, va punteado (aproximado) para que la comunidad lo corrija. El 11 de diciembre se revisaron a mano las filas que no se habían podido ubicar: de 121 quedan fuera 6, y los tianguis de Ciudad Azteca marcados "lunes / domingo" se ponen los lunes y domingos (antes salían diario). Donde solo se encontró la colonia, el punto queda en la colonia, marcado como aproximado.
- El mapa de la zona metropolitana ahora trae también las calles que cruzan el borde del mapa de la CDMX (≈7% de las calles de Ecatepec, sobre todo en el norte, y partes de Tlalnepantla).
- **Encabezado más limpio:** arriba solo dice cuántos tianguis hay ("1,866 tianguis y contando"); las fuentes completas (ADIP, solicitudes de transparencia por municipio y comunidad) siguen en "Acerca de".
- El buscador ahora es una lupita que no tapa los filtros.
- El filtro de zona dice "CDMX y Edomex" y separa la lista en alcaldías de la Ciudad de México y municipios del Estado de México.
- **Tianguis especializados:** nuevo botón "🏺 Especializados" junto a Recomendados con los de antigüedades y bazar, chácharas, arte y música (la Lagunilla, el Parque Ignacio Chávez, el Jardín del Arte, el Chopo…). El buscador también encuentra por giro ("antigüedades", "chácharas", "arte", "música").
- **Llega el Tianguis Cultural del Chopo** (sábados, Calle Juan Aldama, col. Buenavista), con datos de Turismo CDMX: no venía en la base de la ADIP.
- En "Envía una corrección" ya se puede corregir qué se vende (giro), y al reportar un tianguis hay más opciones de giro.
- El tianguis de Av. José Clemente Orozco en la col. José López Portillo (Iztapalapa) ahora se llama como todo mundo le dice: **Las Torres**. El buscador lo encuentra con los dos nombres y las direcciones viejas redirigen a las nuevas.
- **"Para pensar cosas" ya es abierto:** se quitó la contraseña, así que cada pieza se puede compartir con su propio link y ya aparece en Google (sitemap, descripción y dirección canónica).
- **Nueva pieza en "Para pensar cosas": "De qué tamaño es tu tianguis"** (`pensar/tamano.html`). Es una gráfica de enjambre con los 1,312 tianguis según sus puestos, por alcaldía y día; se puede filtrar por día y tocar cada punto. La mitad tiene menos de 87 puestos y 20 gigantes juntan el 22%. Hecha con RAWGraphs.

### 2.24

- **Llegan los primeros municipios del Estado de México:** 124 tianguis de Nezahualcóyotl (62), Texcoco (23) y Tlalnepantla de Baz (39), con los datos que dieron sus ayuntamientos por transparencia. Salen en el filtro como "(Edomex)" y tienen sus páginas por municipio, día y colonia.
- Cada tianguis va trazado sobre sus calles reales. Cuando el ayuntamiento no dio el tramo exacto, la línea sale punteada para que la comunidad la corrija.
- Tlalnepantla no dio horarios: se muestran de 8:00 a 17:00 marcados "por confirmar".
- Mapa base ampliado a la zona metropolitana: una segunda capa (`zona-edomex`) que solo se descarga cuando miras fuera de la CDMX, también desde jsDelivr.

### 2.23

- El mapa base (~3 MB) se descarga de jsDelivr, un CDN gratuito que lee este repo público, para gastar menos ancho de banda de Netlify. Si jsDelivr falla o no contesta en 8 segundos, se usa la copia del propio sitio.

### 2.22

- Botón de celular arriba a la derecha para tener el mapa como app en la pantalla de inicio, sin descargar nada. En Android abre la instalación de Chrome; en iPhone explica Compartir → Agregar a inicio. No aparece si ya está instalada ni dentro de la app.
- El recorrido de bienvenida en celular suma un paso que enseña ese botón.

### 2.21
- **Trazos redibujados con las correcciones aprobadas** (diciembre 2026): Portales Oriente (Nevado entre Canarias y Bélgica) y Jardín Balbuena (Retorno 9 de Francisco del Paso y Troncoso y Retorno 7 de Cecilio Robelo) vuelven a tener su calle marcada en el mapa, en lugar de solo el punto. El KittyTianguis (Juan A. Mateos, Vista Alegre), reportado por la comunidad, ya sale trazado sobre su calle.
- Las correcciones que ya están horneadas en los datos no borran el trazo al cargarse.

### 2.20
La búsqueda ya no confunde (lo que más costó en la prueba cerrada de la app en Google Play).
- **Barra "Busca tu tianguis"** fija arriba del mapa, en vez de esconder el buscador en el botón de lista.
- **Busca en toda la CDMX aunque haya filtros.** Primero salen los que cumplen tus filtros (hoy, a 5 km) y luego el resto. Antes, con "cerca de mí" activo, buscar Tepito desde Coyoacán daba "Sin resultados".
- **Entiende** días ("domingo Coyoacán", "hoy", "mañana"), abreviaturas (av, calz, cda, sta, u.h.), GAM, BJ y MH, acentos y errores de dedo ("tepitto").
- Resalta lo que coincidió y, si no hay nada, lo explica y ofrece reportar el tianguis.
- **Licencia:** el código es AGPL-3.0 (`LICENSE`); piezas de terceros y datos en `AVISOS-DE-TERCEROS.md`. El código de la app (Capacitor) queda en `app/`.

### 2.19
Mejoras a partir de las métricas de noviembre (Search Console y Cloudflare Web Analytics).
- **Páginas por colonia** (`/colonia/<alcaldía>/<colonia>/`, 288 páginas): qué días se pone el tianguis de cada colonia, con la semana de un vistazo, horarios, calles y preguntas frecuentes. Juntan las fichas sueltas de un mismo rumbo (Santa Cruz Meyehualco tenía 12). Cada ficha y cada alcaldía enlazan a su colonia.
- **Títulos con día y hora** en las 1,367 fichas ("Tianguis Santa Cruz Meyehualco: domingo, 8 a 19 h · Iztapalapa") y descripciones que responden primero cuándo se pone.
- **/hoy/** responde "tianguis cerca de mí hoy": con un botón ordena los de hoy por distancia. La portada enlaza a las listas por día.
- **El mapa ya no brinca al cargar** (la cabecera mide lo mismo desde el primer pintado) y el texto de inicio viene escrito en el HTML.
- **Toques sin espera**: el mapa base (más de 200 mil calles) se lee en un Worker, fuera del hilo de la página; los puntos aparecen antes que las calles y el redibujo se hace después de mostrar la ficha.
- **Menos dominios y mejor caché**: tipografías y Leaflet se sirven desde el propio sitio (`static/fuentes/`, `static/vendor/`) y los archivos con huella se guardan un año en el navegador (`netlify.toml`).
- **Guardar en la pantalla de inicio**: tarjeta discreta en el celular al abrir el segundo tianguis de la visita.

### 2.18
- **Vista previa al compartir**: la imagen para compartir de la portada y de las páginas generales se pide como `compartir.jpg?v=3`. Así WhatsApp y Facebook descargan la imagen de nuevo, en lugar de usar la que tenían guardada de antes.

### 2.17
- "Para pensar cosas": cuatro análisis nuevos con su ficha: altitud, transporte, inseguridad el día de tianguis y empleo informal.
- Fichas rediseñadas: un dicho popular como título, subtítulo con la pregunta, cifra de apoyo y "Leer el análisis".
- Contornos de alcaldía corregidos con los límites del INEGI en todos los mapas.
- Portada: "más de 1,300 tianguis, repartidos en 1,066 lugares". Se quitó "En preparación".

### 2.16
- "Para pensar cosas": la ficha "¿De quién es la calle?" trae de fondo un mapa con las quejas de Locatel junto a tianguis sobre el nivel socioeconómico.

### 2.15
- "Para pensar cosas": se quitó de "En preparación" el satélite con la muestra grande, que ya está publicado.

### 2.14
- **"Para pensar cosas" nueva**: `datos.html` es ahora la portada de la sección, con una ficha por análisis y su cifra principal. Sigue con contraseña.
- Análisis en `pensar/`: el km² con más tianguis (antes en `datos.html`), tianguis y comercio formal (DENUE y SEDECO), nivel socioeconómico con "¿De quién es la calle?" (Censo 2020 y Locatel), desiertos y pantanos alimentarios (DENUE, CONEVAL y defunciones del INEGI), la calle que se presta y los tianguis vistos desde el satélite Sentinel-2 (233 tianguis, 2017 a 2025).

### 2.13
- **Recorrido de bienvenida en el celular**: la primera vez que alguien abre el sitio desde el celular, un recorrido corto (como el de la app) ilumina cada botón: días, cerca de ti, buscar, la ficha, recomendar y la cuenta. Se puede saltar y volver a ver en "❓ Cómo usar el mapa". No sale en computadora, ni dentro de la app, ni cuando se llega con una liga a un tianguis.

### 2.12
- **Ficha de inicio nueva, "cerca de ti"**: en lugar de "Últimas recomendaciones" ahora muestra tres cosas: 📍 los tianguis que tocan hoy cerca (los 3 más cercanos, con horario, distancia y puestos), ⭐ recomendaciones a menos de 5 km con pestañas 🔥 Populares y 🆕 Nuevos, y 📷 fotos a menos de 5 km. Al tocar una recomendación o una foto se abre la ficha de su tianguis.
- Si la persona no ha dado permiso de ubicación, hay un botón "📍 Usar mi ubicación" y se muestran las recomendaciones y fotos más recientes de toda la ciudad. El sitio no vuelve a pedir el permiso por su cuenta.
- Se quitó el aviso "⭐ Toca aquí para ver las últimas recomendaciones", que repetía lo mismo.

### 2.11
- **Imágenes para compartir nuevas**: las 23 tarjetas de días y alcaldías (`og/`) usan la línea gráfica actual: logo del pin, franja de lonas, títulos en Lilita One con sombra del color de cada día y los puntos del mapa. JPEG normal (baseline) de menos de 80 KB, para que WhatsApp las muestre. Las páginas las piden con `?v=2` para que las redes no usen las viejas guardadas.
- **Ñ corregidas**: cuatro calles del catálogo de la ADIP salían con "Ã‘" en lugar de "Ñ" (Brasileños, Cañada, Peñasco). Ya se corrigieron en el mapa, el directorio y las páginas.
- **Aviso de privacidad para la app**: secciones de fotos, permisos de la app (ubicación, micrófono, cámara, avisos) y cómo eliminar tu cuenta (`privacidad.html#eliminar-cuenta`, la liga que pide Google Play).
- **Tomar foto con la cámara**: al subir una foto de un puesto o del tianguis hay un botón "📷 Tomar foto", que abre la cámara del celular, junto a "🖼️ Elegir de la galería". En computadora solo sale el de galería.

### 2.1
- **Fotos de la comunidad**: fotos del tianguis en general y de cada puesto. Se comprimen en el navegador y pierden el GPS. Pasan por un filtro automático (Google Cloud Vision). Hasta 3 por persona en cada puesto, 3 del tianguis y 10 al día. Botón para reportar. Salen en la ficha y en la página de cada tianguis.
- **Validación comunitaria**: los validadores revisan correcciones, tianguis nuevos y fotos en "🧐 Revisar cambios".
- **Recomendados**: se pueden ordenar por 🔥 Populares, ⬆️ Mejores, 🆕 Nuevos y 📍 Cerca.
- **Medallas nuevas**: 📸 Fotógrafo de tianguis (5 fotos) y 🧐 Validador.
- **Para pensar cosas**: disponible en celular y computadora, con contraseña.
- Aviso de privacidad actualizado (fotos y validadores).

Proyecto de Jorge González Mireles ([@GlezMireles](https://x.com/GlezMireles)).
