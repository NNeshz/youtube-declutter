const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { createChrome } = require("./helpers/chrome-mock");
const { loadInto } = require("./helpers/load");

const STYLE_ID = "youtube-declutter-style";

// Monta un DOM de YouTube vacío + chrome mock y carga content.js (que se ejecuta
// solo al cargar). Devuelve las piezas para inspeccionar el resultado.
function setup(initialStore = {}) {
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
    url: "https://www.youtube.com/",
  });
  const document = dom.window.document;
  const replaced = [];
  const location = { replace: (url) => replaced.push(url) };
  const chrome = createChrome(initialStore);

  const sandbox = loadInto("content.js", { chrome, document, location });
  return { dom, document, chrome, sandbox, replaced };
}

const classes = (document) => [...document.documentElement.classList];

test("al cargar inyecta un <style> con el CSS de ocultado", () => {
  const { document } = setup();
  const style = document.getElementById(STYLE_ID);
  assert.ok(style, "debe existir el <style>");
  assert.equal(style.tagName, "STYLE");
  assert.match(style.textContent, /html\.hideShorts/);
  assert.match(style.textContent, /html\.hideHomeFeed/);
  assert.match(style.textContent, /html\.hideRecommendations/);
});

test("por defecto solo se oculta Shorts (hideShorts = true)", () => {
  const { document } = setup();
  assert.deepEqual(classes(document).sort(), ["hideShorts"]);
});

test("aplica exactamente las clases de los ajustes activos", () => {
  const { document } = setup({ hideHomeFeed: true, hideRecommendations: true, hideShorts: false });
  assert.deepEqual(classes(document).sort(), ["hideHomeFeed", "hideRecommendations"]);
});

test("blockAll redirige a blocked.html y no togglea clases", () => {
  const { sandbox, chrome, replaced, document } = setup();
  sandbox.apply({ blockAll: true });

  assert.deepEqual(replaced, [chrome.runtime.getURL("blocked.html")]);
  assert.match(replaced[0], /\/blocked\.html$/);
  // Tras redirigir, retorna temprano: no añade la clase de Shorts en esta llamada.
  document.documentElement.className = "";
  sandbox.apply({ blockAll: true, hideShorts: true });
  assert.deepEqual(classes(document), []);
});

test("reacciona a cambios en storage.sync re-aplicando las clases", () => {
  const { document, chrome } = setup();
  assert.deepEqual(classes(document).sort(), ["hideShorts"]); // estado inicial

  chrome.storage.sync.set({ hideHomeFeed: true, hideShorts: false });

  assert.deepEqual(classes(document).sort(), ["hideHomeFeed"]);
});

test("reaplica al navegar dentro de la SPA (yt-navigate-finish)", () => {
  const { dom, document, chrome } = setup();
  chrome._store.hideRecommendations = true; // cambia el store sin emitir evento

  document.dispatchEvent(new dom.window.Event("yt-navigate-finish"));

  assert.ok(classes(document).includes("hideRecommendations"));
});

test("no duplica el <style> al re-ejecutarse", () => {
  const { dom, document } = setup();
  document.dispatchEvent(new dom.window.Event("yt-navigate-finish"));
  document.dispatchEvent(new dom.window.Event("yt-navigate-finish"));
  assert.equal(document.querySelectorAll(`#${STYLE_ID}`).length, 1);
});
