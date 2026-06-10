const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");
const { createChrome } = require("./helpers/chrome-mock");
const { loadInto, ROOT } = require("./helpers/load");

const BLOCKED_HTML = fs.readFileSync(path.join(ROOT, "blocked.html"), "utf8");

function setup() {
  const dom = new JSDOM(BLOCKED_HTML);
  const document = dom.window.document;
  const replaced = [];
  const location = { replace: (url) => replaced.push(url) };
  const chrome = createChrome();
  loadInto("blocked.js", { chrome, document, location });
  return { dom, document, chrome, replaced };
}

test('el botón pide "unblock" a background al hacer clic', () => {
  const { dom, document, chrome } = setup();
  document.getElementById("show").dispatchEvent(new dom.window.MouseEvent("click"));
  assert.deepEqual(chrome.runtime._messages(), ["unblock"]);
});

test("vuelve a YouTube solo después de la respuesta de background", () => {
  const { dom, document, replaced } = setup();
  document.getElementById("show").dispatchEvent(new dom.window.MouseEvent("click"));
  assert.deepEqual(replaced, ["https://www.youtube.com/"]);
});

test("no redirige si nunca se hace clic", () => {
  const { replaced } = setup();
  assert.deepEqual(replaced, []);
});
