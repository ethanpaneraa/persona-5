// Progress and filters for the confidant pages. Saved on this device only.
(() => {
  const KEY = 'p5r-confidants';
  let S = {};
  try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const $ = (id) => document.getElementById(id);

  const go = $('go');
  if (go) {
    const here = go.value;
    go.addEventListener('change', () => { if (go.value) location.href = go.value; });
    addEventListener('pageshow', () => { go.value = here; });
  }

  // Confidant page: finished ranks fold away.
  document.querySelectorAll('[data-done]').forEach((box) => {
    const rank = box.closest('details');
    const show = () => { rank.classList.toggle('fin', box.checked); rank.open = !box.checked; };
    box.checked = !!S[box.dataset.done];
    if (box.checked) show();
    box.addEventListener('change', () => {
      if (box.checked) S[box.dataset.done] = 1; else delete S[box.dataset.done];
      save(); show();
      if (box.checked) { const s = rank.querySelector('summary'); s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'nearest' }); }
    });
  });

  const openHash = () => { const d = location.hash && $(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } };
  addEventListener('hashchange', openHash); openHash();

  const only = $('only');
  if (only) {
    const show = () => document.body.classList.toggle('only-key', only.checked);
    only.checked = !!S.only; show();
    only.addEventListener('change', () => { S.only = only.checked ? 1 : 0; save(); show(); });
  }

  // Overview: progress bars and the "who is free" filter.
  document.querySelectorAll('.cards a[data-id]').forEach((a) => {
    const n = Object.keys(S).filter((k) => k.startsWith(a.dataset.id + '/')).length;
    a.querySelector('i').style.width = Math.min(100, n / a.dataset.total * 100) + '%';
  });
  const form = $('free');
  if (form) {
    const run = () => {
      const day = $('day').value, time = $('time').value, rain = $('rain').checked, on = day || time || rain;
      let n = 0;
      document.querySelectorAll('.cards li').forEach((li) => {
        const d = li.dataset;
        const ok = !on || (d.days && (!day || d.days[day] === '1') && (!time || d.time === time) && (!rain || d.rain === '1'));
        li.hidden = !ok; n += ok ? 1 : 0;
      });
      $('count').textContent = on ? `${n} ${n === 1 ? 'confidant is' : 'confidants are'} free. Story, invitation and Velvet Room confidants are hidden.` : '';
    };
    form.addEventListener('change', run); form.addEventListener('submit', (e) => e.preventDefault()); run();
  }
})();
