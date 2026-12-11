import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x080811, 0.018);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 1.5, 13);

scene.add(new THREE.HemisphereLight(0x9d8aff, 0x090711, 1.5));
const keyLight = new THREE.DirectionalLight(0xc9bdff, 3);
keyLight.position.set(-5, 8, 8);
scene.add(keyLight);

// A small, faceted ship built from primitives.
const ship = new THREE.Group();
const hull = new THREE.Mesh(
  new THREE.ConeGeometry(0.62, 2.25, 5),
  new THREE.MeshPhysicalMaterial({
    color: 0xd8d2ff, metalness: .75, roughness: .22,
    clearcoat: 1, flatShading: true
  })
);
hull.rotation.x = Math.PI / 2;
ship.add(hull);

const core = new THREE.Mesh(
  new THREE.OctahedronGeometry(.34, 0),
  new THREE.MeshBasicMaterial({ color: 0xc4adff })
);
core.position.z = -.35;
ship.add(core);

for (const side of [-1, 1]) {
  const wing = new THREE.Mesh(
    new THREE.ConeGeometry(.5, 1.7, 3),
    new THREE.MeshStandardMaterial({ color: 0x61558d, metalness: .8, roughness: .28, side: THREE.DoubleSide })
  );
  wing.position.set(side * .72, -.05, -.15);
  wing.rotation.set(Math.PI / 2, 0, side * -.42);
  wing.scale.set(.7, 1, .32);
  ship.add(wing);
}
const flame = new THREE.Mesh(
  new THREE.ConeGeometry(.22, 1.4, 8),
  new THREE.MeshBasicMaterial({ color: 0x9d83ff, transparent: true, opacity: .75 })
);
flame.rotation.x = -Math.PI / 2;
flame.position.z = 1.35;
ship.add(flame);
scene.add(ship);

// Star field.
const starGeometry = new THREE.BufferGeometry();
const starCount = 1400;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPositions[i * 3] = (Math.random() - .5) * 80;
  starPositions[i * 3 + 1] = (Math.random() - .5) * 45;
  starPositions[i * 3 + 2] = -Math.random() * 180 + 20;
}
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({
  color: 0xbcb3ef, size: .035, transparent: true, opacity: .7
}));
scene.add(stars);

// Distant orbital rings.
const rings = new THREE.Group();
for (let i = 0; i < 5; i++) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.5 + i * 2.1, .012, 4, 128),
    new THREE.MeshBasicMaterial({ color: i % 2 ? 0x65549a : 0x39324f, transparent: true, opacity: .38 })
  );
  ring.position.z = -25 - i * 16;
  ring.rotation.x = .2 + i * .1;
  ring.rotation.y = i * .45;
  rings.add(ring);
}
scene.add(rings);

const obstacles = [];
const cores = [];
const clock = new THREE.Clock();
let playing = false;
let gameOver = false;
let score = 0;
let collected = 0;
let speed = 0;
let targetX = 0;
let targetY = 0;
let shake = 0;
const readBest = (key) => {
  const value = Number(localStorage.getItem(key) || 0);
  return Number.isFinite(value) && value >= 0 ? value : 0;
};
let bestDistance = readBest('nexusBestDistance');
let bestCores = readBest('nexusBestCores');

document.querySelector('#bestDistance').textContent = String(bestDistance).padStart(4, '0');
document.querySelector('#bestCores').textContent = String(bestCores).padStart(2, '0');

function makeObstacle() {
  const group = new THREE.Group();
  const radius = .45 + Math.random() * .65;
  const material = new THREE.MeshStandardMaterial({
    color: 0x2b253e, metalness: .6, roughness: .42, flatShading: true
  });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 1), material);
  group.add(body);
  group.userData.radius = radius;
  group.position.set((Math.random() - .5) * 9, (Math.random() - .5) * 5.5, -55 - Math.random() * 20);
  group.rotation.set(Math.random(), Math.random(), Math.random());
  scene.add(group);
  obstacles.push(group);
}

function makeCore() {
  const group = new THREE.Group();
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(.38, 0),
    new THREE.MeshBasicMaterial({ color: 0xd1bdff })
  );
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(.58, .018, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x9e82ed })
  );
  halo.rotation.x = Math.PI / 2;
  group.add(gem, halo);
  group.position.set((Math.random() - .5) * 8, (Math.random() - .5) * 5, -45 - Math.random() * 30);
  group.userData.radius = .65;
  scene.add(group);
  cores.push(group);
}

for (let i = 0; i < 12; i++) makeObstacle();
for (let i = 0; i < 8; i++) makeCore();

