// Bloqueo total de YouTube vía declarativeNetRequest (nivel de red, sin carreras).
// Una regla dinámica redirige cualquier navegación principal a youtube.com hacia
// blocked.html. Se enciende/apaga según el ajuste `blockAll` en storage.sync.

const RULE_ID = 1;

function setBlocking(blockAll) {
  return chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [RULE_ID],
    addRules: blockAll
      ? [{
          id: RULE_ID,
          priority: 1,
          action: { type: "redirect", redirect: { extensionPath: "/blocked.html" } },
          condition: { requestDomains: ["youtube.com"], resourceTypes: ["main_frame"] }
        }]
      : []
  });
}

function syncFromStorage() {
  chrome.storage.sync.get({ blockAll: false }, ({ blockAll }) => setBlocking(blockAll));
}

chrome.runtime.onInstalled.addListener(syncFromStorage);
chrome.runtime.onStartup.addListener(syncFromStorage);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && "blockAll" in changes) setBlocking(changes.blockAll.newValue);
});

// Desde la pantalla de bloqueo: apaga el bloqueo y confirma (regla ya removida)
// antes de que blocked.js vuelva a YouTube, para no caer en un bucle de redirección.
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg === "unblock") {
    chrome.storage.sync.set({ blockAll: false });
    setBlocking(false).then(() => sendResponse(true));
    return true; // respuesta asíncrona
  }
});
