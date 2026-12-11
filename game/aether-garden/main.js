import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#gardenWorld');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090817);
scene.fog = new THREE.FogExp2(0x090817, 0.021);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 150);
camera.position.set(0, 6.1, 12.5);

scene.add(new THREE.HemisphereLight(0xc9d5ff, 0x19102c, 2));
const moonLight = new THREE.DirectionalLight(0xd0b8ff, 2.7);
moonLight.position.set(-5, 11, 6);
scene.add(moonLight);

const cyanLight = new THREE.PointLight(0x49dfff, 32, 24);
cyanLight.position.set(-4, 4, -5);
scene.add(cyanLight);
const roseLight = new THREE.PointLight(0xff83db, 24, 22);
roseLight.position.set(5, 3, -9);
scene.add(roseLight);

const islandRadius = 8;
function groundHeight(x, z) {
  return 0.13 + Math.sin(x * 0.63) * Math.cos(z * 0.48) * 0.12
    + Math.cos((x - z) * 0.37) * 0.08;
}

const terrainGeometry = new THREE.BufferGeometry();
const radialSegments = 96;
const rings = 28;
const terrainPositions = [];
const terrainColors = [];
const terrainIndices = [];
const grassInner = new THREE.Color(0x315e61);
const grassOuter = new THREE.Color(0x29284b);

for (let ring = 0; ring <= rings; ring += 1) {
  const radius = islandRadius * ring / rings;
  for (let segment = 0; segment < radialSegments; segment += 1) {
    const angle = Math.PI * 2 * segment / radialSegments;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const edge = THREE.MathUtils.smoothstep(radius, 5.8, islandRadius);
    const color = grassInner.clone().lerp(grassOuter, edge * 0.8);
    color.offsetHSL(Math.sin(x * 0.7 + z * 0.5) * 0.018, 0, Math.sin(z * 0.6) * 0.025);
    terrainPositions.push(x, groundHeight(x, z), z);
    terrainColors.push(color.r, color.g, color.b);
  }
}

for (let ring = 0; ring < rings; ring += 1) {
  for (let segment = 0; segment < radialSegments; segment += 1) {
    const next = (segment + 1) % radialSegments;
    const a = ring * radialSegments + segment;
    const b = ring * radialSegments + next;
    const c = (ring + 1) * radialSegments + segment;
    const d = (ring + 1) * radialSegments + next;
    terrainIndices.push(a, b, c, b, d, c);
  }
}

terrainGeometry.setAttribute('position', new THREE.Float32BufferAttribute(terrainPositions, 3));
terrainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(terrainColors, 3));
terrainGeometry.setIndex(terrainIndices);
terrainGeometry.computeVertexNormals();

const terrain = new THREE.Mesh(
  terrainGeometry,
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.02, side: THREE.DoubleSide })
);
scene.add(terrain);

const islandCore = new THREE.Mesh(
  new THREE.SphereGeometry(7.94, 64, 40),
  new THREE.MeshStandardMaterial({ color: 0x211c3a, roughness: 0.84, flatShading: true })
);
islandCore.scale.y = 0.12;
islandCore.position.y = -1.7;
scene.add(islandCore);

for (const [radius, color, opacity] of [[7.9, 0x6a53c7, 0.48], [7.55, 0x34d9ea, 0.32]]) {
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.025, 8, 128),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.63;
  scene.add(rim);
}

const starsGeometry = new THREE.BufferGeometry();
const starsCount = 1000;
const stars = new Float32Array(starsCount * 3);
for (let i = 0; i < starsCount; i += 1) {
  stars[i * 3] = (Math.random() - 0.5) * 100;
  stars[i * 3 + 1] = Math.random() * 40 - 4;
  stars[i * 3 + 2] = -Math.random() * 110;
}
starsGeometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
scene.add(new THREE.Points(
  starsGeometry,
  new THREE.PointsMaterial({ color: 0xd8d0ff, size: 0.055, transparent: true, opacity: 0.8 })
));

