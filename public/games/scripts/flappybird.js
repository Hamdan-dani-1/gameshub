
(() => {
'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- constants ---------- */
const FLOOR = -6.5, CEIL = 8, BX = 0, SPAWN = 32;
const PW = 1.15, CAPW = 1.4, HALFW = 1.25, BR = 0.42;
const GRAV = 28, FLAP = 9.6, TERM = -17;

/* ---------- state ---------- */
let state = 'ready', score = 0, level = 1, best = 0;
let speed = 7, time = 0, by = 1.5, vy = 0, deadTime = 0, shake = 0;
let wingT = 0, flapBoost = 0, lastC = 0.8, muted = false;
const gust = { t: 0, next: 6, dir: 1 };
const pipes = [];
try { best = +localStorage.getItem('flappy3d_best') || 0; } catch {}

/* ---------- renderer / scene ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const PAL = [
  { sky: 0x7ec8ff, hemi: 0.85, dir: 0.85, sun: 0xfff3a0, cloud: 0xffffff },
  { sky: 0xff9f6e, hemi: 0.7,  dir: 0.7,  sun: 0xff6a2a, cloud: 0xffd0b0 },
  { sky: 0x0d1431, hemi: 0.38, dir: 0.35, sun: 0xe6eeff, cloud: 0x3b4a78 },
  { sky: 0xf3a6c8, hemi: 0.75, dir: 0.75, sun: 0xffd08a, cloud: 0xffe4ee }
];
const scene = new THREE.Scene();
const skyCol = new THREE.Color(PAL[0].sky);
scene.background = skyCol;
scene.fog = new THREE.Fog(PAL[0].sky, 45, 150);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);

const hemi = new THREE.HemisphereLight(0xffffff, 0x6a8f4a, 0.85);
scene.add(hemi);
const sunL = new THREE.DirectionalLight(0xffffff, 0.85);
sunL.position.set(18, 24, 14);
sunL.target.position.set(8, 0, 0);
sunL.castShadow = true;
sunL.shadow.mapSize.set(1024, 1024);
Object.assign(sunL.shadow.camera, { left: -35, right: 35, top: 25, bottom: -25, near: 1, far: 90 });
sunL.shadow.bias = -0.0008;
scene.add(sunL, sunL.target);

/* ---------- textures ---------- */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  return t;
}
const pipeTex = canvasTex(64, 4, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#8af06a'); g.addColorStop(.2, '#52c13f'); g.addColorStop(.5, '#236b28');
  g.addColorStop(.8, '#52c13f'); g.addColorStop(1, '#8af06a');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const groundTex = canvasTex(128, 128, (x, w, h) => {
  x.fillStyle = '#8be05a'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#74cc47';
  for (let s = -128; s <= 256; s += 64) {
    x.beginPath(); x.moveTo(s, 0); x.lineTo(s + 32, 0); x.lineTo(s + 32 - 128, h); x.lineTo(s - 128, h); x.closePath(); x.fill();
  }
});
groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
groundTex.repeat.set(26, 8);

/* ---------- world: ground, hills, clouds, sun, stars ---------- */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 80), new THREE.MeshLambertMaterial({ map: groundTex }));
ground.rotation.x = -Math.PI / 2; ground.position.set(40, FLOOR, -10); ground.receiveShadow = true;
scene.add(ground);
const dirt = new THREE.Mesh(new THREE.BoxGeometry(260, 6, 80), new THREE.MeshLambertMaterial({ color: 0xc58b4a }));
dirt.position.set(40, FLOOR - 3.02, -10); scene.add(dirt);

const hillMats = [new THREE.MeshLambertMaterial({ color: 0x4fae56, flatShading: true }), new THREE.MeshLambertMaterial({ color: 0x6cc27a, flatShading: true })];
function makeHills(z, rMin, rMax, step, count, matIdx) {
  const arr = [];
  for (let i = 0; i < count; i++) {
    const r = rand(rMin, rMax);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), hillMats[matIdx]);
    m.scale.y = 0.7; m.position.set(-70 + i * step + rand(-6, 6), FLOOR - r * 0.15, z);
    scene.add(m); arr.push(m);
  }
  return { arr, total: step * count };
}
const hillsNear = makeHills(-45, 12, 20, 36, 10, 0);
const hillsFar = makeHills(-85, 26, 40, 70, 7, 1);

