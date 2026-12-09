/* SAR Labs "How we work" as the founder's project dashboard (r1, PROPOSED 2026-12-03; Diaa chose this concept).
   Scroll drives the project: each stage becomes current, gets approved, ticks done, and its documents arrive. */
(() => {
  const sec = document.getElementById('how'); if (!sec) return;
  const pin = sec.querySelector('.pin4'), board = sec.querySelector('.board');
  const tasks = Array.from(sec.querySelectorAll('.task')), descs = Array.from(sec.querySelectorAll('.dd'));
  const files = Array.from(sec.querySelectorAll('.file')), pctEl = sec.querySelector('.pct b'), chip = sec.querySelector('.chip'), bar = sec.querySelector('.bbar');
  const nameEls = Array.from(sec.querySelectorAll('.bname, .mini .mn'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = tasks.length;
  let last = '';
  function render(p) {
    const f = Math.min(N - 0.0001, p * N), cur = Math.floor(f), t = f - cur;   // stage + how far into it
    const ok = t > 0.62, released = cur === N - 1 && ok;
    const key = cur + ':' + ok; 
    if (key !== last) {
      last = key;
      tasks.forEach((el, k) => { el.classList.toggle('done', k < cur || (k === cur && released)); el.classList.toggle('cur', k === cur); el.classList.toggle('ok', k === cur && ok);
        el.querySelector('.tst').textContent = k < cur ? 'Approved' : k === cur ? (ok ? (k === N - 1 ? 'Released' : 'Approved') : 'In progress') : 'Next';
        el.querySelector('.trow').setAttribute('aria-current', k === cur ? 'step' : 'false'); });
      descs.forEach((d, k) => d.classList.toggle('on', k === cur));
      files.forEach(el => { const a = +el.dataset.at; el.classList.toggle('got', a < cur || (a === cur && ok)); });
      board.classList.toggle('released', released); chip.textContent = released ? 'Released' : 'In progress';
      if (ok) { const a = tasks[cur].querySelector('.appr'); a.textContent = cur === N - 1 ? 'Released ✓' : 'Approved ✓'; }
      tasks.forEach((el, k) => { if (!(k === cur && ok)) el.querySelector('.appr').textContent = k === N - 1 ? 'Release' : 'Approve'; });
    }
    const pc = Math.min(1, (cur + (ok ? 1 : t / 0.62 * 0.9)) / N);
    bar.style.setProperty('--pc', pc.toFixed(3)); pctEl.textContent = Math.round(pc * 100);
  }
  function progress() { const r = pin.getBoundingClientRect(), len = r.height - innerHeight; return Math.max(0, Math.min(1, -r.top / Math.max(1, len))); }
  let raf = 0;
  const onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(reduce ? 1 : progress()); }); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); render(reduce ? 1 : progress());
  // a stage row takes you to that stage
  tasks.forEach((el, k) => el.querySelector('.trow').addEventListener('click', () => {
    const r = pin.getBoundingClientRect(), len = r.height - innerHeight;
    scrollTo({ top: scrollY + r.top + ((k + 0.35) / N) * len, behavior: reduce ? 'auto' : 'smooth' });
  }));
  // the brand typed in the hero is the project's name
  const bn = document.getElementById('bn');
  const setName = () => { const v = (bn && bn.value.trim()) || 'Your brand'; nameEls.forEach(e => { e.textContent = v; }); };
  if (bn) bn.addEventListener('input', setName); setName();
})();