const moon = new THREE.Mesh(
  new THREE.SphereGeometry(2.05, 32, 24),
  new THREE.MeshBasicMaterial({ color: 0x9d8aff })
);
moon.position.set(-5.3, 8, -15);
scene.add(moon);
const moonGlow = new THREE.Mesh(
  new THREE.SphereGeometry(2.75, 32, 24),
  new THREE.MeshBasicMaterial({ color: 0x714ee2, transparent: true, opacity: 0.09, side: THREE.BackSide })
);
moonGlow.position.copy(moon.position);
scene.add(moonGlow);

const forest = new THREE.Group();
scene.add(forest);
const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x49365d, roughness: 0.8 });
const leafMaterials = [
  new THREE.MeshStandardMaterial({ color: 0x397d78, roughness: 0.65, emissive: 0x0b282c, emissiveIntensity: 0.55, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: 0x65528f, roughness: 0.58, emissive: 0x21113f, emissiveIntensity: 0.65, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: 0x3e7083, roughness: 0.62, emissive: 0x102e42, emissiveIntensity: 0.6, flatShading: true })
];

function addTree(x, z, scale, paletteIndex) {
  const tree = new THREE.Group();
  tree.position.set(x, groundHeight(x, z), z);
  tree.scale.setScalar(scale);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.05, 6), trunkMaterial);
  trunk.position.y = 0.5;
  tree.add(trunk);
  const canopyMaterial = leafMaterials[paletteIndex % leafMaterials.length];
  for (let tier = 0; tier < 3; tier += 1) {
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.88 - tier * 0.17, 1.2, 7),
      canopyMaterial
    );
    canopy.position.y = 1.15 + tier * 0.58;
    tree.add(canopy);
  }
  forest.add(tree);
  return tree;
}

const trees = [
  addTree(-5.5, 2.2, 0.9, 0), addTree(5.2, 2.8, 1.05, 1),
  addTree(-5.9, -2.3, 0.78, 2), addTree(5.6, -2.2, 0.88, 0),
  addTree(-3.9, -5.2, 0.7, 1), addTree(4.5, -4.7, 0.76, 2),
  addTree(-6.7, 0, 0.62, 2), addTree(6.7, 0.2, 0.66, 1)
];

const stoneMaterial = new THREE.MeshStandardMaterial({
  color: 0x52466c, roughness: 0.7, metalness: 0.15, emissive: 0x221b3a, emissiveIntensity: 0.35
});
for (let i = 0; i < 9; i += 1) {
  const z = 4.7 - i * 1.18;
  const x = Math.sin(i * 0.72) * 0.48;
  const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.66, 0.16, 7), stoneMaterial);
  stone.position.set(x, groundHeight(x, z) + 0.08, z);
  stone.rotation.y = i * 0.45;
  scene.add(stone);
}

const wisp = new THREE.Group();
scene.add(wisp);
const wispBody = new THREE.Mesh(
  new THREE.SphereGeometry(0.35, 32, 24),
  new THREE.MeshPhysicalMaterial({
    color: 0xe7fbff, roughness: 0.12, metalness: 0.18,
    clearcoat: 1, emissive: 0x23c8e8, emissiveIntensity: 1.35
  })
);
wisp.add(wispBody);

const wispHalo = new THREE.Mesh(
  new THREE.TorusGeometry(0.58, 0.014, 8, 64),
  new THREE.MeshBasicMaterial({ color: 0xc3a5ff, transparent: true, opacity: 0.8 })
);
wispHalo.rotation.x = Math.PI / 2.4;
wisp.add(wispHalo);

const wispLight = new THREE.PointLight(0x46e8ff, 5, 4);
wisp.add(wispLight);

