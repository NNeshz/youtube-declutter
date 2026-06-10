const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ROOT } = require("./helpers/load");

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));

test("es un manifest válido de Manifest V3", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.name);
  assert.match(manifest.version, /^\d+(\.\d+)*$/);
});

test("declara los permisos necesarios para bloquear y guardar ajustes", () => {
  assert.deepEqual(new Set(manifest.permissions), new Set(["storage", "declarativeNetRequest"]));
  assert.ok(manifest.host_permissions.some((h) => h.includes("youtube.com")));
});

test("el content script corre en youtube.com desde document_start", () => {
  const [cs] = manifest.content_scripts;
  assert.ok(cs.matches.some((m) => m.includes("youtube.com")));
  assert.ok(cs.js.includes("content.js"));
  assert.equal(cs.run_at, "document_start");
});

test("blocked.html es un recurso accesible desde la web", () => {
  const war = manifest.web_accessible_resources.flatMap((w) => w.resources);
  assert.ok(war.includes("blocked.html"));
});

test("todos los archivos referenciados existen en disco", () => {
  const referenced = [
    manifest.action.default_popup,
    manifest.background.service_worker,
    ...manifest.content_scripts.flatMap((cs) => cs.js),
    ...manifest.web_accessible_resources.flatMap((w) => w.resources),
  ];
  for (const file of referenced) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), `falta el archivo ${file}`);
  }
});
