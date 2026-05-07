import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { initCursor } from './ui/cursor.js';
import { initLoader } from './ui/loader.js';
import { initScrollAnimations } from './animations/scroll.js';

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Force fresh scroll on every load (prevents browser restoration mid-cinematic)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

// Lock scroll until loader completes
document.body.classList.add('is-locked');

let lenis;
if (!reducedMotion) {
  lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.5,
  });
  lenis.stop(); // start locked

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id && id.length > 1) {
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          lenis.scrollTo(target, { offset: 0, duration: 1.4 });
        }
      }
    });
  });
}

async function boot() {
  initCursor();
  await initLoader();

  // Unlock scroll
  document.body.classList.remove('is-locked');
  lenis?.start();

  // Initialize scroll animations AFTER assets are ready
  initScrollAnimations({ reducedMotion, lenis });

  // Force ScrollTrigger to recalculate now that all images/videos have known sizes
  ScrollTrigger.refresh();

  const nav = document.getElementById('nav');
  ScrollTrigger.create({
    start: 60,
    end: 99999,
    onUpdate: (self) => {
      nav.classList.toggle('is-scrolled', self.scroll() > 60);
    },
  });

  // Refresh on font/image late-load just in case
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

document.addEventListener('DOMContentLoaded', () => boot());
