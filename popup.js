// Popup: cuatro switches que guardan directo en storage.sync.
const DEFAULTS = {
  blockAll: false,
  hideHomeFeed: false,
  hideRecommendations: false,
  hideShorts: true
};

const KEYS = Object.keys(DEFAULTS);

chrome.storage.sync.get(DEFAULTS, (s) => {
  for (const key of KEYS) {
    const el = document.getElementById(key);
    el.checked = !!s[key];
    el.addEventListener("change", () => {
      chrome.storage.sync.set({ [key]: el.checked });
    });
  }
});