const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
const clouds = [];
for (let i = 0; i < 16; i++) {
  const g = new THREE.Group();
  const n = 3 + (Math.random() * 3 | 0);
  for (let k = 0; k < n; k++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(rand(1.2, 2.2), 10, 8), cloudMat);
    s.position.set(k * 1.7 - n * 0.8, rand(-.3, .5), rand(-.5, .5)); s.scale.y = 0.65; g.add(s);
  }
  g.position.set(rand(-40, 130), rand(4, 16), rand(-14, -45));
  g.userData.v = rand(0.15, 0.4);
  scene.add(g); clouds.push(g);
}
const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff3a0, fog: false });
const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), sunMat);
sunMesh.position.set(30, 14, -110); scene.add(sunMesh);

const starPos = new Float32Array(350 * 3);
for (let i = 0; i < 350; i++) { starPos[i * 3] = rand(-80, 120); starPos[i * 3 + 1] = rand(4, 50); starPos[i * 3 + 2] = -100; }
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, transparent: true, opacity: 0, fog: false, depthWrite: false });
scene.add(new THREE.Points(starGeo, starMat));

/* ---------- bird ---------- */
const bird = new THREE.Group();
function part(geo, color, pos, scl) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0 }));
  if (pos) m.position.set(...pos); if (scl) m.scale.set(...scl);
  m.castShadow = true; return m;
}
const sph = new THREE.SphereGeometry(1, 24, 16);
bird.add(part(sph, 0xffd23f, [0, 0, 0], [0.62, 0.55, 0.52]));
bird.add(part(sph, 0xfff1b0, [0.06, -0.2, 0], [0.4, 0.3, 0.44]));
[1, -1].forEach(s => {
  bird.add(part(sph, 0xffffff, [0.34, 0.22, 0.36 * s], [0.2, 0.22, 0.14]));
  bird.add(part(sph, 0x111111, [0.43, 0.22, 0.45 * s], [0.09, 0.1, 0.06]));
});
const beak = part(new THREE.ConeGeometry(0.2, 0.5, 14), 0xff7a1a, [0.7, -0.06, 0]);
beak.rotation.z = -Math.PI / 2; bird.add(beak);
const tail = part(new THREE.ConeGeometry(0.22, 0.5, 4), 0xff5a36, [-0.7, 0.12, 0]);
tail.rotation.z = Math.PI / 2 + 0.3; bird.add(tail);
const crest = part(new THREE.ConeGeometry(0.1, 0.32, 8), 0xff5a36, [0.05, 0.58, 0]);
bird.add(crest);
const wings = [1, -1].map(s => {
  const pivot = new THREE.Group(); pivot.position.set(-0.1, 0.0, 0.5 * s);
  pivot.add(part(sph, 0xf5a623, [-0.28, 0, 0], [0.38, 0.1, 0.28]));
  bird.add(pivot); return pivot;
});
scene.add(bird);

/* ---------- pipes ---------- */
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, false);
const pipeMat = new THREE.MeshStandardMaterial({ map: pipeTex, roughness: 0.5 });
const ringGeo = new THREE.TorusGeometry(0.7, 0.14, 12, 28);
const ringMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xaa7a00, roughness: 0.3, metalness: 0.6 });

