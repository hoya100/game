// Home-screen app support: service worker + landscape lock when installed.
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  const lock = () => {
    try { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p && p.catch) p.catch(() => {}); } catch (_) {}
  };
  // v9.0 폰에서는 화면을 누를 때마다 전체 화면인지 확인한다(상태바·버튼 줄 없이). 앱이 뒤로 갔다 오면 풀리므로 매번 다시.
  const phone = matchMedia('(pointer: coarse)').matches;
  const full = () => {
    if (!phone || document.fullscreenElement || document.webkitFullscreenElement) return lock();
    const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f) return lock();
    try { const p = f.call(el, { navigationUI: 'hide' }); if (p && p.then) p.then(lock, () => {}); } catch (_) {}
  };
  lock();
  window.addEventListener('pointerup', full);
  window.addEventListener('touchend', full);
})();