const portal = new THREE.Group();
portal.position.set(0, groundHeight(0, -5.6), -5.6);
scene.add(portal);
const portalRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.94, 0.065, 12, 64),
  new THREE.MeshStandardMaterial({
    color: 0x9b85ff, emissive: 0x6a40ff, emissiveIntensity: 0.5,
    metalness: 0.45, roughness: 0.22
  })
);
portalRing.position.y = 1.45;
portal.add(portalRing);
const portalCore = new THREE.Mesh(
  new THREE.CircleGeometry(0.82, 48),
  new THREE.MeshBasicMaterial({ color: 0x27204f, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
);
portalCore.position.y = 1.45;
portal.add(portalCore);
const portalLight = new THREE.PointLight(0x9167ff, 0, 8);
portalLight.position.y = 1.5;
portal.add(portalLight);

const seedLocations = [[-3.4, 2.1], [3.7, 1.1], [-1.6, -1.3], [3.3, -3.4], [-3.6, -4.1]];
const seeds = seedLocations.map(([x, z], index) => {
  const seed = new THREE.Group();
  seed.position.set(x, groundHeight(x, z) + 1.05, z);
  const color = [0x73edff, 0xff9be8, 0xc4a1ff, 0xffe890, 0x9dffc9][index];
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
    new THREE.MeshPhysicalMaterial({
      color, emissive: color, emissiveIntensity: 1.05,
      metalness: 0.28, roughness: 0.14, clearcoat: 1
    })
  );
  seed.add(gem);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.51, 0.014, 8, 40),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 })
  );
  halo.rotation.x = Math.PI / 2;
  seed.add(halo);
  const glow = new THREE.PointLight(color, 1.5, 3.2);
  seed.add(glow);
  seed.userData.gem = gem;
  seed.userData.halo = halo;
  seed.userData.collected = false;
  scene.add(seed);
  return seed;
});

const fireflyGeometry = new THREE.BufferGeometry();
const fireflyCount = 100;
const fireflyPositions = new Float32Array(fireflyCount * 3);
for (let i = 0; i < fireflyCount; i += 1) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 1.5 + Math.random() * 5.2;
  fireflyPositions[i * 3] = Math.cos(angle) * radius;
  fireflyPositions[i * 3 + 1] = 0.3 + Math.random() * 2.8;
  fireflyPositions[i * 3 + 2] = Math.sin(angle) * radius;
}
fireflyGeometry.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
const fireflies = new THREE.Points(
  fireflyGeometry,
  new THREE.PointsMaterial({ color: 0x9bffd7, size: 0.075, transparent: true, opacity: 0.8 })
);
scene.add(fireflies);

const introCard = document.querySelector('#introCard');
const gameHud = document.querySelector('#gameHud');
const touchPad = document.querySelector('#touchPad');
const winCard = document.querySelector('#winCard');
const starCount = document.querySelector('#starCount');
const journeyHint = document.querySelector('#journeyHint');
const input = { forward: false, backward: false, left: false, right: false };
const velocity = new THREE.Vector3();
const desiredVelocity = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();
const clock = new THREE.Clock();

let state = 'intro';
let foundStars = 0;
const storedPortalCount = Number(localStorage.getItem('aetherGardenCompletions') || 0);
let portalCount = Number.isFinite(storedPortalCount) && storedPortalCount >= 0 ? storedPortalCount : 0;

document.querySelector('#portalCount').textContent = String(portalCount);

function startExploring() {
  state = 'exploring';
  foundStars = 0;
  wisp.position.set(0, groundHeight(0, 5) + 0.62, 5);
  velocity.set(0, 0, 0);
  Object.keys(input).forEach((direction) => { input[direction] = false; });
  starCount.textContent = '0';
  journeyHint.textContent = 'Find the five glowing star seeds';
  seeds.forEach((seed) => {
    seed.visible = true;
    seed.userData.collected = false;
  });
  portalRing.material.emissiveIntensity = 0.5;
  portalLight.intensity = 0;
  introCard.classList.add('is-hidden');
  gameHud.classList.add('is-visible');
  touchPad.classList.remove('is-hidden');
  winCard.classList.remove('is-visible');
}

function finishExploring() {
  state = 'complete';
  portalCount += 1;
  localStorage.setItem('aetherGardenCompletions', String(portalCount));
  document.querySelector('#portalCount').textContent = String(portalCount);
  touchPad.classList.add('is-hidden');
  gameHud.classList.remove('is-visible');
  winCard.classList.add('is-visible');
}

document.querySelector('#playButton').addEventListener('click', startExploring);
document.querySelector('#replayButton').addEventListener('click', startExploring);

document.querySelectorAll('[data-move]').forEach((button) => {
  const direction = button.dataset.move;
  const release = () => {
    input[direction] = false;
    button.classList.remove('is-active');
  };
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    input[direction] = true;
    button.classList.add('is-active');
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
});

