// Carga un script de la extensión dentro de un contexto `vm` aislado, SIN
// modificar el archivo fuente. Las declaraciones `function` de nivel superior
// (setBlocking, apply, run, ...) quedan como propiedades del sandbox, así los
// tests pueden invocarlas directamente. Los globals que el script espera
// (`chrome`, `document`, `location`, ...) se inyectan vía el objeto sandbox.

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..", "..");

function loadInto(file, sandbox) {
  const abs = path.join(ROOT, file);
  const code = fs.readFileSync(abs, "utf8");
  if (!vm.isContext(sandbox)) vm.createContext(sandbox);
  // filename absoluto => el reporte de cobertura V8 atribuye la ejecución al
  // archivo fuente real, no a "<anonymous>".
  vm.runInContext(code, sandbox, { filename: abs });
  return sandbox;
}

module.exports = { loadInto, ROOT };
