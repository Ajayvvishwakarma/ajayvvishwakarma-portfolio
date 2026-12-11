import './style.css';

const canvas = document.querySelector('#gameCanvas');
const ctx = canvas.getContext('2d');
const intro = document.querySelector('#intro');
const hud = document.querySelector('#hud');
const controls = document.querySelector('#controls');
const gameOver = document.querySelector('#gameOver');
const scoreLabel = document.querySelector('#score');
const bestLabel = document.querySelector('#best');
const statusLabel = document.querySelector('#status');
const finalScore = document.querySelector('#finalScore');

let width = 0;
let height = 0;
let pixelRatio = 1;
let lane = 1;
let targetLane = 1;
let state = 'ready';
let score = 0;
let elapsed = 0;
let spawnTimer = 0;
let previousTime = 0;
let objects = [];
let stars = [];
let best = Number(localStorage.getItem('neonDriftBest') || 0);

bestLabel.textContent = String(best).padStart(3, '0');

function resize() {
  const bounds = canvas.getBoundingClientRect();
  pixelRatio = Math.min(window.devicePixelRatio || 1, 1.6);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  stars = Array.from({ length: Math.max(50, Math.round(width / 7)) }, () => ({
    x: Math.random() * width,
    y: Math.random() * height * 0.72,
    size: Math.random() * 1.3 + 0.25,
    phase: Math.random() * 6.28
  }));
}

function project(laneIndex, depth) {
  const perspective = 1 - depth;
  return {
    x: width / 2 + laneIndex * width * 0.31 * perspective,
    y: height * 0.16 + perspective * perspective * height * 0.9,
    scale: 0.16 + perspective * 1.3
  };
}

