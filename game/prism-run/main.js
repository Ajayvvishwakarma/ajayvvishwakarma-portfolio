import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#prismWorld');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090817);
scene.fog = new THREE.FogExp2(0x090817, 0.022);

const camera = new THREE.PerspectiveCamera(51, window.innerWidth / window.innerHeight, 0.1, 160);
camera.position.set(0, 5, 10.5);
camera.lookAt(0, 0, -7);

scene.add(new THREE.HemisphereLight(0xb9c5ff, 0x120b25, 1.9));

const moonLight = new THREE.DirectionalLight(0xafa0ff, 2.2);
moonLight.position.set(-5, 10, 4);
scene.add(moonLight);

const cyanLight = new THREE.PointLight(0x19dfff, 28, 22);
cyanLight.position.set(-5, 4, -4);
scene.add(cyanLight);

const pinkLight = new THREE.PointLight(0xff4fcf, 20, 20);
pinkLight.position.set(5, 3, -13);
scene.add(pinkLight);

const starGeometry = new THREE.BufferGeometry();
const starCount = 850;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i += 1) {
  starPositions[i * 3] = (Math.random() - 0.5) * 100;
  starPositions[i * 3 + 1] = Math.random() * 38 - 2;
  starPositions[i * 3 + 2] = -Math.random() * 115;
}
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({ color: 0xc9c3ff, size: 0.065, transparent: true, opacity: 0.78 })
);
scene.add(stars);

const trackSegments = [];
const segmentLength = 10;
const segmentCount = 14;
const trackMaterial = new THREE.MeshStandardMaterial({
  color: 0x111028,
  metalness: 0.55,
  roughness: 0.48,
  emissive: 0x110b28,
  emissiveIntensity: 0.42
});
const laneMaterial = new THREE.MeshBasicMaterial({ color: 0x7154d7, transparent: true, opacity: 0.48 });
const railMaterial = new THREE.MeshBasicMaterial({ color: 0x32dcff });

for (let i = 0; i < segmentCount; i += 1) {
  const segment = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.45, segmentLength), trackMaterial);
  floor.position.y = -0.28;
  segment.add(floor);

  for (const x of [-1.25, 1.25]) {
    const laneLine = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, segmentLength - 0.1), laneMaterial);
    laneLine.position.set(x, -0.045, 0);
    segment.add(laneLine);
  }

  for (const x of [-3.65, 3.65]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, segmentLength), railMaterial);
    rail.position.set(x, -0.015, 0);
    segment.add(rail);
  }

  segment.position.z = -i * segmentLength;
  scene.add(segment);
  trackSegments.push(segment);
}

const lanePositions = [-2.35, 0, 2.35];
const player = new THREE.Group();
player.position.set(0, 0.66, 2.15);
scene.add(player);

const orbMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xc7f9ff,
  metalness: 0.42,
  roughness: 0.14,
  clearcoat: 1,
  emissive: 0x00bde8,
  emissiveIntensity: 1.15
});
const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 2), orbMaterial);
player.add(orb);

const halo = new THREE.Mesh(
  new THREE.TorusGeometry(0.68, 0.014, 8, 72),
  new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.8 })
);
halo.rotation.x = Math.PI / 2.3;
player.add(halo);

const innerHalo = new THREE.Mesh(
  new THREE.TorusGeometry(0.54, 0.009, 8, 64),
  new THREE.MeshBasicMaterial({ color: 0x54eaff, transparent: true, opacity: 0.8 })
);
innerHalo.rotation.set(0.9, 0.1, 0.5);
player.add(innerHalo);

const crystalGeometry = new THREE.OctahedronGeometry(0.42, 0);
const crystalMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xbbefff,
  metalness: 0.28,
  roughness: 0.12,
  clearcoat: 1,
  emissive: 0x6a32dc,
  emissiveIntensity: 0.9
});
const hazardGeometry = new THREE.DodecahedronGeometry(0.53, 0);
const hazardMaterial = new THREE.MeshStandardMaterial({
  color: 0xff7acb,
  metalness: 0.62,
  roughness: 0.22,
  emissive: 0x9b174f,
  emissiveIntensity: 1.1,
  flatShading: true
});
const pickupHaloGeometry = new THREE.TorusGeometry(0.58, 0.018, 8, 36);
const pickupHaloMaterial = new THREE.MeshBasicMaterial({ color: 0x8deeff, transparent: true, opacity: 0.78 });
const items = [];

