// Mock mínimo de la API `chrome.*` que usan los scripts de la extensión.
// Es síncrono a propósito (los callbacks se invocan al instante) para que los
// tests sean deterministas sin temporizadores. Cada pieza guarda el estado y las
// llamadas que recibe para poder hacer aserciones sobre ellas.

function makeEvent() {
  const listeners = [];
  return {
    _listeners: listeners,
    addListener: (fn) => listeners.push(fn),
    hasListener: (fn) => listeners.includes(fn),
    removeListener: (fn) => {
      const i = listeners.indexOf(fn);
      if (i !== -1) listeners.splice(i, 1);
    },
    // Emite el evento a todos los listeners y devuelve sus valores de retorno.
    _emit: (...args) => listeners.map((fn) => fn(...args)),
  };
}

// Crea una instancia fresca del mock. `initialStore` siembra storage.sync.
function createChrome(initialStore = {}) {
  const store = { ...initialStore };
  const onChanged = makeEvent();
  const onMessage = makeEvent();

  // Reglas dinámicas vigentes tras cada updateDynamicRules (id -> regla).
  let dynamicRules = [];
  const updateCalls = []; // historial de opciones recibidas
  const messages = []; // historial de runtime.sendMessage

  const chrome = {
    storage: {
      sync: {
        // Semántica de Chrome: por cada clave de `defaults`, devuelve el valor
        // guardado si existe, o el default en caso contrario.
        get(defaults, cb) {
          const keys = Object.keys(defaults || {});
          const result = {};
          for (const k of keys) {
            result[k] = k in store ? store[k] : defaults[k];
          }
          cb(result);
        },
        set(obj, cb) {
          const changes = {};
          for (const k of Object.keys(obj)) {
            changes[k] = { oldValue: store[k], newValue: obj[k] };
            store[k] = obj[k];
          }
          onChanged._emit(changes, "sync");
          if (cb) cb();
        },
      },
      onChanged,
    },

    declarativeNetRequest: {
      updateDynamicRules(opts) {
        updateCalls.push(opts);
        const removeIds = opts.removeRuleIds || [];
        dynamicRules = dynamicRules.filter((r) => !removeIds.includes(r.id));
        for (const r of opts.addRules || []) dynamicRules.push(r);
        return Promise.resolve();
      },
      // Helpers de inspección para los tests (no son API real de Chrome).
      _currentRules: () => dynamicRules,
      _updateCalls: () => updateCalls,
    },

    runtime: {
      onInstalled: makeEvent(),
      onStartup: makeEvent(),
      onMessage,
      getURL: (path) => `chrome-extension://test-id${path.startsWith("/") ? path : "/" + path}`,
      sendMessage(message, callback) {
        messages.push(message);
        let responded = false;
        let keptOpen = false;
        const sendResponse = (resp) => {
          responded = true;
          if (callback) callback(resp);
        };
        for (const fn of onMessage._listeners) {
          if (fn(message, { id: "test-id" }, sendResponse) === true) keptOpen = true;
        }
        // Sin handler asíncrono y sin respuesta: igual disparamos el callback
        // para que quien envía (p. ej. blocked.js) pueda continuar.
        if (!keptOpen && !responded && callback) callback();
      },
      _messages: () => messages,
    },

    // Acceso directo al store para sembrar/inspeccionar desde los tests.
    _store: store,
  };

  return chrome;
}

module.exports = { createChrome, makeEvent };
