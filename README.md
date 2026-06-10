# YouTube Declutter

Extensión de Chrome (Manifest V3) para usar **YouTube sin distracciones**. Tú eliges el nivel: bloquear YouTube por completo con una pantalla de bloqueo, o seguir usándolo pero sin el feed de inicio, sin recomendaciones y sin Shorts.

Sin dependencias ni build: JavaScript puro. El bloqueo total funciona **a nivel de red** con [`declarativeNetRequest`](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest), así que la redirección ocurre antes de que YouTube llegue a cargar.

---

## Funcionalidades

- **Bloquear YouTube**: cualquier intento de entrar (URL escrita, enlaces desde Google u otros sitios, recargas) te manda a una pantalla de bloqueo. Cubre todos los subdominios (`www`, `m`, `music.youtube.com`) y también los enlaces `youtu.be`, que terminan redirigiendo a YouTube. Al activarlo, las pestañas de YouTube que ya tengas abiertas se bloquean al instante.
- **Pantalla de bloqueo con salida consciente**: si de verdad necesitas entrar, el botón **«Mostrar YouTube de todos modos»** desactiva el bloqueo y te lleva de vuelta.
- **Ocultar feed de inicio**: la portada queda vacía; puedes buscar y ver tus suscripciones, pero sin la pared de videos recomendados.
- **Ocultar recomendaciones**: quita la columna de videos sugeridos junto al reproductor.
- **Ocultar Shorts** (activado por defecto): elimina los Shorts del feed, del menú lateral, de los resultados de búsqueda y sus estantes.
- **Ajustes sincronizados**: las preferencias se guardan en `chrome.storage.sync`, así que se comparten entre tus dispositivos con sesión iniciada.

---

## Instalación (modo desarrollador)

Mientras la extensión no esté publicada en la Chrome Web Store, se instala manualmente cargando la carpeta como extensión sin empaquetar.

1. **Descarga el proyecto**

   Clona el repositorio o descárgalo como ZIP y descomprímelo:

   ```bash
   git clone https://github.com/NNeshz/youtube-declutter
   ```

   > No necesitas instalar nada más: la extensión no tiene dependencias.

2. **Abre la página de extensiones**

   En la barra de direcciones escribe:

   ```
   chrome://extensions
   ```

   (También funciona en Brave con `brave://extensions` y en Edge con `edge://extensions`.)

3. **Activa el modo desarrollador**

   Pulsa el interruptor **«Modo de desarrollador»** en la esquina superior derecha.

4. **Carga la extensión**

   Haz clic en **«Cargar descomprimida»** (_Load unpacked_) y selecciona la carpeta del proyecto (la que contiene `manifest.json`).

5. **Listo**

   Fija el icono en la barra de herramientas (🧩) para acceder rápido al popup.

---

## Cómo usarla

Haz clic en el icono de la extensión y activa los interruptores que quieras:

### Bloquear YouTube

Activa **«Bloquear YouTube»** y cualquier visita a YouTube te llevará a la pantalla de bloqueo. Para entrar de todos modos, pulsa **«Mostrar YouTube de todos modos»** en esa pantalla: el bloqueo se desactiva y vuelves a YouTube (recuerda volver a activarlo desde el popup cuando termines).

### Modo «YouTube tranquilo»

Si no quieres bloquearlo del todo, deja el bloqueo apagado y combina los otros tres interruptores:

- **Ocultar feed de inicio** — entra a buscar lo que necesitas, sin portada que te atrape.
- **Ocultar recomendaciones** — ve tu video sin la lista lateral de «siguientes».
- **Ocultar Shorts** — adiós al scroll infinito.

Los cambios se aplican al instante en las pestañas de YouTube abiertas, sin recargar.

---

## Cómo funciona

| Archivo            | Función                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------- |
| `manifest.json`    | Configuración de la extensión (Manifest V3).                                              |
| `background.js`    | Service worker: registra/quita la regla de red que redirige YouTube a la pantalla de bloqueo. |
| `content.js`       | Corre en youtube.com: oculta feed/recomendaciones/Shorts con CSS y actúa de respaldo del bloqueo en pestañas ya abiertas. |
| `popup.html/.js`   | Popup con los cuatro interruptores; guarda directo en `chrome.storage.sync`.              |
| `blocked.html/.js` | Pantalla de bloqueo y botón para desactivar el bloqueo sin caer en bucles de redirección. |
| `style.css`        | Estilos compartidos del popup y la pantalla de bloqueo.                                   |

El bloqueo usa una regla dinámica de `declarativeNetRequest` que redirige toda navegación principal a `*.youtube.com` hacia `blocked.html`, una página de la propia extensión. Al ser a nivel de red, no hay carreras con la carga de la página ni parpadeos.

---

## Pruebas

El proyecto incluye tests con el runner nativo de Node (`node --test`); la única dependencia de desarrollo es [`jsdom`](https://github.com/jsdom/jsdom), para simular el DOM. **No afecta a la extensión**: lo que se carga en Chrome sigue sin dependencias ni build.

```bash
npm install   # instala jsdom (solo desarrollo)
npm test      # corre todos los tests
```

- `npm run test:watch` — re-ejecuta al guardar.
- `npm run test:coverage` — informe de cobertura.

Cada script se carga en un sandbox aislado con un `chrome` y un DOM falsos, **sin modificar el código fuente**. Se cubren la regla de red de `background.js`, el ocultado por CSS de `content.js`, los interruptores de `popup.js`, el botón de `blocked.js` y la validez de `manifest.json`.

---

## Limitaciones

- El ocultado de elementos (feed, recomendaciones, Shorts) depende de la estructura HTML de YouTube; si YouTube cambia su interfaz, puede hacer falta ajustar los selectores en `content.js`.
- Como toda extensión, no funciona en páginas internas del navegador (`chrome://`, `brave://`) ni en otras extensiones.

---

## Próximamente

Publicación en la **Chrome Web Store** para instalación con un solo clic, sin modo desarrollador.