function pm() { const m = new THREE.Mesh(cylGeo, pipeMat); m.castShadow = m.receiveShadow = true; return m; }
function spawnPipe(x) {
  const gap = Math.max(3.4, 5.8 - score * 0.04);
  const useAmp = score >= 15 && Math.random() < Math.min(0.85, 0.3 + (score - 15) * 0.02);
  const amp = useAmp ? Math.min(2.4, 0.5 + (score - 15) * 0.06) : 0;
  const lo = FLOOR + 0.9 + gap / 2 + amp, hi = CEIL - 0.7 - gap / 2 - amp;
  const tb = Math.max(1.15, 2.1 - score * 0.012);
  const maxD = clamp(tb * 3.2, 1.6, 5);
  let c = lo > hi ? (lo + hi) / 2 : clamp(lastC + rand(-1, 1) * maxD, lo, hi);
  lastC = c;
  const g = new THREE.Group();
  const p = { g, bot: pm(), botCap: pm(), top: pm(), topCap: pm(), x, base: c, gapY: c, gap, amp,
    freq: 1.1 + Math.min(score * 0.01, 0.8), phase: rand(0, 6.28), t: 0, passed: false,
    space: speed * tb, ring: null, ringTaken: false };
  g.add(p.bot, p.botCap, p.top, p.topCap);
  if (score >= 3 && Math.random() < 0.3) {
    p.ring = new THREE.Mesh(ringGeo, ringMat); p.ring.castShadow = true; g.add(p.ring);
  }
  g.position.set(x, 0, 0);
  scene.add(g); pipes.push(p); layout(p);
}
function layout(p) {
  const lo = p.gapY - p.gap / 2, hi = p.gapY + p.gap / 2;
  const hb = lo - FLOOR;
  p.bot.scale.set(PW, hb, PW); p.bot.position.set(0, FLOOR + hb / 2, 0);
  p.botCap.scale.set(CAPW, 0.7, CAPW); p.botCap.position.set(0, lo - 0.35, 0);
  const ht = 40 - hi;
  p.top.scale.set(PW, ht, PW); p.top.position.set(0, hi + ht / 2, 0);
  p.topCap.scale.set(CAPW, 0.7, CAPW); p.topCap.position.set(0, hi + 0.35, 0);
  if (p.ring) p.ring.position.set(0, p.gapY, 0);
}
function clearPipes() { while (pipes.length) scene.remove(pipes.pop().g); }

/* ---------- particles ---------- */
const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
const parts = [];
for (let i = 0; i < 140; i++) {
  const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
  m.visible = false; scene.add(m);
  parts.push({ m, on: false, life: 0, max: 1, vx: 0, vy: 0, vz: 0, g: 0, size: 1 });
}
function burst(x, y, z, color, n, spd, life, grav, size) {
  for (let i = 0; i < n; i++) {
    const p = parts.find(q => !q.on); if (!p) return;
    p.on = true; p.life = p.max = life * rand(0.6, 1.2); p.g = grav; p.size = size;
    p.vx = rand(-1, 1) * spd; p.vy = rand(-1, 1) * spd; p.vz = rand(-1, 1) * spd;
    p.m.material.color.set(color); p.m.position.set(x, y, z); p.m.visible = true;
  }
}
function updateParts(dt) {
  for (const p of parts) {
    if (!p.on) continue;
    p.life -= dt;
    if (p.life <= 0) { p.on = false; p.m.visible = false; continue; }
    p.vy += p.g * dt;
    p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
    p.m.rotation.x += dt * 6; p.m.rotation.y += dt * 5;
    const s = (p.life / p.max) * p.size; p.m.scale.setScalar(Math.max(s, 0.01));
  }
}

/* ---------- audio ---------- */
let AC = null;
function initAudio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } if (AC && AC.state === 'suspended') AC.resume(); }
function snd(f1, f2, dur, type, vol) {
  if (!AC || muted) return;
  try {
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(f2, 30), t + dur);
    g.gain.setValueAtTime(vol || 0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur);
  } catch {}
}

/* ---------- UI helpers ---------- */
const scoreEl = $('score'), toastEl = $('toast');
function setScore() {
  scoreEl.textContent = score;
  scoreEl.classList.add('pop'); setTimeout(() => scoreEl.classList.remove('pop'), 100);
  const nl = Math.floor(score / 5) + 1;
  $('lvlBar').style.width = ((score % 5) / 5 * 100) + '%';
  if (nl !== level) {
    level = nl; $('lvlTxt').textContent = 'LEVEL ' + level;
    const NEW = { 4: 'MOVING PIPES!', 6: 'WIND GUSTS!', 9: 'SPEED RUSH!' };
    toast(NEW[level] || 'LEVEL ' + level + '!');
    snd(520, 1040, 0.25, 'triangle', 0.09);
  }
}
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
}
function setMuteBtn() { $('mute').innerHTML = muted ? '&#128263;' : '&#128266;'; }

