const test = require("node:test");
const assert = require("node:assert/strict");
const { createChrome } = require("./helpers/chrome-mock");
const { loadInto } = require("./helpers/load");

const flush = () => new Promise((r) => setImmediate(r));

// Los objetos que crea background.js viven en el realm del `vm`, con otro
// Object.prototype; deepStrictEqual los rechazaría por prototipo. Normalizamos
// con un round-trip JSON (son datos puros serializables) para comparar valor.
const plain = (v) => JSON.parse(JSON.stringify(v));

// Carga background.js en un sandbox con un chrome fresco y devuelve ambos.
function setup(initialStore = {}) {
  const chrome = createChrome(initialStore);
  const sandbox = loadInto("background.js", { chrome });
  return { chrome, sandbox };
}

test("setBlocking(true) registra la regla de redirección a blocked.html", () => {
  const { chrome, sandbox } = setup();
  sandbox.setBlocking(true);

  const rules = chrome.declarativeNetRequest._currentRules();
  assert.equal(rules.length, 1);
  const [rule] = rules;
  assert.equal(rule.id, 1);
  assert.equal(rule.priority, 1);
  assert.deepEqual(plain(rule.action), {
    type: "redirect",
    redirect: { extensionPath: "/blocked.html" },
  });
  assert.deepEqual(plain(rule.condition), {
    requestDomains: ["youtube.com"],
    resourceTypes: ["main_frame"],
  });
});

test("setBlocking siempre limpia la regla previa (removeRuleIds incluye el id)", () => {
  const { chrome, sandbox } = setup();
  sandbox.setBlocking(true);
  sandbox.setBlocking(true); // segunda vez: no debe duplicar la regla

  assert.equal(chrome.declarativeNetRequest._currentRules().length, 1);
  for (const call of chrome.declarativeNetRequest._updateCalls()) {
    assert.deepEqual(plain(call.removeRuleIds), [1]);
  }
});

test("setBlocking(false) no deja ninguna regla activa", () => {
  const { chrome, sandbox } = setup();
  sandbox.setBlocking(true);
  sandbox.setBlocking(false);

  assert.equal(chrome.declarativeNetRequest._currentRules().length, 0);
  const last = chrome.declarativeNetRequest._updateCalls().at(-1);
  assert.deepEqual(plain(last.addRules), []);
});

test("onInstalled aplica el bloqueo según storage (true => regla activa)", () => {
  const { chrome } = setup({ blockAll: true });
  chrome.runtime.onInstalled._emit();
  assert.equal(chrome.declarativeNetRequest._currentRules().length, 1);
});

test("onStartup sin ajuste guardado deja el bloqueo apagado (default false)", () => {
  const { chrome } = setup();
  chrome.runtime.onStartup._emit();
  assert.equal(chrome.declarativeNetRequest._currentRules().length, 0);
});

test("cambiar blockAll en storage.sync activa/desactiva la regla", () => {
  const { chrome } = setup();

  chrome.storage.onChanged._emit({ blockAll: { newValue: true } }, "sync");
  assert.equal(chrome.declarativeNetRequest._currentRules().length, 1);

  chrome.storage.onChanged._emit({ blockAll: { newValue: false } }, "sync");
  assert.equal(chrome.declarativeNetRequest._currentRules().length, 0);
});

test("cambios en otra área o de otra clave no tocan las reglas", () => {
  const { chrome } = setup();
  const before = chrome.declarativeNetRequest._updateCalls().length;

  chrome.storage.onChanged._emit({ blockAll: { newValue: true } }, "local");
  chrome.storage.onChanged._emit({ hideShorts: { newValue: true } }, "sync");

  assert.equal(chrome.declarativeNetRequest._updateCalls().length, before);
});

test('mensaje "unblock" apaga el bloqueo y responde true tras quitar la regla', async () => {
  const { chrome } = setup({ blockAll: true });
  chrome.runtime.onInstalled._emit(); // arranca con la regla puesta
  assert.equal(chrome.declarativeNetRequest._currentRules().length, 1);

  let response;
  const kept = chrome.runtime.onMessage._emit("unblock", {}, (r) => (response = r));
  assert.deepEqual(kept, [true]); // mantiene el canal abierto (respuesta async)

  await flush();
  assert.equal(response, true);
  assert.equal(chrome._store.blockAll, false);
  assert.equal(chrome.declarativeNetRequest._currentRules().length, 0);
});

test("mensajes desconocidos se ignoran", () => {
  const { chrome } = setup();
  const before = chrome.declarativeNetRequest._updateCalls().length;
  chrome.runtime.onMessage._emit("otra-cosa", {}, () => {});
  assert.equal(chrome.declarativeNetRequest._updateCalls().length, before);
});