function setItemKind(item, kind) {
  item.userData.kind = kind;
  item.userData.crystal.visible = kind === 'crystal';
  item.userData.hazard.visible = kind === 'shard';
  item.userData.halo.visible = kind === 'crystal';
}

function resetItem(item, z) {
  const lane = Math.floor(Math.random() * lanePositions.length);
  item.position.set(lanePositions[lane], 0.48, z);
  setItemKind(item, Math.random() < 0.67 ? 'crystal' : 'shard');
  item.rotation.set(Math.random() * 0.5, Math.random() * Math.PI, 0);
}

for (let i = 0; i < 15; i += 1) {
  const item = new THREE.Group();
  const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial);
  const hazard = new THREE.Mesh(hazardGeometry, hazardMaterial);
  const pickupHalo = new THREE.Mesh(pickupHaloGeometry, pickupHaloMaterial);
  pickupHalo.rotation.x = Math.PI / 2;
  item.add(crystal, hazard, pickupHalo);
  item.userData.crystal = crystal;
  item.userData.hazard = hazard;
  item.userData.halo = pickupHalo;
  resetItem(item, -14 - i * 6.3);
  scene.add(item);
  items.push(item);
}

const scenery = [];
const sceneryGeometry = new THREE.OctahedronGeometry(1, 0);
const sceneryMaterials = [
  new THREE.MeshBasicMaterial({ color: 0x653be3, wireframe: true, transparent: true, opacity: 0.38 }),
  new THREE.MeshBasicMaterial({ color: 0x22d5e8, wireframe: true, transparent: true, opacity: 0.32 })
];

for (let i = 0; i < 18; i += 1) {
  const shard = new THREE.Mesh(sceneryGeometry, sceneryMaterials[i % sceneryMaterials.length]);
  const side = i % 2 === 0 ? -1 : 1;
  shard.position.set(side * (5.4 + Math.random() * 3.2), 0.5 + Math.random() * 5, -8 - Math.random() * 90);
  shard.scale.setScalar(0.45 + Math.random() * 1.25);
  shard.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
  scene.add(shard);
  scenery.push(shard);
}

const intro = document.querySelector('#intro');
const scoreHud = document.querySelector('#scoreHud');
const laneControls = document.querySelector('#laneControls');
const endCard = document.querySelector('#endCard');
const prismScore = document.querySelector('#prismScore');
const distanceScore = document.querySelector('#distanceScore');
const paceScore = document.querySelector('#paceScore');
const finalPrisms = document.querySelector('#finalPrisms');
const finalDistance = document.querySelector('#finalDistance');
const clock = new THREE.Clock();

let state = 'ready';
let lane = 1;
let targetX = 0;
let distance = 0;
let prisms = 0;
let pace = 13;
const readBest = (key) => {
  const value = Number(localStorage.getItem(key) || 0);
  return Number.isFinite(value) && value >= 0 ? value : 0;
};
let bestPrisms = readBest('prismRunBestPrisms');
let bestDistance = readBest('prismRunBestDistance');

document.querySelector('#bestPrisms').textContent = String(bestPrisms);
document.querySelector('#bestDistance').textContent = String(bestDistance).padStart(3, '0');

function moveLane(direction) {
  if (state !== 'running') return;
  lane = THREE.MathUtils.clamp(lane + direction, 0, lanePositions.length - 1);
  targetX = lanePositions[lane];
}

function startRun() {
  state = 'running';
  lane = 1;
  targetX = 0;
  distance = 0;
  prisms = 0;
  pace = 13;
  player.position.x = 0;
  items.forEach((item, index) => resetItem(item, -16 - index * 6.3));
  prismScore.textContent = '00';
  distanceScore.textContent = '000';
  paceScore.textContent = '13';
  intro.classList.add('is-hidden');
  scoreHud.classList.add('is-visible');
  laneControls.classList.remove('is-hidden');
  endCard.classList.remove('is-visible');
}

