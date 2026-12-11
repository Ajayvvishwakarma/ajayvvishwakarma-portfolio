import './portfolio.css';

const projects = [
  {
    name: 'NEXUS',
    type: '3D SPACE FLIGHT',
    description: 'Pilot a sleek starship through a vivid ion storm. Collect energy cores and see how far your reflexes take you.',
    tags: ['Three.js', 'WebGL', 'Interactive'],
    href: '/game/',
    image: '/images/project-nexus.webp',
    icon: '✧',
    tone: 'cyan'
  },
  {
    name: 'Aether Garden',
    type: '3D EXPLORATION',
    description: 'Wander at your own pace through a luminous floating island. Find five lost stars and awaken the portal.',
    tags: ['Three.js', 'Exploration', '3D'],
    href: '/game/aether-garden/',
    image: '/images/project-aether-garden.webp',
    icon: '✦',
    tone: 'violet'
  },
  {
    name: 'Prism Run',
    type: '3D CRYSTAL RUNNER',
    description: 'Glide through the neon valley, collect glowing prisms, and dodge shards as the world picks up speed.',
    tags: ['Three.js', 'Runner', 'Arcade'],
    href: '/game/prism-run/',
    image: '/images/project-prism-run.webp',
    icon: '◇',
    tone: 'pink'
  },
  {
    name: 'Neon Drift',
    type: 'NEON LANE RUNNER',
    description: 'Switch lanes, gather energy orbs, and stay clear of the blocks in this quick neon arcade challenge.',
    tags: ['Canvas', 'Arcade', 'Responsive'],
    href: '/game/neon-drift/',
    image: '/images/project-neon-drift.webp',
    icon: '◈',
    tone: 'mint'
  }
];

const workStage = document.querySelector('#workStage');
const workDots = document.querySelector('#workDots');
const workCount = document.querySelector('#workCount');
let activeProject = 0;
let pointerStart = null;

function renderProjects() {
  workStage.innerHTML = projects.map((project, index) => {
    const angle = (index - activeProject) * (360 / projects.length);
    const distance = Math.min(Math.abs(index - activeProject), projects.length - Math.abs(index - activeProject));
    const normalizedAngle = ((angle + 540) % 360) - 180;
    const visible = Math.abs(normalizedAngle) < 140;
    return `
      <article class="work-card" data-tone="${project.tone}" data-index="${index}"
        aria-label="${project.name}, ${project.type}"
        style="transform:translate(-50%,-50%) rotateY(${normalizedAngle}deg) translateZ(230px) scale(${distance ? 0.91 : 1});opacity:${visible ? (distance ? 0.6 : 1) : 0};filter:blur(${distance ? 1.1 : 0}px);z-index:${10 - distance};pointer-events:${distance < 2 ? 'auto' : 'none'}">
        <div class="work-card-art"><img src="${project.image}" alt="Screenshot of ${project.name}" loading="lazy" decoding="async" /><span aria-hidden="true">${project.icon}</span></div>
        <div class="work-card-top"><span>PROJECT 0${index + 1}</span><span>${project.type}</span></div>
        <h3>${project.name}</h3>
        <p>${project.description}</p>
        <div class="work-tags">${project.tags.map((tag) => `<span>${tag}</span>`).join('')}</div>
        <div class="work-card-actions">
          <a class="work-card-link" href="${project.href}" aria-label="Play ${project.name}">Play demo ↗</a>
          <a class="work-source-link" href="https://github.com/Ajayvvishwakarma/ajayvvishwakarma-portfolio" target="_blank" rel="noreferrer" aria-label="View ${project.name} source on GitHub">Source ↗</a>
        </div>
      </article>`;
  }).join('');

  workDots.innerHTML = projects.map((project, index) =>
    `<button class="work-dot${index === activeProject ? ' is-active' : ''}" type="button" aria-label="Show ${project.name}" aria-current="${index === activeProject ? 'true' : 'false'}" data-index="${index}"></button>`
  ).join('');
  workCount.textContent = `${String(activeProject + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;
}

function setProject(index) {
  activeProject = (index + projects.length) % projects.length;
  renderProjects();
}

document.querySelector('#workPrev').addEventListener('click', () => setProject(activeProject - 1));
document.querySelector('#workNext').addEventListener('click', () => setProject(activeProject + 1));
workDots.addEventListener('click', (event) => {
  const dot = event.target.closest('[data-index]');
  if (dot) setProject(Number(dot.dataset.index));
});
workStage.addEventListener('pointerdown', (event) => { pointerStart = event.clientX; });
workStage.addEventListener('pointerup', (event) => {
  if (pointerStart === null) return;
  const difference = event.clientX - pointerStart;
  if (Math.abs(difference) > 40) setProject(activeProject + (difference < 0 ? 1 : -1));
  pointerStart = null;
});
workStage.addEventListener('pointercancel', () => { pointerStart = null; });
document.addEventListener('keydown', (event) => {
  if (event.target instanceof Element && event.target.closest('input,textarea,button,a')) return;
  if (event.key === 'ArrowRight') setProject(activeProject + 1);
  if (event.key === 'ArrowLeft') setProject(activeProject - 1);
});
renderProjects();

const savedBest = (key) => {
  const value = Number(localStorage.getItem(key) || 0);
  return Number.isFinite(value) && value >= 0 ? value : 0;
};
document.querySelector('#nexusBest').textContent = `${String(savedBest('nexusBestDistance')).padStart(4, '0')} km`;
document.querySelector('#aetherBest').textContent = `${savedBest('aetherGardenCompletions')} portals`;
document.querySelector('#prismBest').textContent = `${savedBest('prismRunBestPrisms')} prisms`;
document.querySelector('#neonBest').textContent = `${String(savedBest('neonDriftBest')).padStart(3, '0')} pts`;

const stackStage = document.querySelector('.stack-stage');
let stackPointer = null;
stackStage.addEventListener('pointerdown', (event) => {
  stackPointer = { x: event.clientX, y: event.clientY };
  stackStage.classList.add('is-dragging');
  stackStage.setPointerCapture(event.pointerId);
});
stackStage.addEventListener('pointermove', (event) => {
  if (!stackPointer) return;
  const rotateY = Math.max(-13, Math.min(13, (event.clientX - stackPointer.x) * 0.12));
  const rotateX = Math.max(-9, Math.min(9, (stackPointer.y - event.clientY) * 0.1));
  stackStage.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
});
function releaseStackPointer() {
  stackPointer = null;
  stackStage.classList.remove('is-dragging');
  stackStage.style.transform = '';
}
stackStage.addEventListener('pointerup', releaseStackPointer);
stackStage.addEventListener('pointercancel', releaseStackPointer);

const menuToggle = document.querySelector('#menuToggle');
const siteNav = document.querySelector('#siteNav');
menuToggle.addEventListener('click', () => {
  const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!expanded));
  menuToggle.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
  siteNav.classList.toggle('is-open', !expanded);
});
siteNav.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    siteNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
  }
});

const progress = document.querySelector('#pageProgress');
function updateProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0}%`;
}
window.addEventListener('scroll', updateProgress, { passive: true });
updateProgress();

