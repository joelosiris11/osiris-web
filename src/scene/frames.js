/**
 * Frame sequence loader + accessor.
 * Stores preloaded HTMLImageElements ready for synchronous canvas drawing.
 */

export const SEQUENCES = {
  one: {
    basePath: '/assets/frames-1',
    count: 73,
    pad: 3,
    images: [],
  },
  two: {
    basePath: '/assets/frames-2',
    count: 73,
    pad: 3,
    images: [],
  },
};

function frameSrc(seq, i) {
  const num = String(i + 1).padStart(seq.pad, '0');
  return `${seq.basePath}/f_${num}.jpg`;
}

function preloadFrame(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      // Force decode so first paint to canvas is instant
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve(img)).catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => resolve(img); // resolve even on error
    img.src = src;
  });
}

/**
 * Loads all frames for both sequences. Calls onProgress(loaded, total) per frame.
 */
export async function loadAllSequences(onProgress) {
  const allTasks = [];
  let total = 0;

  for (const key of Object.keys(SEQUENCES)) {
    total += SEQUENCES[key].count;
  }
  let loaded = 0;

  for (const key of Object.keys(SEQUENCES)) {
    const seq = SEQUENCES[key];
    seq.images = new Array(seq.count);
    for (let i = 0; i < seq.count; i++) {
      const task = preloadFrame(frameSrc(seq, i)).then((img) => {
        seq.images[i] = img;
        loaded += 1;
        onProgress?.(loaded, total);
      });
      allTasks.push(task);
    }
  }

  await Promise.all(allTasks);
  return SEQUENCES;
}