const keyDirections = {
  ArrowUp: 'forward',
  w: 'forward',
  ArrowDown: 'backward',
  s: 'backward',
  ArrowLeft: 'left',
  a: 'left',
  ArrowRight: 'right',
  d: 'right'
};

window.addEventListener('keydown', (event) => {
  const direction = keyDirections[event.key] || keyDirections[event.key.toLowerCase()];
  if (!direction) return;
  event.preventDefault();
  input[direction] = true;
});

window.addEventListener('keyup', (event) => {
  const direction = keyDirections[event.key] || keyDirections[event.key.toLowerCase()];
  if (direction) input[direction] = false;
});

window.addEventListener('blur', () => {
  Object.keys(input).forEach((direction) => { input[direction] = false; });
});

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.04);
  const elapsed = clock.elapsedTime;
  const moveX = Number(input.right) - Number(input.left);
  const moveZ = Number(input.backward) - Number(input.forward);
  desiredVelocity.set(moveX, 0, moveZ);

  if (desiredVelocity.lengthSq() > 0) desiredVelocity.normalize().multiplyScalar(3.2);
  velocity.x += (desiredVelocity.x - velocity.x) * (1 - Math.exp(-delta * 7));
  velocity.z += (desiredVelocity.z - velocity.z) * (1 - Math.exp(-delta * 7));

  if (state === 'exploring') {
    const nextX = wisp.position.x + velocity.x * delta;
    const nextZ = wisp.position.z + velocity.z * delta;
    if (Math.hypot(nextX, nextZ) < islandRadius - 0.8) {
      wisp.position.x = nextX;
      wisp.position.z = nextZ;
    } else {
      velocity.multiplyScalar(0.25);
    }

    wisp.position.y = groundHeight(wisp.position.x, wisp.position.z) + 0.62
      + Math.sin(elapsed * 2.8) * 0.08;
    wisp.rotation.z = -velocity.x * 0.08;

    seeds.forEach((seed) => {
      if (!seed.visible) return;
      seed.position.y = groundHeight(seed.position.x, seed.position.z) + 1.05
        + Math.sin(elapsed * 2.1 + seed.position.x) * 0.13;
      seed.userData.gem.rotation.y += delta * 0.6;
      seed.userData.halo.rotation.z += delta * 0.45;
      if (seed.position.distanceTo(wisp.position) < 0.88) {
        seed.visible = false;
        seed.userData.collected = true;
        foundStars += 1;
        starCount.textContent = String(foundStars);
        if (foundStars === seeds.length) {
          journeyHint.textContent = 'All stars found — enter the glowing portal';
          portalRing.material.emissiveIntensity = 2;
          portalLight.intensity = 4;
        }
      }
    });

    if (foundStars === seeds.length && wisp.position.distanceTo(portal.position) < 1.35) {
      finishExploring();
    }
  } else {
    wisp.position.y = groundHeight(wisp.position.x, wisp.position.z) + 0.62
      + Math.sin(elapsed * 2.1) * 0.08;
  }

  wispBody.rotation.y += delta * 0.32;
  wispHalo.rotation.z += delta * 0.3;
  portalRing.rotation.y = Math.sin(elapsed * 0.7) * 0.08;
  portalCore.material.opacity = 0.65 + Math.sin(elapsed * 1.7) * 0.12;
  trees.forEach((tree, index) => {
    tree.rotation.z = Math.sin(elapsed * 0.7 + index) * 0.018;
  });
  fireflies.material.opacity = 0.52 + Math.sin(elapsed * 2.1) * 0.22;

  cameraTarget.set(wisp.position.x * 0.58, wisp.position.y + 5.9, wisp.position.z + 8.6);
  camera.position.lerp(cameraTarget, 1 - Math.exp(-delta * 2.4));
  camera.lookAt(wisp.position.x * 0.25, wisp.position.y * 0.12, wisp.position.z - 1.7);
  renderer.render(scene, camera);
}

wisp.position.set(0, groundHeight(0, 5) + 0.62, 5);
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
});
