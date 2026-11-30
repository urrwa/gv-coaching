/* Each visible coaching panel has a continuous, pausable animation clock. */
(() => {
  'use strict';
  const root = document.querySelector('[data-gvc-bento]');
  if (!root) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const button = root.querySelector('[data-gvc-pause]');
  const label = root.querySelector('[data-gvc-pause-label]');
  const icon = button.querySelector('path');
  const cards = [...root.querySelectorAll('.gvc-card')].map(element => ({ element, visible:false, elapsed:0 }));
  const line = root.querySelector('.gvc-training-line');
  const area = root.querySelector('.gvc-training-area');
  const dot = root.querySelector('.gvc-training-dot');
  const length = line?.getTotalLength();
  const blocks = [...root.querySelectorAll('[data-progress-block]')].map(element => ({
    element, column:(Number(element.getAttribute('x')) - 16) / 47,
    row:(330 - Number(element.getAttribute('y'))) / 23,
    opacity:Number(element.style.getPropertyValue('--block-opacity'))
  }));
  const columns = blocks.reduce((all, block) => { all[block.column] = Math.max(all[block.column] || 0, block.row + 1); return all; }, {});
  const macros = [...root.querySelectorAll('.gvc-macro__bar')];
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => 1 - Math.pow(1 - clamp(x), 3);
  let paused = false, frame = 0, previous = 0, lastPaint = 0;

  function paint(card) {
    const time = card.elapsed;
    if (card.element.classList.contains('gvc-card--activity') && line && dot) {
      const cycle = time % 6200;
      const progress = cycle < 3900 ? ease(cycle / 3900) : cycle < 5200 ? 1 : 1 - ease((cycle - 5200) / 1000);
      const point = line.getPointAtLength(length * progress);
      line.style.strokeDashoffset = (1 - progress).toFixed(4);
      area?.style.setProperty('clip-path', `inset(0 ${(1 - progress) * 100}% 0 0)`);
      dot.setAttribute('cx', point.x.toFixed(2));
      dot.setAttribute('cy', point.y.toFixed(2));
    }
    if (card.element.classList.contains('gvc-card--analytics')) {
      blocks.forEach(({element,column,row,opacity}) => {
        const cycle = (time + 7200 - column * 120) % 7200;
        const amount = cycle < 2500 ? ease(cycle / 2500) : cycle < 4700 ? 1 : 1 - ease((cycle - 4700) / 1900);
        const reveal = clamp(amount * (columns[column] + 1) - row);
        const head = clamp(1 - Math.abs(row - amount * (columns[column] - 1)));
        element.style.opacity = (reveal * Math.min(1, opacity + head * .42)).toFixed(3);
        element.style.transform = `translateY(${((1 - reveal) * 10).toFixed(2)}px) scale(${(.88 + reveal * .12).toFixed(3)})`;
      });
    }
    if (card.element.classList.contains('gvc-card--nutrition')) {
      macros.forEach((element,index) => {
        const cycle = (time + 6800 - index * 220) % 6800;
        const amount = cycle < 2100 ? ease(cycle / 2100) : cycle < 4100 ? 1 : 1 - ease((cycle - 4100) / 1700);
        element.style.setProperty('--macro-fill', (.22 + .78 * amount).toFixed(4));
      });
    }
  }
  function tick(now) {
    frame = 0;
    if (paused || reduced.matches || document.hidden || !cards.some(card => card.visible)) { previous = 0; return; }
    const delta = previous ? Math.min(80, now - previous) : 0;
    previous = now;
    cards.forEach(card => { if (card.visible) card.elapsed += delta; });
    if (now - lastPaint >= 32) { cards.forEach(card => { if (card.visible) paint(card); }); lastPaint = now; }
    frame = requestAnimationFrame(tick);
  }
  function resetMotion() {
    line?.style.removeProperty('stroke-dashoffset');
    area?.style.removeProperty('clip-path');
    blocks.forEach(({element}) => { element.style.removeProperty('opacity'); element.style.removeProperty('transform'); });
    macros.forEach(element => element.style.removeProperty('--macro-fill'));
  }
  function sync() {
    const playing = cards.some(card => card.visible) && !paused && !reduced.matches && !document.hidden;
    root.style.setProperty('--gvc-play', playing ? 'running' : 'paused');
    button.disabled = reduced.matches;
    button.setAttribute('aria-pressed', String(paused));
    button.setAttribute('aria-label', reduced.matches ? 'Animationen reduziert' : paused ? 'Coaching-Animationen fortsetzen' : 'Coaching-Animationen pausieren');
    label.textContent = reduced.matches ? 'Bewegung reduziert' : paused ? 'Animation fortsetzen' : 'Animation pausieren';
    icon.setAttribute('d', paused ? 'M7 4l9 6-9 6Z' : 'M7 5v10M13 5v10');
    root.classList.toggle('is-paused', paused);
    if (reduced.matches) resetMotion();
    if (!playing && frame) { cancelAnimationFrame(frame); frame = 0; previous = 0; }
    if (playing && !frame) frame = requestAnimationFrame(tick);
  }
  button.addEventListener('click', () => { paused = !paused; sync(); });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  root.setAttribute('data-gvc-enhanced', '');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { const card = cards.find(item => item.element === entry.target); card.visible = entry.isIntersecting; });
      sync();
    }, { threshold:.06 });
    cards.forEach(card => observer.observe(card.element));
  } else cards.forEach(card => card.visible = true);
  sync();
})();
