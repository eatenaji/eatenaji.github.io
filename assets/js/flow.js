// Moving air from the CFD results. Data: velocity on a 336 x 88 grid of 25 mm squares, two signed bytes each, 80 = the car's speed.
// Made by ~/GiuliaAero3D/reporting/portfolio/flowfield.py and flowfield_web.py
const NX = 336, NZ = 88, KMH = 120, SLOW = 16, TRAIL = 12;
const COLORS = ['#D9503C', '#2F5F86', '#3F86B8', '#74B2D9', '#B4DAF0', '#FFFFFF', '#F2B441']; // backward, slow to fast, visitor's smoke

export async function start(box, calm) {
  const load = async n => {
    const [bin, img] = await Promise.all([
      fetch(`assets/data/flow-${n}.bin`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }),
      new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `assets/data/flow-${n}.png`; })]);
    return { v: new Int8Array(bin), img };
  };
  const cars = { stock: await load('stock'), tail: await load('tail') };
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), speed = box.querySelector('[data-speed]'), lift = box.querySelector('[data-lift]');
  let car = cars.tail, W, H, s, x0, cols, parts = [], paused = calm, seen = false, last = 0, mouse = null, raf = 0;

  // Air speed at a grid position, blended between the four nearest points. Fills V, false inside the car or off the grid.
  const V = [0, 0];
  const at = (x, y) => {
    const c = x - .5, r = y - .5, i = Math.floor(c), j = Math.floor(r);
    if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return false;
    const k = 2 * (Math.floor(y) * NX + Math.floor(x)), v = car.v;
    if (!v[k] && !v[k + 1]) return false;
    const a = c - i, b = r - j, p = 2 * (j * NX + i), q = p + 2 * NX;
    for (const m of [0, 1]) V[m] = ((v[p + m] * (1 - a) + v[p + 2 + m] * a) * (1 - b) + (v[q + m] * (1 - a) + v[q + 2 + m] * a) * b) / 80;
    return true;
  };
  const born = (p = {}, smoke, first) => {
    if (smoke) { p.x = mouse.x + Math.random() * 1.5 - .75; p.y = mouse.y + Math.random() * 1.5 - .75; }
    else {
      const r = Math.random(); // new air comes in at the front, with some placed behind the car where little else gets in
      if (!first && r < .3) p.x = x0 + 1 + Math.random() * 12; else p.x = x0 + 1 + Math.random() * (cols - 2);
      p.y = 1 + Math.random() * (NZ - 2);
      if (r > .8) { p.x = 212 + Math.random() * 75; p.y = 42 + Math.random() * 40; }
    }
    p.smoke = smoke; p.life = (first ? .2 : 1) + Math.random() * 5; p.t = [p.x, p.y]; return p;
  };
  const step = (p, dt) => {
    p.life -= dt;
    if (p.life < 0 || p.x > x0 + cols || !at(p.x, p.y)) return false;
    const d = KMH / 3.6 / .025 / SLOW * dt;
    p.x += V[0] * d; p.y -= V[1] * d; p.c = V[0] < 0 ? 0 : 1 + Math.min(4, Math.floor(Math.hypot(...V) * 4)); 
    p.t.push(p.x, p.y); if (p.t.length > TRAIL * 2) p.t.splice(0, 2);
    return true;
  };
  const draw = () => {
    g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    COLORS.forEach((color, c) => {
      g.beginPath();
      for (const p of parts) if ((p.smoke ? 6 : p.c) === c && p.t.length > 2) {
        g.moveTo((p.t[0] - x0) * s, p.t[1] * s); for (let i = 2; i < p.t.length; i += 2) g.lineTo((p.t[i] - x0) * s, p.t[i + 1] * s);
      }
      g.strokeStyle = color; g.globalAlpha = c === 6 ? .9 : .75; g.lineWidth = (c === 6 ? 2 : 1.3) * (W / cv.clientWidth); g.stroke();
    });
    g.globalAlpha = 1; g.drawImage(car.img, -x0 * s, 0, NX * s, NZ * s);
  };
  const still = () => { for (const p of parts) { born(p); for (let i = 0; i < TRAIL; i++) step(p, .03); } draw(); }; // one picture, for people who turn motion off
  const tick = now => {
    raf = requestAnimationFrame(tick); const dt = Math.min(.034, (now - last) / 1000); last = now;
    if (mouse) for (let i = 0; i < 4; i++) parts.push(born({}, true));
    parts = parts.filter(p => step(p, dt) || (!p.smoke && born(p)));
    draw();
  };
  const run = () => { cancelAnimationFrame(raf); if (seen && !paused) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const size = () => {
    const w = cv.clientWidth, small = w < 700, dpr = Math.min(devicePixelRatio, 2);
    cols = small ? 176 : NX; x0 = small ? 112 : 0;                       // phones only show the rear half of the car
    cv.style.aspectRatio = `${cols} / ${NZ}`; W = cv.width = Math.round(w * dpr); H = cv.height = Math.round(W * NZ / cols); s = W / cols;
    parts = Array.from({ length: small ? 420 : 1300 }, () => born({}, false, true));
    paused ? still() : parts.forEach(p => { for (let i = 0; i < 5; i++) step(p, .03); }); 
  };
  let was = 0; new ResizeObserver(() => { if (cv.clientWidth !== was) { was = cv.clientWidth; size(); } }).observe(cv);
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; run(); }).observe(cv);

  const point = e => {
    const b = cv.getBoundingClientRect(); mouse = { x: x0 + (e.clientX - b.left) / b.width * cols, y: (e.clientY - b.top) / b.height * NZ };
    speed.textContent = at(mouse.x, mouse.y) ? `${Math.round(Math.hypot(...V) * KMH)} km/h${V[0] < 0 ? ', moving backward' : ''}` : 'Inside the car';
  };
  cv.addEventListener('pointermove', point); cv.addEventListener('pointerdown', point);
  for (const e of ['pointerleave', 'pointercancel']) cv.addEventListener(e, () => { mouse = null; });

  const shown = { n: +lift.textContent };
  box.querySelector('.controls').hidden = false;
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.car) {
      car = cars[b.dataset.car]; for (const o of box.querySelectorAll('[data-car]')) o.setAttribute('aria-pressed', o === b);
      if (window.gsap && !calm) gsap.to(shown, { n: +b.dataset.newtons, duration: 1.1, ease: 'power2.out', overwrite: true, onUpdate: () => { lift.textContent = Math.round(shown.n); } });
      else lift.textContent = b.dataset.newtons;
      if (paused) still();
    } else { paused = !paused; b.textContent = paused ? 'Play' : 'Pause'; run(); }
  });
  if (calm) box.querySelector('[data-pause]').textContent = 'Play';
}
