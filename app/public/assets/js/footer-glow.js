/* Native adaptation of the supplied Glow Footer, using GV Coaching's palette. */
(() => {
  'use strict';
  const footer = document.querySelector('[data-glow-footer]');
  if (!footer) return;
  const card = footer.querySelector('[data-glow-card]');
  const wordmark = footer.querySelector('[data-glow-wordmark]');
  const wrap = wordmark.parentElement;
  const button = footer.querySelector('[data-glow-pause]');
  const label = footer.querySelector('[data-glow-pause-label]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  let visible = false, paused = false, frame = 0, pointerFrame = 0, pointer = null;
  function fit() {
    // Measure the actual typeface so the complete name fits every card width.
    const text = wordmark.querySelector('.gv-glow__wordmark-base');
    const range = document.createRange();
    range.selectNodeContents(text);
    const current = parseFloat(getComputedStyle(wordmark).fontSize);
    const measured = range.getBoundingClientRect().width;
    if (measured) wordmark.style.fontSize = (current * wrap.clientWidth / measured * .995).toFixed(2) + 'px';
  }
  function render() {
    frame = 0;
    if (reduced.matches) { footer.style.setProperty('--gf-enter',1); footer.style.setProperty('--gf-wm-enter',1); return; }
    const height = innerHeight;
    footer.style.setProperty('--gf-enter', clamp((height - footer.getBoundingClientRect().top) / (height * .7)).toFixed(4));
    footer.style.setProperty('--gf-wm-enter', clamp((height - wrap.getBoundingClientRect().top) / Math.max(1,wrap.offsetHeight * .6)).toFixed(4));
  }
  function requestRender() { if (!frame) frame = requestAnimationFrame(render); }
  function sync() {
    footer.style.setProperty('--gf-play', visible && !paused && !reduced.matches && !document.hidden ? 'running' : 'paused');
    button.disabled = reduced.matches;
    button.setAttribute('aria-pressed', String(paused));
    button.setAttribute('aria-label', paused ? 'Footer-Animation fortsetzen' : 'Footer-Animation pausieren');
    label.textContent = reduced.matches ? 'Bewegung reduziert' : paused ? 'Animation fortsetzen' : 'Animation pausieren';
    button.querySelector('path').setAttribute('d', paused ? 'M7 4l9 6-9 6Z' : 'M7 5v10M13 5v10');
    if (paused || reduced.matches) { pointer = null; card.removeAttribute('data-hover'); }
    requestRender();
  }
  function flushPointer() {
    pointerFrame = 0;
    if (!pointer) return;
    const bounds = card.getBoundingClientRect(), wm = wordmark.getBoundingClientRect();
    const scale = card.offsetWidth / bounds.width;
    card.style.setProperty('--gf-x', ((pointer.x - bounds.left) * scale).toFixed(1) + 'px');
    card.style.setProperty('--gf-y', ((pointer.y - bounds.top) * scale).toFixed(1) + 'px');
    wordmark.style.setProperty('--gf-mx', ((pointer.x - wm.left) * scale).toFixed(1) + 'px');
    wordmark.style.setProperty('--gf-my', ((pointer.y - wm.top) * scale).toFixed(1) + 'px');
    card.setAttribute('data-hover','true');
  }
  card.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || paused || reduced.matches) return;
    pointer = { x:event.clientX, y:event.clientY };
    if (!pointerFrame) pointerFrame = requestAnimationFrame(flushPointer);
  });
  card.addEventListener('pointerleave', () => { pointer = null; card.removeAttribute('data-hover'); });
  button.addEventListener('click', () => { paused = !paused; sync(); });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('scroll', requestRender, { passive:true });
  window.addEventListener('resize', () => { fit(); requestRender(); }, { passive:true });
  window.addEventListener('pageshow', requestRender);
  window.addEventListener('load', requestRender, { once:true });
  document.fonts?.ready.then(() => { fit(); requestRender(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { fit(); requestRender(); }).observe(wrap);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold:0 }).observe(footer);
  else visible = true;
  fit(); sync();
})();