const hero = document.querySelector('#hero');
const hud = document.querySelector('#hud');
const speedEl = document.querySelector('#speed');
const controls = document.querySelector('.controls');
const gameOverEl = document.querySelector('#gameOver');

function startGame() {
  playing = true;
  gameOver = false;
  score = 0;
  collected = 0;
  speed = 18;
  hero.classList.add('hidden');
  hud.classList.add('visible');
  speedEl.classList.add('visible');
  controls.classList.add('hidden');
  gameOverEl.classList.remove('visible');
  document.querySelector('#cores').textContent = '00';
  document.querySelector('#distance').textContent = '0000';
  obstacles.forEach((o, i) => o.position.z = -35 - i * 7);
  cores.forEach((c, i) => c.position.z = -28 - i * 9);
}

document.querySelector('#startButton').addEventListener('click', startGame);
document.querySelector('#restartButton').addEventListener('click', startGame);

document.querySelector('#soundButton').addEventListener('click', (event) => {
  event.currentTarget.classList.toggle('muted');
});

window.addEventListener('pointermove', (event) => {
  targetX = (event.clientX / window.innerWidth - .5) * 6.5;
  targetY = (event.clientY / window.innerHeight - .5) * -4;
});
window.addEventListener('touchmove', (event) => {
  if (!event.touches[0]) return;
  targetX = (event.touches[0].clientX / window.innerWidth - .5) * 6.5;
  targetY = (event.touches[0].clientY / window.innerHeight - .5) * -4;
}, { passive: true });

function endGame() {
  if (!playing) return;
  playing = false;
  gameOver = true;
  shake = 1;
  const finalDistance = Math.floor(score);
  bestDistance = Math.max(bestDistance, finalDistance);
  bestCores = Math.max(bestCores, collected);
  localStorage.setItem('nexusBestDistance', String(bestDistance));
  localStorage.setItem('nexusBestCores', String(bestCores));
  document.querySelector('#bestDistance').textContent = String(bestDistance).padStart(4, '0');
  document.querySelector('#bestCores').textContent = String(bestCores).padStart(2, '0');
  document.querySelector('#finalDistance').textContent = finalDistance;
  document.querySelector('#finalCores').textContent = collected;
  hud.classList.remove('visible');
  speedEl.classList.remove('visible');
  controls.classList.remove('hidden');
  setTimeout(() => gameOverEl.classList.add('visible'), 500);
}

function resetObstacle(o) {
  o.position.set((Math.random() - .5) * 9, (Math.random() - .5) * 5.5, -55 - Math.random() * 25);
  o.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
}

function resetCore(c) {
  c.position.set((Math.random() - .5) * 8, (Math.random() - .5) * 5, -50 - Math.random() * 35);
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), .04);
  const elapsed = clock.elapsedTime;

  ship.position.x += (targetX - ship.position.x) * .065;
  ship.position.y += (targetY - ship.position.y) * .065;
  ship.rotation.z = (targetX - ship.position.x) * -.09;
  ship.rotation.y = (targetX - ship.position.x) * -.04;
  flame.scale.y = .8 + Math.sin(elapsed * 18) * .25;

  stars.rotation.z = elapsed * .008;
  rings.children.forEach((ring, i) => {
    ring.rotation.z += delta * (.03 + i * .008);
  });

  if (playing) {
    speed = Math.min(speed + delta * 1.2, 38);
    score += delta * speed * .65;
    document.querySelector('#distance').textContent = String(Math.floor(score)).padStart(4, '0');
    document.querySelector('#speedValue').textContent = Math.round(speed * 7);

    obstacles.forEach((o) => {
      o.position.z += delta * speed;
      o.rotation.x += delta * .7;
      o.rotation.y += delta * .5;
      if (o.position.z > 12) resetObstacle(o);
      if (o.position.distanceTo(ship.position) < o.userData.radius + .48) endGame();
    });

    cores.forEach((c) => {
      c.position.z += delta * speed;
      c.rotation.y += delta * 1.8;
      c.children[1].rotation.z += delta * 2;
      if (c.position.z > 12) resetCore(c);
      if (c.position.distanceTo(ship.position) < c.userData.radius + .38) {
        collected = Math.min(collected + 1, 12);
        document.querySelector('#cores').textContent = String(collected).padStart(2, '0');
        resetCore(c);
      }
    });
  } else {
    ship.position.x *= .995;
    ship.position.y *= .995;
  }

  if (shake > 0) {
    camera.position.x = (Math.random() - .5) * shake;
    camera.position.y = 1.5 + (Math.random() - .5) * shake;
    shake *= .9;
  } else {
    camera.position.x += (0 - camera.position.x) * .08;
    camera.position.y += (1.5 - camera.position.y) * .08;
  }

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});
