// YouTube Declutter — corre solo en youtube.com, en document_start.
// Oculta feed de inicio / recomendaciones / Shorts según los ajustes, aplicando
// clases CSS en <html>. El bloqueo total lo maneja background.js (nivel de red);
// aquí solo hay un respaldo para pestañas ya abiertas.

const DEFAULTS = {
  blockAll: false,
  hideHomeFeed: false,
  hideRecommendations: false,
  hideShorts: true
};

// Cada clave se traduce a una clase en <html> que activa su regla CSS.
const CSS_KEYS = ["hideHomeFeed", "hideRecommendations", "hideShorts"];

const CSS = `
/* Feed de inicio: la portada con videos recomendados */
html.hideHomeFeed ytd-browse[page-subtype="home"] #contents.ytd-rich-grid-renderer,
html.hideHomeFeed ytd-browse[page-subtype="home"] ytd-rich-grid-renderer { display: none !important; }

/* Recomendaciones: columna lateral en la página del video */
html.hideRecommendations #related,
html.hideRecommendations ytd-watch-next-secondary-results-renderer { display: none !important; }

/* Shorts: estantes, entradas del menú, búsqueda y reproductor de Shorts */
html.hideShorts ytd-reel-shelf-renderer,
html.hideShorts ytd-rich-section-renderer:has([is-shorts]),
html.hideShorts ytd-rich-item-renderer:has(a[href^="/shorts"]),
html.hideShorts ytd-video-renderer:has(a[href^="/shorts"]),
html.hideShorts a[title="Shorts"],
html.hideShorts ytd-guide-entry-renderer:has(a[title="Shorts"]),
html.hideShorts ytd-mini-guide-entry-renderer:has(a[title="Shorts"]) { display: none !important; }
`;

const STYLE_ID = "youtube-declutter-style";
function injectStyle() {
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement("style");
    el.id = STYLE_ID;
    (document.head || document.documentElement).appendChild(el);
  }
  if (el.textContent !== CSS) el.textContent = CSS;
}

function apply(settings) {
  // Respaldo del bloqueo total: la regla de red solo actúa en navegaciones
  // nuevas; esto cubre pestañas de YouTube ya abiertas al activar el bloqueo.
  if (settings.blockAll) {
    location.replace(chrome.runtime.getURL("blocked.html"));
    return;
  }
  injectStyle();
  for (const key of CSS_KEYS) {
    document.documentElement.classList.toggle(key, !!settings[key]);
  }
}

function run() {
  chrome.storage.sync.get(DEFAULTS, (s) => apply({ ...DEFAULTS, ...s }));
}

run();

// Reaccionar a cambios desde el popup.
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "sync") run();
});

// YouTube es una SPA: reaplicar al navegar internamente.
document.addEventListener("yt-navigate-finish", run);
