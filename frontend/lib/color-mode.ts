const STORAGE_KEY = "quickpad:mode";

/**
 * Runs before the first paint. Uses the saved choice, or the device's setting,
 * and puts it on <html>, where the UI Kit reads it.
 */
export const colorModeScript = `(function(){
  var dark = matchMedia('(prefers-color-scheme: dark)');
  function apply() {
    var saved = null;
    try { saved = localStorage.getItem('${STORAGE_KEY}'); } catch (e) {}
    document.documentElement.dataset.mode = saved || (dark.matches ? 'dark' : 'light');
  }
  apply();
  dark.addEventListener('change', apply);
})();`;

export function toggleColorMode() {
  const root = document.documentElement;
  const next = root.dataset.mode === "dark" ? "light" : "dark";
  root.dataset.mode = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Private windows may refuse storage. The choice then lasts until the page closes.
  }
}
