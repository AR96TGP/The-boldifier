// Keeps the game up to date. A game on the iPhone Home Screen can sleep for days without loading again,
// so it asks for the newest version number at every start and every time it comes back to the front.
declare const __VERSION__: string;
export const VERSION = __VERSION__;

let ready = '', asked = 0;
/** a newer version than this one is waiting */
export const updateReady = () => ready !== '';

/** load the newest version; returns false when that was already tried and did not help */
export function update(force = true): boolean {
  try {
    if (!force && sessionStorage.getItem('hearthwood-tried') === ready) return false;
    sessionStorage.setItem('hearthwood-tried', ready);
  } catch { if (!force) return false; }
  location.reload();
  return true;
}

export function watchForUpdates(found: () => void) {
  if (!import.meta.env.PROD || window.top !== window) return;
  const look = async () => {
    if (document.hidden || ready || performance.now() - asked < 60000 && asked) return;
    asked = performance.now();
    try {
      const res = await fetch('./version.json', { cache: 'no-store' });
      const v = res.ok ? (await res.json()).version : VERSION;
      if (typeof v === 'string' && v !== VERSION) { ready = v; found(); }
    } catch { /* offline: play on with what we have */ }
  };
  look();
  document.addEventListener('visibilitychange', look);
  window.addEventListener('pageshow', look);
}
