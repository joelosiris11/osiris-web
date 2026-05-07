import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SEQUENCES } from '../scene/frames.js';

export function initScrollAnimations({ reducedMotion = false, lenis = null } = {}) {
  if (reducedMotion) return;

  const cinematicTrigger = setupCinematic();
  setupAutoScroll(lenis, cinematicTrigger);
  setupCursorlessParts();
}

/* ════════════════════════════════════════════════════════════════
   CINEMATIC — ONE pinned section that scrubs ALL frames sequentially.
     • frames 0..72   = video1 (osirisA → osirisB)
     • frames 73..145 = video2 (osirisB → empty fondo)
   Two UI overlays appear/disappear at fixed scroll progress points.
   ════════════════════════════════════════════════════════════════ */
function setupCinematic() {
  const section = document.querySelector('#cinematic');
  const canvas  = document.querySelector('#bg-canvas');
  if (!section || !canvas) return;
  const ctx = canvas.getContext('2d');

  // Concatenate both sequences into one frame array
  const frames = [...SEQUENCES.one.images, ...SEQUENCES.two.images];
  const total = frames.length; // 146

  function setSize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width  = Math.round(rect.width  * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }

  function render(idx) {
    const i = Math.max(0, Math.min(total - 1, Math.floor(idx)));
    const img = frames[i];
    if (!img || !img.complete || !img.naturalWidth) return;
    const cw = canvas.width, ch = canvas.height;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale, dh = ih * scale;
    const dx = (cw - dw) / 2, dy = (ch - dh) / 2;
    ctx.fillStyle = '#0a0203';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  setSize();
  render(0); // initial — show frame 0 (osirisA composition)

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      setSize();
      render(state.frame);
    });
  });

  // ─── HERO ENTRANCE TIMELINE (runs once on load) ───
  gsap.set('.cinematic-ui--opening .display-line-inner', { yPercent: 110 });
  gsap.set('.cinematic-ui--opening .overline-line',      { scaleX: 0, transformOrigin: 'left center' });
  gsap.set('.cinematic-ui--opening .overline-text',      { opacity: 0, y: 8 });
  gsap.set('.cinematic-ui--opening .display-sub',        { opacity: 0, y: 12 });
  gsap.set('.cinematic-ui--opening .scrollhint',         { opacity: 0 });
  gsap.set('.nav', { y: -40, opacity: 0 });

  const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  heroTl
    .to('.nav', { y: 0, opacity: 1, duration: 0.9 }, 0.2)
    .to('.cinematic-ui--opening .overline-line', { scaleX: 1, duration: 0.8, ease: 'power2.inOut' }, 0.4)
    .to('.cinematic-ui--opening .overline-text', { opacity: 1, y: 0, duration: 0.6 }, 0.6)
    .to('.cinematic-ui--opening .display-line-inner', { yPercent: 0, duration: 1.1, stagger: 0.12, ease: 'expo.out' }, 0.7)
    .to('.cinematic-ui--opening .display-sub',   { opacity: 1, y: 0, duration: 0.8 }, 1.2)
    .to('.cinematic-ui--opening .scrollhint',    { opacity: 1, duration: 0.6 }, 1.5);

  // ─── BRIDGE (mid) UI initial state ───
  gsap.set('.cinematic-ui--bridge .display-line-inner', { yPercent: 110 });
  gsap.set('.cinematic-ui--bridge .overline-line',      { scaleX: 0, transformOrigin: 'left center' });
  gsap.set('.cinematic-ui--bridge .overline-text',      { opacity: 0 });
  gsap.set('.cinematic-ui--bridge .display-sub',        { opacity: 0, y: 16 });

  // Cache DOM references for fast onUpdate
  const openingUI = document.querySelector('.cinematic-ui--opening');
  const bridgeUI  = document.querySelector('.cinematic-ui--bridge');
  const scrollhint = document.querySelector('.cinematic-ui--opening .scrollhint');

  // Has the bridge entrance played?
  let bridgeEntered = false;
  function playBridgeEntrance() {
    if (bridgeEntered) return;
    bridgeEntered = true;
    gsap.timeline({ defaults: { ease: 'power4.out' } })
      .to('.cinematic-ui--bridge .overline-line', { scaleX: 1, duration: 0.6, ease: 'power2.inOut' }, 0)
      .to('.cinematic-ui--bridge .overline-text', { opacity: 1, duration: 0.4 }, 0.15)
      .to('.cinematic-ui--bridge .display-line-inner', { yPercent: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out' }, 0.1)
      .to('.cinematic-ui--bridge .display-sub',   { opacity: 1, y: 0, duration: 0.6 }, 0.5);
  }

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function fadeWindow(p, fadeIn0, fadeIn1, fadeOut0, fadeOut1) {
    if (p < fadeIn0) return 0;
    if (p < fadeIn1) return clamp01((p - fadeIn0) / Math.max(1e-6, fadeIn1 - fadeIn0));
    if (p < fadeOut0) return 1;
    if (p < fadeOut1) return clamp01(1 - (p - fadeOut0) / Math.max(1e-6, fadeOut1 - fadeOut0));
    return 0;
  }

  // ─── THE PIN ───
  // Total scroll = 500vh while pinned (5 viewports of scroll for 146 frames)
  // Progress map:
  //   0%   → frame 0   (osirisA "hero")
  //   50%  → frame 73  (osirisB "bridge")
  //   100% → frame 145 (empty fondo, content begins)
  const state = { frame: 0 };

  const trigger = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: '+=500%',
    pin: true,
    pinSpacing: true,
    scrub: 0.4,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => {
      const p = self.progress;

      // Frame index — snap to nearest int
      const idx = Math.round(p * (total - 1));
      if (idx !== state.frame) {
        state.frame = idx;
        render(idx);
      }

      // Opening UI: visible 0–8% of pin, fade out 8–18%
      const openA = fadeWindow(p, 0, 0, 0.08, 0.18);
      if (openingUI) openingUI.style.opacity = openA;

      // Scrollhint: fade out very fast (0–3%)
      if (scrollhint) scrollhint.style.opacity = fadeWindow(p, 0, 0, 0.005, 0.03);

      // Bridge UI: invisible until 42%, fade in 42–52%, full 52–60%, fade out 60–70%
      const bridgeA = fadeWindow(p, 0.42, 0.52, 0.60, 0.70);
      if (bridgeUI) bridgeUI.style.opacity = bridgeA;

      // Trigger bridge entrance animation once when it starts becoming visible
      if (p >= 0.42 && !bridgeEntered) playBridgeEntrance();
    },
  });

  return trigger;
}