/* ---------- game flow ---------- */
function reset() {
  clearPipes(); state = 'ready'; score = 0; level = 1; speed = 7; by = 1.5; vy = 0; lastC = 0.8; shake = 0;
  gust.t = 0; gust.next = 6;
  scoreEl.textContent = '0'; $('lvlTxt').textContent = 'LEVEL 1'; $('lvlBar').style.width = '0';
  $('hud').style.display = 'none'; $('over').classList.add('hidden'); $('start').classList.remove('hidden');
}
function start() {
  state = 'play'; score = 0; level = 1; speed = 7; lastC = 0.8;
  $('start').classList.add('hidden'); $('hud').style.display = 'block';
  spawnPipe(28); flap();
}
function flap() {
  vy = FLAP; flapBoost = 1;
  snd(420, 760, 0.12, 'square', 0.05);
  burst(bird.position.x - 0.5, by - 0.2, 0, 0xfff1b0, 4, 1.2, 0.5, -3, 1);
}
function die() {
  if (state !== 'play') return;
  state = 'dead'; deadTime = 0; shake = 0.7; vy = 5; speed = 0;
  $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
  burst(BX, by, 0, 0xffd23f, 26, 6, 1, -14, 1.6);
  burst(BX, by, 0, 0xffffff, 14, 5, 0.9, -12, 1.2);
  snd(300, 60, 0.45, 'sawtooth', 0.09);
  if (score > best) { best = score; try { localStorage.setItem('flappy3d_best', best); } catch {} }
}
function showOver() {
  $('fs').textContent = score; $('fb').textContent = best; $('fl').textContent = level;
  $('medal').textContent = score >= 50 ? '\u{1F48E}' : score >= 35 ? '\u{1F947}' : score >= 20 ? '\u{1F948}' : score >= 10 ? '\u{1F949}' : '';
  $('over').classList.remove('hidden'); $('hud').style.display = 'none';
}
function input(e) {
  if (e && e.preventDefault) e.preventDefault();
  initAudio();
  if (state === 'ready') start();
  else if (state === 'play') flap();
  else if (state === 'dead' && deadTime > 0.7) reset();
}
window.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { if (!e.repeat) input(e); else e.preventDefault(); }
  if (e.code === 'KeyM') { muted = !muted; setMuteBtn(); }
});
window.addEventListener('pointerdown', e => {
  if (e.target && e.target.id === 'mute') { initAudio(); muted = !muted; setMuteBtn(); return; }
  input(e);
});

/* ---------- main loop ---------- */
const tmpC = new THREE.Color();
function updateSky(dt) {
  const idx = Math.floor(score / 20) % 4, tg = PAL[idx], k = Math.min(1, dt * 0.8);
  skyCol.lerp(tmpC.set(tg.sky), k); scene.fog.color.copy(skyCol);
  hemi.intensity += (tg.hemi - hemi.intensity) * k;
  sunL.intensity += (tg.dir - sunL.intensity) * k;
  sunMat.color.lerp(tmpC.set(tg.sun), k);
  cloudMat.color.lerp(tmpC.set(tg.cloud), k);
  starMat.opacity += ((idx === 2 ? 1 : 0) - starMat.opacity) * k;
}

