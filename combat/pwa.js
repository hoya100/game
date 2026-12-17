// Home-screen app support: service worker + landscape lock when installed.
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  const installed = matchMedia('(display-mode: fullscreen)').matches ||
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!installed) return;
  const lock = () => {
    try { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p && p.catch) p.catch(() => {}); } catch (_) {}
  };
  lock();
  window.addEventListener('pointerdown', lock, { once: true });
})();
