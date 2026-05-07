import { loadAllSequences, SEQUENCES } from '../scene/frames.js';

const STATIC_IMAGES = [
  '/assets/fondo.png',
  '/assets/osirisA.png',
  '/assets/osirisB.png',
];

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

export async function initLoader() {
  const loader = document.getElementById('loader');
  const bar = loader?.querySelector('.loader-bar span');
  const text = loader?.querySelector('.loader-text');
  if (!loader || !bar) return;

  const totalFrames = Object.values(SEQUENCES).reduce((a, s) => a + s.count, 0);
  const total = STATIC_IMAGES.length + totalFrames;
  let loaded = 0;

  const update = () => {
    loaded += 1;
    const pct = Math.round((loaded / total) * 100);
    bar.style.width = pct + '%';
    if (text) text.textContent = `OSIRIS / 機 / ${pct}%`;
  };

  // Start static + sequences in parallel
  const tasks = [
    ...STATIC_IMAGES.map((src) => loadImage(src).then(update)),
    loadAllSequences(() => update()),
  ];

  await Promise.all(tasks);

  await new Promise((r) => setTimeout(r, 250));
  loader.classList.add('is-done');
  await new Promise((r) => setTimeout(r, 700));
  loader.style.display = 'none';
}
