/* The four coaching panels share one visible, pausable animation clock. */
(() => {
  'use strict';
  const root = document.querySelector('[data-gvc-bento]');
  if (!root) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const button = root.querySelector('[data-gvc-pause]');
  const label = root.querySelector('[data-gvc-pause-label]');
  const line = root.querySelector('.gvc-training-line');
  const dot = root.querySelector('.gvc-training-dot');
  const length = line?.getTotalLength();
  let visible = false, paused = false, frame = 0, previous = 0, elapsed = 0, lastPaint = 0;

  function tick(now) {
    frame = 0;
    if (!visible || paused || reduced.matches || document.hidden) { previous = 0; return; }
    if (previous) elapsed += Math.min(80, now - previous);
    previous = now;
    if (line && dot && now - lastPaint > 32) {
      const point = line.getPointAtLength(length * ((elapsed % 6500) / 6500));
      dot.setAttribute('cx', point.x.toFixed(2));
      dot.setAttribute('cy', point.y.toFixed(2));
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    const playing = visible && !paused && !reduced.matches && !document.hidden;
    root.style.setProperty('--gvc-play', playing ? 'running' : 'paused');
    button.disabled = reduced.matches;
    button.setAttribute('aria-pressed', String(paused));
    button.setAttribute('aria-label', reduced.matches ? 'Animationen gemäß deiner Systemeinstellung reduziert' : paused ? 'Coaching-Animationen fortsetzen' : 'Coaching-Animationen pausieren');
    label.textContent = reduced.matches ? 'Bewegung reduziert' : paused ? 'Animation fortsetzen' : 'Animation pausieren';
    root.classList.toggle('is-paused', paused);
    if (!playing && frame) { cancelAnimationFrame(frame); frame = 0; previous = 0; }
    if (playing && !frame) frame = requestAnimationFrame(tick);
  }

  button.addEventListener('click', () => { paused = !paused; sync(); });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  root.setAttribute('data-gvc-enhanced', '');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .02 }).observe(root);
  } else visible = true;
  sync();
})();
