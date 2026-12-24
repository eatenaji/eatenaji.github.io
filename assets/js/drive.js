// Drive the spoiler controller: hold a pedal and watch the panel react
import { Logic, Motion, C } from './spoiler-logic.js';

export function start(box) {
  const $ = s => box.querySelector(s), up = $('.up'), cv = $('canvas'), g = cv.getContext('2d'), signal = $('[data-signal]'), demoBtn = $('[data-demo]');
  let logic = new Logic(), motion = new Motion(), v = 0, pedal = null, demo = 0, hist = [], acc = 0, last = 0, raf = 0, seen = false, said = '';
  const DT = 1 / 30, SPAN = 20 / DT;

  const step = () => {
    if (demo) { // speed up to 130 km/h, hold it, then brake hard
      demo += DT; const t = demo;
      pedal = v >= 130 && t < 100 ? (demo = 100, 'hold') : t >= 102 && t < 200 ? (v > 0 ? 'hard' : (demo = 200, null)) : t >= 201 ? (stop(), null) : pedal === 'hold' || pedal === 'hard' ? pedal : t < 100 ? 'gas' : pedal;
    }
    // Simplified car: weaker acceleration as speed rises, and fixed braking
    const a = { gas: 6 * (1 - v / 260), hold: 0, soft: -2.5, hard: -8 }[pedal] ?? -.5;
    const before = v; v = Math.max(0, Math.min(200, v + a * 3.6 * DT));
    const brake = pedal === 'soft' || pedal === 'hard';
    const high = logic.update(DT, { speedKmh: Math.round(v), speedValid: signal.checked, decel: (before - v) / 3.6 / DT, decelValid: true, brakeOn: brake });
    hist.push([v, motion.update(DT, high)]); if (hist.length > SPAN) hist.shift();
  };
  const stop = () => { demo = 0; pedal = null; demoBtn.textContent = 'Play a demo drive'; };
  const why = () => !signal.checked ? 'The speed signal is lost, so the spoiler goes down to be safe.'
    : logic.brakeRule ? 'Up because of hard braking. It stays up until 50 km/h or until the brake is released.'
    : logic.speedRule ? 'Up because the car reached 120 km/h. It stays up until the car is below 80 km/h.'
    : motion.angle > 0 ? 'Going down.'
    : pedal === 'hard' && v > 0 && v <= C.vBrakeMin ? 'Down. Hard braking only raises it above 95 km/h.' : 'Down. It goes up at 120 km/h, or with hard braking above 95 km/h.';
  const draw = () => {
    const a = motion.angle; up.style.opacity = a / C.upDeg;
    $('[data-v]').textContent = Math.round(v); $('[data-a]').textContent = a.toFixed(1);
    if (said !== (said = why())) $('[data-why]').textContent = said;
    const k = cv.width / cv.clientWidth, W = cv.clientWidth, H = cv.clientHeight, L = 40, X = i => L + (W - L) * (i + SPAN - hist.length) / SPAN, Y = s => H - 10 - s / 200 * (H - 22);
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.font = '14px Amethysta, serif'; g.textAlign = 'right';
    for (const [s, name] of [[120, 'up at 120'], [80, 'down below 80']]) {
      g.strokeStyle = '#4A555B'; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(L, Y(s)); g.lineTo(W, Y(s)); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#B4BCC0'; g.fillText(s, L - 8, Y(s) + 5);
    }
    g.fillText('0', L - 8, Y(0) + 4);
    g.beginPath(); hist.forEach((h, i) => g.lineTo(X(i), Y(h[1] / C.upDeg * 60))); g.lineTo(X(hist.length - 1), Y(0)); g.lineTo(X(0), Y(0)); g.fillStyle = 'rgba(228,96,78,.45)'; g.fill();
    g.beginPath(); hist.forEach((h, i) => g.lineTo(X(i), Y(h[0]))); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke(); g.lineWidth = 1;
  };
  const tick = now => { raf = requestAnimationFrame(tick); acc = Math.min(.25, acc + (now - last) / 1000); last = now; while (acc >= DT) { step(); acc -= DT; } draw(); };

  for (const b of box.querySelectorAll('[data-pedal]')) {
    const on = e => { if (e.type === 'keydown' && ![' ', 'Enter'].includes(e.key)) return; e.preventDefault(); b.focus(); stop(); pedal = b.dataset.pedal; b.classList.add('on'); if (e.pointerId) b.setPointerCapture(e.pointerId); };
    const off = () => { if (!demo && pedal === b.dataset.pedal) pedal = null; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('keydown', on); b.addEventListener('contextmenu', e => e.preventDefault());
    for (const e of ['pointerup', 'pointercancel', 'keyup', 'blur']) b.addEventListener(e, off);
  }
  demoBtn.addEventListener('click', () => {
    if (demo) return stop();
    logic = new Logic(); motion = new Motion(); v = 0; hist = []; signal.checked = true; pedal = 'gas'; demo = DT; demoBtn.textContent = 'Stop the demo';
  });
  new ResizeObserver(() => { cv.width = cv.clientWidth * Math.min(devicePixelRatio, 2); cv.height = cv.clientHeight * Math.min(devicePixelRatio, 2); draw(); }).observe(cv);
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; cancelAnimationFrame(raf); if (seen) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(box);
  $('.pedals').hidden = false; draw();
}
