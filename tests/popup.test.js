const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");
const { createChrome } = require("./helpers/chrome-mock");
const { loadInto, ROOT } = require("./helpers/load");

const POPUP_HTML = fs.readFileSync(path.join(ROOT, "popup.html"), "utf8");
const KEYS = ["blockAll", "hideHomeFeed", "hideRecommendations", "hideShorts"];

// Carga el popup.html real (los <script>/<link> quedan inertes) y luego ejecuta
// popup.js por nuestra cuenta dentro del sandbox.
function setup(initialStore = {}) {
  const dom = new JSDOM(POPUP_HTML);
  const document = dom.window.document;
  const chrome = createChrome(initialStore);
  loadInto("popup.js", { chrome, document });
  return { dom, document, chrome };
}

test("el popup tiene un checkbox por cada ajuste", () => {
  const { document } = setup();
  for (const key of KEYS) {
    const el = document.getElementById(key);
    assert.ok(el, `falta el checkbox #${key}`);
    assert.equal(el.type, "checkbox");
  }
});

test("sin ajustes guardados, solo 'Ocultar Shorts' viene activado", () => {
  const { document } = setup();
  assert.equal(document.getElementById("blockAll").checked, false);
  assert.equal(document.getElementById("hideHomeFeed").checked, false);
  assert.equal(document.getElementById("hideRecommendations").checked, false);
  assert.equal(document.getElementById("hideShorts").checked, true);
});

test("refleja los valores guardados en storage.sync", () => {
  const { document } = setup({ blockAll: true, hideHomeFeed: true, hideShorts: false });
  assert.equal(document.getElementById("blockAll").checked, true);
  assert.equal(document.getElementById("hideHomeFeed").checked, true);
  assert.equal(document.getElementById("hideRecommendations").checked, false);
  assert.equal(document.getElementById("hideShorts").checked, false);
});

test("activar un checkbox lo guarda en storage.sync", () => {
  const { dom, document, chrome } = setup();
  const el = document.getElementById("blockAll");
  el.checked = true;
  el.dispatchEvent(new dom.window.Event("change"));
  assert.equal(chrome._store.blockAll, true);
});

test("desactivar un checkbox lo guarda en storage.sync", () => {
  const { dom, document, chrome } = setup({ hideShorts: true });
  const el = document.getElementById("hideShorts");
  el.checked = false;
  el.dispatchEvent(new dom.window.Event("change"));
  assert.equal(chrome._store.hideShorts, false);
});
