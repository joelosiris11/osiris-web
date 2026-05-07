import { gsap } from 'gsap';

export function initCursor() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  const cursor = document.getElementById('cursor');
  if (!cursor) return;

  const xTo = gsap.quickTo(cursor, 'x', { duration: 0.3, ease: 'power3.out' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: 0.3, ease: 'power3.out' });

  window.addEventListener('mousemove', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
  });

  document.addEventListener('mousedown', () => cursor.classList.add('is-pressed'));
  document.addEventListener('mouseup', () => cursor.classList.remove('is-pressed'));

  const linkSelectors = '[data-cursor="link"], a, button';
  document.querySelectorAll(linkSelectors).forEach((el) => {
    el.addEventListener('mouseenter', () => cursor.classList.add('is-link'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-link'));
  });

  // Hide cursor when leaving window
  document.addEventListener('mouseleave', () => gsap.to(cursor, { autoAlpha: 0, duration: 0.2 }));
  document.addEventListener('mouseenter', () => gsap.to(cursor, { autoAlpha: 1, duration: 0.2 }));
}