function draw(time) {
  ctx.clearRect(0, 0, width, height);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0a0919');
  sky.addColorStop(1, '#160b25');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  for (const star of stars) {
    ctx.globalAlpha = 0.3 + (Math.sin(time * 0.0015 + star.phase) + 1) * 0.26;
    ctx.fillStyle = '#d9c7ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  const topLeft = project(-1.6, 1);
  const topRight = project(1.6, 1);
  const bottomLeft = project(-1.6, 0);
  const bottomRight = project(1.6, 0);
  const road = ctx.createLinearGradient(0, height * 0.16, 0, height);
  road.addColorStop(0, 'rgba(0,217,255,.02)');
  road.addColorStop(1, 'rgba(157,0,255,.2)');
  ctx.beginPath();
  ctx.moveTo(topLeft.x, topLeft.y);
  ctx.lineTo(topRight.x, topRight.y);
  ctx.lineTo(bottomRight.x, bottomRight.y);
  ctx.lineTo(bottomLeft.x, bottomLeft.y);
  ctx.closePath();
  ctx.fillStyle = road;
  ctx.fill();

  for (let divider = -1; divider <= 1; divider += 1) {
    const near = project(divider, 0);
    const far = project(divider, 1);
    ctx.beginPath();
    ctx.moveTo(far.x, far.y);
    ctx.lineTo(near.x, near.y);
    ctx.strokeStyle = Math.abs(divider) === 1 ? 'rgba(61,226,255,.66)' : 'rgba(204,107,255,.58)';
    ctx.shadowColor = Math.abs(divider) === 1 ? '#00d9ff' : '#ba50ff';
    ctx.shadowBlur = 12;
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  for (let stripe = 0; stripe < 17; stripe += 1) {
    const phase = ((stripe / 17) + elapsed * 0.7) % 1;
    const depth = 1 - phase;
    const left = project(-1.6, depth);
    const right = project(1.6, depth);
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.strokeStyle = `rgba(186,79,255,${0.04 + phase * 0.36})`;
    ctx.lineWidth = 0.5 + phase * 1.1;
    ctx.stroke();
  }

  [...objects].sort((a, b) => b.depth - a.depth).forEach((object) => {
    const point = project(object.lane - 1, object.depth);
    const size = 10 * point.scale;
    if (object.type === 'orb') {
      const glow = ctx.createRadialGradient(point.x, point.y, 1, point.x, point.y, size * 2.8);
      glow.addColorStop(0, 'rgba(82,240,255,.95)');
      glow.addColorStop(0.35, 'rgba(131,74,255,.55)');
      glow.addColorStop(1, 'rgba(131,74,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(point.x, point.y, size * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d2fbff';
      ctx.shadowColor = '#24e5ff';
      ctx.shadowBlur = 15 * point.scale;
      ctx.beginPath();
      ctx.arc(point.x, point.y, size * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      const half = size * 0.76;
      ctx.fillStyle = 'rgba(255,43,214,.26)';
      ctx.strokeStyle = '#ff68e2';
      ctx.lineWidth = 1.4 * point.scale;
      ctx.shadowColor = '#ff2bd6';
      ctx.shadowBlur = 15 * point.scale;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y - half * 1.2);
      ctx.lineTo(point.x + half, point.y - half * 0.2);
      ctx.lineTo(point.x + half * 0.75, point.y + half);
      ctx.lineTo(point.x - half * 0.75, point.y + half);
      ctx.lineTo(point.x - half, point.y - half * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  });

  const player = project(lane - 1, 0.035);
  const size = Math.max(15, Math.min(25, width * 0.034));
  const bob = Math.sin(time * (state === 'running' ? 0.009 : 0.002)) * 3;
  ctx.save();
  ctx.translate(player.x, player.y - 17 + bob);
  ctx.shadowColor = '#54eaff';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#e5fbff';
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.7, size * 0.5);
  ctx.lineTo(0, size * 0.2);
  ctx.lineTo(-size * 0.7, size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function startRun() {
  state = 'running';
  lane = 1;
  targetLane = 1;
  score = 0;
  elapsed = 0;
  spawnTimer = 0;
  objects = [];
  scoreLabel.textContent = '000';
  statusLabel.textContent = 'Collect the energy';
  intro.classList.add('is-hidden');
  hud.classList.add('is-visible');
  controls.classList.remove('is-hidden');
  gameOver.classList.remove('is-visible');
  previousTime = 0;
}

function endRun() {
  if (state !== 'running') return;
  state = 'over';
  best = Math.max(best, score);
  localStorage.setItem('neonDriftBest', String(best));
  bestLabel.textContent = String(best).padStart(3, '0');
  finalScore.textContent = String(score);
  statusLabel.textContent = 'Run complete';
  hud.classList.remove('is-visible');
  controls.classList.add('is-hidden');
  gameOver.classList.add('is-visible');
}

function moveLane(direction) {
  if (state === 'running') targetLane = Math.max(0, Math.min(2, targetLane + direction));
}

document.querySelector('#startButton').addEventListener('click', startRun);
document.querySelector('#restartButton').addEventListener('click', startRun);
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

function update(time) {
  requestAnimationFrame(update);
  const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.04) : 0;
  previousTime = time;
  lane += (targetLane - lane) * (1 - Math.exp(-delta * 12));

  if (state === 'running') {
    elapsed += delta;
    spawnTimer += delta;
    score = Math.floor(elapsed * 3);
    scoreLabel.textContent = String(score).padStart(3, '0');
    const spawnEvery = Math.max(0.53, 0.92 - elapsed * 0.009);
    if (spawnTimer >= spawnEvery) {
      spawnTimer = 0;
      const laneIndex = Math.floor(Math.random() * 3);
      const type = Math.random() < 0.68 ? 'orb' : 'block';
      objects.push({ lane: laneIndex, depth: 1, type, hit: false });
    }

    objects.forEach((object) => {
      object.depth -= delta * (0.38 + Math.min(elapsed * 0.006, 0.22));
      if (object.depth < 0.08 && !object.hit && Math.round(lane) === object.lane) {
        object.hit = true;
        if (object.type === 'block') endRun();
        else {
          score += 10;
          scoreLabel.textContent = String(score).padStart(3, '0');
          statusLabel.textContent = '+10 energy';
        }
      }
    });
    objects = objects.filter((object) => object.depth > 0.025 && !object.hit);
  }
  draw(time);
}

resize();
window.addEventListener('resize', resize);
requestAnimationFrame(update);