/* ════════════════════════════════════════════════════════════════
   AUTO-SCROLL — fires ONCE per real user input.
   Behaviour:
     1. Page loads → progress=0 → NO auto (waits for first input)
     2. User scrolls (any amount) → 1.2s idle → auto to next stop
     3. Auto reaches stop → stays there, waits for next user input
     4. User scrolls again → 1.2s idle → auto to next stop
   Stop points:
     • 0.56 → bridge UI ("WALK THE EDGE") fully visible
     • 1.00 → end of pin (content begins)
   Any wheel/touch/key during an active auto cancels it instantly.
   ════════════════════════════════════════════════════════════════ */
function setupAutoScroll(lenis, trigger) {
  if (!lenis || !trigger) return;

  const IDLE_MS = 1200;
  const STOP_POINTS = [0.56, 1.0];

  let idleTimer = null;
  let autoActive = false;
  let hasInteracted = false; // hard guard: no auto before first real input

  const inRange = () => {
    const p = trigger.progress;
    return p > 0.02 && p < 0.96;
  };

  function getNextStop() {
    const p = trigger.progress;
    for (const s of STOP_POINTS) {
      if (s > p + 0.04) return s;
    }
    return null;
  }

  function progressToScrollY(target) {
    return trigger.start + (trigger.end - trigger.start) * target;
  }

  function triggerAuto() {
    if (!hasInteracted || !inRange()) return;
    const target = getNextStop();
    if (target === null) return;

    autoActive = true;
    const remaining = target - trigger.progress;
    const duration = Math.max(1.6, remaining * 3.5);

    let targetY;
    if (target >= 0.99) {
      // Final stop — land with About title clearly in view
      const aboutTitle = document.querySelector('#about .section-title');
      if (aboutTitle) {
        const r = aboutTitle.getBoundingClientRect();
        targetY = r.top + window.scrollY - window.innerHeight * 0.22;
      } else {
        targetY = trigger.end + 240;
      }
    } else {
      targetY = progressToScrollY(target);
    }

    lenis.scrollTo(targetY, {
      duration,
      easing: (t) => 1 - Math.pow(1 - t, 2.5),
      onComplete: () => {
        autoActive = false;
      },
    });
  }

  function bumpIdle() {
    hasInteracted = true; // first real input flips the gate
    clearTimeout(idleTimer);
    if (autoActive) {
      autoActive = false; // cancel any active auto
    }
    if (inRange()) {
      idleTimer = setTimeout(triggerAuto, IDLE_MS);
    }
  }

  // Real user input only — no synthetic events
  window.addEventListener('wheel',      bumpIdle, { passive: true });
  window.addEventListener('touchmove',  bumpIdle, { passive: true });
  window.addEventListener('touchstart', bumpIdle, { passive: true });
  window.addEventListener('keydown', (e) => {
    // Only count meaningful keys (PageUp, PageDown, arrows, space, etc.)
    const scrollKeys = ['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' ', 'Spacebar'];
    if (scrollKeys.includes(e.key)) bumpIdle();
  });
}

/* ════════════════════════════════════════════════════════════════
   Content reveals, counters, project tilt
   ════════════════════════════════════════════════════════════════ */
function setupCursorlessParts() {
  /* ─── SECTION REVEALS ─── */
  document.querySelectorAll(
    '.about-text > *, .about-portrait, .project, .skill-col, .contact .contact-actions, .contact .display-sub, .footer'
  ).forEach((el) => {
    gsap.fromTo(
      el,
      { opacity: 0, y: 28 },
      {
        opacity: 1, y: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
      }
    );
  });

  /* ─── STAT COUNTERS ─── */
  document.querySelectorAll('.stat-num[data-target]').forEach((el) => {
    const target = parseFloat(el.dataset.target);
    const obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      onEnter: () => {
        gsap.to(obj, {
          v: target, duration: 2, ease: 'power2.out',
          onUpdate: () => { el.textContent = Math.round(obj.v); },
        });
      },
    });
  });

  /* ─── SECTION TITLE WORD-REVEAL ─── */
  document.querySelectorAll('.section-title').forEach((el) => {
    const words = el.textContent.trim().split(' ');
    el.innerHTML = words.map((w) => `<span class="word"><span class="word-inner">${w}</span></span>`).join(' ');
    el.querySelectorAll('.word').forEach((w) => { w.style.display = 'inline-block'; w.style.overflow = 'hidden'; });
    el.querySelectorAll('.word-inner').forEach((wi) => { wi.style.display = 'inline-block'; });
    gsap.fromTo(
      el.querySelectorAll('.word-inner'),
      { yPercent: 110 },
      {
        yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.06,
        scrollTrigger: { trigger: el, start: 'top 80%', toggleActions: 'play none none reverse' },
      }
    );
  });

  /* ─── CONTACT title reveal ─── */
  gsap.set('.display-title--contact .display-line-inner', { yPercent: 110 });
  gsap.to('.display-title--contact .display-line-inner', {
    yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.1,
    scrollTrigger: { trigger: '.contact', start: 'top 75%', toggleActions: 'play none none reverse' },
  });

  /* ─── PROJECT TILT ─── */
  document.querySelectorAll('.project').forEach((card) => {
    let rect;
    card.addEventListener('mouseenter', () => { rect = card.getBoundingClientRect(); });
    card.addEventListener('mousemove', (e) => {
      if (!rect) rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top)  / rect.height - 0.5;
      gsap.to(card, {
        rotateX: y * -6, rotateY: x * 8,
        transformPerspective: 800, transformOrigin: 'center',
        duration: 0.5, ease: 'power3.out',
      });
    });
    card.addEventListener('mouseleave', () => {
      gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.6, ease: 'power3.out' });
      rect = null;
    });
  });
}
