import * as THREE from 'three';
import { OrbitControls } from './three/OrbitControls.js';
import { GLTFLoader } from './three/GLTFLoader.js';

export async function start(box, story) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const { scene: tail } = await new GLTFLoader().loadAsync(box.dataset.model);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 30);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x39434a, 2.2));
  for (const [x, y, z, i] of [[2, 4, -3, 2.6], [-4, 2, -1, 1.1], [0, 1, 5, .8]]) { const l = new THREE.DirectionalLight(0xffffff, i); l.position.set(x, y, z); scene.add(l); }

  const mid = new THREE.Box3().setFromObject(tail).getCenter(new THREE.Vector3());
  tail.position.sub(mid); const turn = new THREE.Group(); turn.add(tail); scene.add(turn);
  // How far each part moves when pulled apart, in meters (x is left, y up, z forward)
  const away = { Tail_Lid: [0, .16, -.12], Quarter_L: [.1, 0, .05], Quarter_R: [-.1, 0, .05], Filler_Cap_Outer: [.24, .03, .05] };
  const parts = [];
  for (const [name, d] of Object.entries(away)) {
    const o = tail.getObjectByName(name);
    parts.push([o, o.position.clone(), new THREE.Vector3(...d)]);
    o.traverse(m => { if (m.isMesh) { m.material = new THREE.MeshStandardMaterial({ color: name.startsWith('Filler') ? 0xc9503f : 0xa3abb0, roughness: .42, metalness: .12, side: THREE.DoubleSide }); } });
  }

  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.enablePan = false; ctl.enableZoom = false; ctl.minDistance = 1.2; ctl.maxDistance = 9;
  const touch = matchMedia('(pointer:coarse)').matches;
  if (touch) { ctl.enableZoom = true; renderer.domElement.style.touchAction = 'pan-y'; } // one finger up or down still scrolls the page
  const draw = () => renderer.render(scene, cam);
  ctl.addEventListener('change', draw);

  const el = renderer.domElement;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', '3D model of the tail. Use the arrow keys to turn it.');
  box.append(el); box.querySelector('.status').remove();

  const dist = () => 3.2 * Math.max(1, 1.4 / cam.aspect);
  const views = { start: [.95, .55, -1.2], rear: [0, .18, -1], side: [1, .12, 0], top: [0, 1, -.02] };
  const look = v => {
    const to = new THREE.Spherical().setFromVector3(new THREE.Vector3(...views[v]).setLength(dist()));
    const put = s => { cam.position.setFromSpherical(s); ctl.update(); draw(); };
    if (v === 'start' || !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return put(to);
    const s = new THREE.Spherical().setFromVector3(cam.position);
    const d = to.theta + turn.rotation.y - s.theta; to.theta = s.theta + Math.atan2(Math.sin(d), Math.cos(d)); // follow the turned model, the short way around
    gsap.to(s, { theta: to.theta, phi: to.phi, radius: to.radius, duration: .9, ease: 'power3.inOut', onUpdate: () => put(s) });
  };
  const size = () => { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); };
  const move = (az, pol, zoom = 1) => { const s = new THREE.Spherical().setFromVector3(cam.position); s.theta += az; s.phi = Math.min(3, Math.max(.05, s.phi + pol)); s.radius = Math.min(9, Math.max(1.2, s.radius * zoom)); cam.position.setFromSpherical(s); ctl.update(); draw(); };

  size(); look('start'); new ResizeObserver(size).observe(box);
  el.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (k) { e.preventDefault(); move(...k); } });

  const panel = box.parentElement.querySelector('.controls'); panel.hidden = false;
  panel.addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.view) look(b.dataset.view); if (b?.dataset.zoom) move(0, 0, +b.dataset.zoom); });
  const slider = panel.querySelector('[data-explode]');
  const spread = () => { for (const [o, p, d] of parts) o.position.copy(p).addScaledVector(d, slider.value / 100); draw(); };
  slider.addEventListener('input', spread); spread();

  // Scrolling past the model turns it and takes it apart. Dragging, the buttons and the slider still work.
  if (!story) return;
  const steps = box.querySelector('.steps'), items = [...steps.children], s = { apart: 0, turn: 0 }; steps.hidden = false; box.append(steps);
  gsap.timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: { trigger: story, start: 'top top', end: 'bottom bottom', scrub: .6,
    onUpdate: t => { const n = Math.min(items.length - 1, Math.floor(t.progress * items.length)); items.forEach((li, i) => li.classList.toggle('on', i === n)); } },
    onUpdate: () => { slider.value = s.apart; turn.rotation.y = s.turn; spread(); } })
    .to(s, { apart: 100, turn: -.7, duration: 2 }).to(s, { turn: .6, duration: 2 });
  items[0].classList.add('on'); ScrollTrigger.refresh();
}
