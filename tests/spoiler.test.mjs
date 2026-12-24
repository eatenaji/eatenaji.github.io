// Same checks as test_logic.cpp for the Arduino code. Run: node tests/spoiler.test.mjs path/to/drive_profile.csv
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Logic, Motion } from '../assets/js/spoiler-logic.js';
let n = 0; const check = (ok, what) => { assert.ok(ok, what); n++; console.log('PASS ', what); };
const run = (sec, f, dt = 1 / 30) => {
  const L = new Logic, M = new Motion, r = { a: [], changes: 0, rise: -1, full: -1, lower: -1, back: -1 }; let was = false, p = 0;
  for (let i = 0; i < Math.round(sec / dt); i++) {
    const t = i * dt, x = { speedKmh: 0, speedValid: true, decel: 0, decelValid: true, brakeOn: false }, hold = f(t, x), h = L.update(dt, x, hold), a = M.update(dt, h);
    if (i && h !== was) r.changes++;
    if (r.rise < 0 && a > 0 && !p) r.rise = t; if (r.full < 0 && a >= 16.4999 && p < 16.4999) r.full = t;
    if (r.lower < 0 && a < p) r.lower = t; if (r.lower >= 0 && r.back < 0 && !a && p > 0) r.back = t;
    was = h; p = a; r.a.push(a);
  }
  r.at = t => r.a[Math.min(r.a.length - 1, Math.floor(t / dt + 1e-6))]; return r;
};
const near = (a, b, e) => Math.abs(a - b) < e;
const stop = (v0, d, o = {}) => (t, x) => { x.speedKmh = t < 1 ? v0 : Math.max(0, v0 - d * 3.6 * (t - 1)); x.brakeOn = t >= 1; x.decel = t >= 1 && x.speedKmh > 0 ? d : 0; Object.assign(x, o); };
{
  const D = readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1).map(l => l.split(',').map(Number)), N = D.length;
  const r = run(D[N - 1][0] + 1 / 30, (t, x) => { const i = Math.min(N - 1, Math.round(t * 30)), a = D[Math.max(0, i - 1)], b = D[Math.min(N - 1, i + 1)]; x.speedKmh = Math.round(D[i][1] * 3.6); x.decel = -(b[1] - a[1]) / (b[0] - a[0]); x.brakeOn = t >= 15.5 && t < 21.5; });
  check(near(r.rise, 9.33, .05), 'drive: rises at 120 km/h'); check(near(r.full - r.rise, 1, .07), 'drive: up in 1.0 s'); check(r.lower > 18.2 && r.lower < 18.4, 'drive: lowers below 50 km/h');
  check(near(r.back - r.lower, 1.2, .07), 'drive: down in 1.2 s'); check(r.changes === 2, 'drive: one up, one down'); check(near(r.rise, 9.43, .15) && near(r.lower, 18.4, .15), 'drive: matches the videos');
}
check(run(60, (t, x) => { x.speedKmh = 112 + 10 * Math.sin(t * .8); }).changes === 1, 'hovering near 120 km/h: goes up once');
{ const r = run(8, stop(110, 7)); check(r.rise > 1.1 && r.rise < 1.3, 'hard stop: rises after 0.15 s'); check(r.at(2.5) > 16.4, 'hard stop: fully up'); check(near(r.lower, 1 + 60 / 25.2, .1), 'hard stop: lowers at 50 km/h'); }
check(run(6, stop(90, 7)).changes === 0, 'hard braking from 90 km/h: stays down');
check(near(run(20, stop(130, 2)).lower, 1 + 50 / 7.2, .1), 'gentle braking: lowers at 80 km/h');
{ const r = run(6, (t, x) => { x.speedKmh = t < 1 ? 110 : 110 - 25.2 * (Math.min(t, 2) - 1); x.brakeOn = t >= 1 && t < 2; x.decel = x.brakeOn ? 7 : 0; }); check(r.lower > 2 && r.lower < 2.1, 'brake released: lowers'); }
{ const r = run(6, (t, x) => { x.speedKmh = 130; x.speedValid = t < 3; }); check(r.at(2.9) > 16.4 && r.lower > 2.99 && r.lower < 3.1 && r.at(5) === 0, 'speed signal lost: lowers'); }
check(run(8, stop(110, 7, { decelValid: false })).changes === 0, 'accelerometer lost: braking rule off');
{ const r = run(5, t => t < 2); check(r.at(1.5) > 16.4 && r.at(4.5) === 0, 'parked: manual hold works'); }
check(run(3, (t, x) => { x.speedValid = false; return true; }).at(2.5) > 16.4, 'parked, no speed signal: manual hold works');
{ const r = run(4, t => t < .5); check(r.a.every((a, i) => a >= 0 && a <= 16.5 && (!i || Math.abs(a - r.a[i - 1]) * 30 < 30)), 'reversing mid-move stays smooth'); }
console.log(`ALL ${n} PASSED`);