function finishRun() {
  if (state !== 'running') return;
  state = 'over';
  bestPrisms = Math.max(bestPrisms, prisms);
  bestDistance = Math.max(bestDistance, Math.floor(distance));
  localStorage.setItem('prismRunBestPrisms', String(bestPrisms));
  localStorage.setItem('prismRunBestDistance', String(bestDistance));
  document.querySelector('#bestPrisms').textContent = String(bestPrisms);
  document.querySelector('#bestDistance').textContent = String(bestDistance).padStart(3, '0');
  finalPrisms.textContent = String(prisms);
  finalDistance.textContent = String(Math.floor(distance));
  laneControls.classList.remove('is-hidden');
  scoreHud.classList.remove('is-visible');
  endCard.classList.add('is-visible');
}

document.querySelector('#startButton').addEventListener('click', startRun);
document.querySelector('#againButton').addEventListener('click', startRun);
document.querySelector('#leftButton').addEventListener('click', () => moveLane(-1));
document.querySelector('#rightButton').addEventListener('click', () => moveLane(1));

window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
    event.preventDefault();
    moveLane(-1);
  } else if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
    event.preventDefault();
    moveLane(1);
  } else if (event.code === 'Space' && state !== 'running' && !event.target.closest('button')) {
    event.preventDefault();
    startRun();
  }
});

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.04);
  const elapsed = clock.elapsedTime;
  const movement = state === 'running' ? pace : 2.4;

  trackSegments.forEach((segment) => {
    segment.position.z += movement * delta;
    if (segment.position.z > segmentLength) segment.position.z -= segmentCount * segmentLength;
  });

  stars.rotation.y = Math.sin(elapsed * 0.08) * 0.025;
  const positions = starGeometry.attributes.position;
  for (let i = 0; i < starCount; i += 1) {
    const index = i * 3 + 2;
    positions.array[index] += (state === 'running' ? pace * 0.5 : 0.7) * delta;
    if (positions.array[index] > 12) positions.array[index] = -110;
  }
  positions.needsUpdate = true;

  scenery.forEach((shard, index) => {
    shard.rotation.x += delta * (index % 2 ? 0.12 : -0.1);
    shard.rotation.y += delta * 0.18;
    shard.position.z += movement * delta * 0.35;
    if (shard.position.z > 12) shard.position.z = -92 - Math.random() * 20;
  });

  player.position.x += (targetX - player.position.x) * (1 - Math.exp(-delta * 9));
  player.position.y = 0.66 + Math.sin(elapsed * 2.4) * 0.07;
  player.rotation.z = -(targetX - player.position.x) * 0.11;
  orb.rotation.y += delta * 0.62;
  orb.rotation.x += delta * 0.2;
  halo.rotation.z += delta * 0.42;
  innerHalo.rotation.y -= delta * 0.56;

  camera.position.x += (player.position.x * 0.14 - camera.position.x) * (1 - Math.exp(-delta * 2.5));
  camera.lookAt(player.position.x * 0.15, 0.25, -7);

  if (state === 'running') {
    pace = Math.min(pace + delta * 0.16, 23);
    distance += delta * pace * 1.2;
    prismScore.textContent = String(prisms).padStart(2, '0');
    distanceScore.textContent = String(Math.floor(distance)).padStart(3, '0');
    paceScore.textContent = String(Math.round(pace));

    items.forEach((item) => {
      item.position.z += pace * delta;
      item.rotation.y += delta * (item.userData.kind === 'crystal' ? 1.4 : 0.85);
      item.userData.halo.rotation.z += delta * 0.8;

      if (Math.abs(item.position.z - player.position.z) < 0.62
        && Math.abs(item.position.x - player.position.x) < 0.92) {
        if (item.userData.kind === 'crystal') {
          prisms += 1;
          resetItem(item, -72 - Math.random() * 24);
        } else {
          finishRun();
        }
      } else if (item.position.z > player.position.z + 4) {
        resetItem(item, -70 - Math.random() * 30);
      }
    });
  }

  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
});