function update(dt) {
  time += dt;
  const play = state === 'play';

  if (play) {
    const target = Math.min(15, 7 + score * 0.12);
    speed += (target - speed) * Math.min(1, dt * 2);
  }
  const vis = state === 'ready' ? 3 : speed;

  /* bird physics */
  if (state === 'ready') {
    by = 1.5 + Math.sin(time * 4) * 0.25; vy = 0;
  } else {
    if (play && score >= 25) {
      if (gust.t > 0) {
        gust.t -= dt; vy += gust.dir * (11 + Math.min(score - 25, 40) * 0.1) * dt;
        burst(rand(-6, 10), by + rand(-4, 4), rand(-2, 3), 0xffffff, 1, 0.2, 0.5, gust.dir * 14, 1);
      } else {
        gust.next -= dt;
        if (gust.next <= 0) { gust.t = 1.4; gust.dir = Math.random() < 0.5 ? 1 : -1; gust.next = 5 + Math.random() * 5; toast(gust.dir > 0 ? 'UPDRAFT!' : 'DOWNDRAFT!'); }
      }
    }
    vy = Math.max(TERM, vy - GRAV * dt); by += vy * dt;
    if (by > CEIL) { by = CEIL; vy = Math.min(vy, 0); }
    if (by - 0.5 <= FLOOR) {
      by = FLOOR + 0.5;
      if (play) die();
      if (state === 'dead' && Math.abs(vy) > 3) { vy = -vy * 0.3; burst(BX, FLOOR, 0, 0xc58b4a, 6, 2, 0.6, -10, 1); } else if (state === 'dead') vy = 0;
    }
  }
  bird.position.set(BX, by, 0);
  const rz = state === 'dead' ? -1.4 : clamp(vy * 0.07, -1.1, 0.55);
  bird.rotation.z += (rz - bird.rotation.z) * Math.min(1, dt * (state === 'dead' ? 6 : 12));
  flapBoost = Math.max(0, flapBoost - dt * 3);
  wingT += dt * (state === 'dead' ? 0 : 9 + flapBoost * 16);
  const wa = state === 'dead' ? -0.9 : Math.sin(wingT) * 0.75;
  wings.forEach(w => w.rotation.z = wa);

  /* pipes */
  if (play) {
    const last = pipes[pipes.length - 1];
    if (!last || last.x <= SPAWN - last.space) spawnPipe(SPAWN);
  }
  for (let i = pipes.length - 1; i >= 0; i--) {
    const p = pipes[i];
    if (play) { p.x -= speed * dt; p.t += dt; }
    p.g.position.x = p.x;
    if (p.amp) p.gapY = p.base + p.amp * Math.sin(p.t * p.freq + p.phase);
    layout(p);
    if (p.ring) { p.ring.rotation.y += dt * 3; p.ring.visible = !p.ringTaken; }
    if (p.x < -28) { scene.remove(p.g); pipes.splice(i, 1); continue; }
    if (!play) continue;
    if (!p.passed && p.x + PW < BX - 0.5) { p.passed = true; score++; setScore(); snd(880, 1320, 0.1, 'square', 0.05); }
    if (Math.abs(p.x - BX) < HALFW + BR) {
      const lo = p.gapY - p.gap / 2, hi = p.gapY + p.gap / 2;
      if (by - BR < lo || by + BR > hi) { die(); }
    }
    if (p.ring && !p.ringTaken && state === 'play' && Math.abs(p.x - BX) < 1 && Math.abs(by - p.gapY) < 1.2) {
      p.ringTaken = true; score += 2; setScore(); snd(660, 1500, 0.25, 'triangle', 0.09);
      burst(BX, p.gapY, 0, 0xffd23f, 16, 4, 0.7, -4, 1.3);
    }
  }

  /* scrolling scenery */
  groundTex.offset.x += vis * dt / 10;
  [hillsNear, hillsFar].forEach((L, li) => L.arr.forEach(h => {
    h.position.x -= vis * dt * (li ? 0.05 : 0.12);
    if (h.position.x < -90) h.position.x += L.total;
  }));
  clouds.forEach(c => { c.position.x -= (vis * 0.2 + c.userData.v * 2) * dt; if (c.position.x < -55) c.position.x += 190; });

  /* state-specific */
  if (state === 'dead') { deadTime += dt; if (deadTime > 0.7 && $('over').classList.contains('hidden')) showOver(); }
  updateSky(dt); updateParts(dt);

  /* camera */
  shake = Math.max(0, shake - dt * 1.6);
  camera.position.set(1.5 + (Math.random() - .5) * shake, 0.9 + by * 0.1 + (Math.random() - .5) * shake, 17);
  camera.lookAt(5, 0.6 + by * 0.15, 0);
}

function resize() {
  const w = innerWidth, h = innerHeight, a = w / h;
  renderer.setSize(w, h, false);
  let fov = 55;
  if (a < 1.5) fov = Math.min(88, 2 * Math.atan(Math.tan(55 * Math.PI / 360) * 1.5 / a) * 180 / Math.PI);
  camera.fov = fov; camera.aspect = a; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let prev = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  update(dt); renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