const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    observer.unobserve(entry.target);
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal,.section-heading,.skills-panel,.stack-stage,.tech-cloud,.arcade-card,.contact-panel').forEach((element, index) => {
  element.classList.add('reveal');
  element.style.transitionDelay = `${Math.min(index % 4, 3) * 65}ms`;
  revealObserver.observe(element);
});

const copyButton = document.querySelector('#copyEmail');
const copyLabel = document.querySelector('#copyLabel');
copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('ajayvishwkrma2021@gmail.com');
    copyLabel.textContent = 'Copied!';
    window.setTimeout(() => { copyLabel.textContent = 'Copy'; }, 1600);
  } catch {
    window.location.href = 'mailto:ajayvishwkrma2021@gmail.com';
  }
});

document.querySelector('#contactForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const subject = `Portfolio inquiry from ${formData.get('name')}`;
  const body = [
    `Name: ${formData.get('name')}`,
    `Email: ${formData.get('email')}`,
    '',
    formData.get('message')
  ].join('\n');
  window.location.href = `mailto:ajayvishwkrma2021@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

function updateIndiaTime() {
  document.querySelector('#indiaTime').textContent = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  }).format(new Date()) + ' IST';
}
updateIndiaTime();
window.setInterval(updateIndiaTime, 1000);
document.querySelector('#year').textContent = String(new Date().getFullYear());

const roleElement = document.querySelector('.hero-role');
const roles = ['UI Engineer', 'Creative Developer', 'Full-Stack Builder'];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reducedMotion) {
  let roleIndex = 0;
  let letterIndex = roles[0].length - 1;
  let deleting = false;
  function typeRole() {
    const role = roles[roleIndex];
    letterIndex += deleting ? -1 : 1;
    roleElement.innerHTML = `${role.slice(0, letterIndex)}<span class="typing-cursor" aria-hidden="true">▋</span>`;
    let delay = deleting ? 48 : 95;
    if (!deleting && letterIndex === role.length) {
      deleting = true;
      delay = 1400;
    } else if (deleting && letterIndex === 0) {
      deleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
      delay = 280;
    }
    window.setTimeout(typeRole, delay);
  }
  window.setTimeout(typeRole, 1800);
}
