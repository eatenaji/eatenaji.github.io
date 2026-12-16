const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Bar charts: show the detail line for the bar being pointed at, focused or tapped
for (const fig of $$('.bars')) {
  const out = $('.detail', fig);
  for (const li of $$('li', fig)) for (const e of ['pointerenter', 'focus', 'click'])
    li.addEventListener(e, () => { out.textContent = li.dataset.detail; out.removeAttribute('data-hint'); });
}

// Before and after slider
const cmp = $('.compare');
if (cmp) $('input', cmp).addEventListener('input', e => cmp.style.setProperty('--x', e.target.value + '%'));

// Rear width chart, drawn from the table beside it so there is one copy of the numbers
const box = $('#width');
if (box) {
  const rows = $$('#widthtable tr').slice(1).map(r => $$('td', r).map(d => +d.textContent));
  const X = v => 44 + (v - 1400) / 800 * 440, Y = v => 14 + (2000 - v) / 500 * 190;
  const line = k => rows.map(r => `${X(r[0])},${Y(r[k])}`).join(' ');
  box.innerHTML = `<svg viewBox="0 0 490 250" role="img" aria-label="The widebody kit is about 155 mm wider than stock for most of the rear. The redesign follows the stock line.">
    ${[1500, 1750, 2000].map(v => `<line x1="44" x2="484" y1="${Y(v)}" y2="${Y(v)}" stroke="#BFC3C3"/><text x="36" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('')}
    <polyline points="${line(1)}" fill="none" stroke="#5B6B75" stroke-width="2.5"/><polyline points="${line(2)}" fill="none" stroke="#B92B1A" stroke-width="2.5"/>
    <text class="l" x="330" y="${Y(1945)}">Widebody kit</text><text class="l" x="60" y="${Y(1715)}">Stock car and redesign</text>
    <text x="44" y="228">1400</text><text x="484" y="228" text-anchor="end">2200 mm back</text>
    <g visibility="hidden"><line y1="14" y2="204" stroke="#16191B"/><circle r="5" fill="#5B6B75" stroke="#fff" stroke-width="2"/><circle r="5" fill="#B92B1A" stroke="#fff" stroke-width="2"/></g></svg><div class="tip" hidden></div>`;
  const svg = $('svg', box), g = $('g', svg), tip = $('.tip', box);
  svg.addEventListener('pointermove', e => {
    const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 490;
    const r = rows.reduce((a, c) => Math.abs(X(c[0]) - x) < Math.abs(X(a[0]) - x) ? c : a);
    g.setAttribute('visibility', 'visible'); $('line', g).setAttribute('x1', X(r[0])); $('line', g).setAttribute('x2', X(r[0]));
    $$('circle', g).forEach((c, i) => { c.setAttribute('cx', X(r[0])); c.setAttribute('cy', Y(r[i + 1])); });
    tip.hidden = false; tip.textContent = `${r[0]} mm back: kit ${r[1]}, stock ${r[2]}`;
    tip.style.left = Math.max(0, Math.min(b.width - tip.offsetWidth, X(r[0]) / 490 * b.width - tip.offsetWidth / 2)) + 'px'; tip.style.top = Y(1500) / 250 * b.height - tip.offsetHeight - 6 + 'px';
  });
  svg.addEventListener('pointerleave', () => { g.setAttribute('visibility', 'hidden'); tip.hidden = true; });
}

// Dots with a data-tip show it when pointed at, focused or tapped
for (const dot of $$('[data-tip]')) {
  const plot = dot.closest('.plot'), tip = $('.tip', plot);
  const show = () => {
    const p = plot.getBoundingClientRect(), d = dot.getBoundingClientRect(); tip.hidden = false; tip.textContent = dot.dataset.tip;
    tip.style.left = Math.max(0, Math.min(p.width - tip.offsetWidth, d.left - p.left + d.width / 2 - tip.offsetWidth / 2)) + 'px';
    tip.style.top = d.top - p.top - tip.offsetHeight - 8 + 'px';
  };
  for (const e of ['pointerenter', 'focus', 'click']) dot.addEventListener(e, show);
  for (const e of ['pointerleave', 'blur']) dot.addEventListener(e, () => { tip.hidden = true; });
}

// Blocks below the screen fade and slide in as they scroll into view, one after another when several arrive together
if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const unit = '.project, figure, .prose, .compare, .rows > div, .skills li, tbody tr, h2, h3, p, img';
  const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
    io.unobserve(e.target); e.target.style.setProperty('--d', Math.min(i, 5) * .08 + 's'); e.target.classList.remove('wait');
  }), { rootMargin: '0px 0px -8% 0px' });
  for (const el of $$(unit)) if (!el.closest('.viewer') && !el.parentElement.closest(unit) && el.getBoundingClientRect().top > innerHeight) {
    el.classList.add('reveal', 'wait'); io.observe(el);
  }
}

// 3D tail, loaded only when it is about to scroll into view
const view = $('#tail3d');
if (view) new IntersectionObserver((es, io) => {
  if (!es.some(e => e.isIntersecting)) return;
  io.disconnect();
  import('./tail3d.js').then(m => m.start(view)).catch(err => {
    console.error(err); $('.status', view).textContent = "The 3D view didn't load in this browser. The pictures below show the same parts.";
  });
}, { rootMargin: '300px' }).observe(view);
