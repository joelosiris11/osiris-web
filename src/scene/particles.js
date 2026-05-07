import * as THREE from 'three';

const VERT = `
attribute float aSize;
attribute float aSpeed;
attribute float aOffset;
attribute float aDrift;
attribute vec3 aColor;
uniform float uTime;
uniform vec2  uMouse;
uniform vec2  uResolution;
uniform float uScrollVel;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vColor = aColor;

  vec3 pos = position;
  // Vertical drift (loops)
  float t = uTime * aSpeed + aOffset;
  float yLoop = mod(t, 2.4) - 1.2;       // -1.2 .. +1.2 normalized
  pos.y = yLoop;

  // Horizontal drift via sin noise
  pos.x += sin(t * aDrift) * 0.18;

  // Mouse parallax (deeper particles move less)
  float depth = 0.5 + position.z * 0.5;
  pos.x += uMouse.x * 0.15 * depth;
  pos.y += uMouse.y * 0.10 * depth;

  // Scroll velocity drag
  pos.y -= uScrollVel * 1.4 * depth;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  // Size with perspective + DPR
  float size = aSize * (300.0 / -mv.z);
  gl_PointSize = size;

  // Fade near top/bottom edges for seamless loop
  vAlpha = smoothstep(1.2, 0.9, abs(yLoop));
}
`;

const FRAG = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  // Hard small particle with subtle glow
  float core = smoothstep(0.5, 0.35, d);
  float glow = smoothstep(0.55, 0.0, d) * 0.35;
  float alpha = (core + glow) * vAlpha;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vColor, alpha);
}
`;

export function initParticles() {
  const canvas = document.getElementById('particles');
  if (!canvas) return null;

  const COUNT = window.matchMedia('(max-width: 900px)').matches ? 180 : 420;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 1.4;

  // Build geometry
  const positions = new Float32Array(COUNT * 3);
  const sizes     = new Float32Array(COUNT);
  const speeds    = new Float32Array(COUNT);
  const offsets   = new Float32Array(COUNT);
  const drifts    = new Float32Array(COUNT);
  const colors    = new Float32Array(COUNT * 3);

  const COLORS = [
    new THREE.Color('#1c0608'), // ash
    new THREE.Color('#3a1014'),
    new THREE.Color('#9d1820'),
    new THREE.Color('#d62828'),
    new THREE.Color('#ff3344'),
  ];

  const aspect = window.innerWidth / window.innerHeight;
  for (let i = 0; i < COUNT; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * aspect * 1.8;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 2.4;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 1.0;

    sizes[i]   = 1.0 + Math.random() * 5.5;
    speeds[i]  = 0.04 + Math.random() * 0.14;
    offsets[i] = Math.random() * 6.28;
    drifts[i]  = 0.5 + Math.random() * 1.6;

    const c = COLORS[Math.floor(Math.random() * COLORS.length)];
    colors[i * 3 + 0] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aSize',    new THREE.BufferAttribute(sizes, 1));
  geom.setAttribute('aSpeed',   new THREE.BufferAttribute(speeds, 1));
  geom.setAttribute('aOffset',  new THREE.BufferAttribute(offsets, 1));
  geom.setAttribute('aDrift',   new THREE.BufferAttribute(drifts, 1));
  geom.setAttribute('aColor',   new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uTime:       { value: 0 },
      uMouse:      { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uScrollVel:  { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const points = new THREE.Points(geom, mat);
  scene.add(points);

  // Mouse
  const mouse = new THREE.Vector2();
  const mouseTarget = new THREE.Vector2();
  window.addEventListener('mousemove', (e) => {
    mouseTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouseTarget.y = -(e.clientY / window.innerHeight) * 2 + 1;
  });

  // Scroll velocity (smoothed)
  let lastScroll = window.scrollY;
  let scrollVel = 0;
  let scrollVelTarget = 0;
  window.addEventListener('scroll', () => {
    const now = window.scrollY;
    scrollVelTarget = (now - lastScroll) / window.innerHeight;
    lastScroll = now;
  }, { passive: true });

  // Resize
  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    mat.uniforms.uResolution.value.set(w, h);
  }
  window.addEventListener('resize', onResize);

  // Visibility pause
  let running = true;
  document.addEventListener('visibilitychange', () => {
    running = document.visibilityState === 'visible';
  });

  const clock = new THREE.Clock();

  function tick() {
    requestAnimationFrame(tick);
    if (!running) return;

    const dt = clock.getDelta();
    mouse.x += (mouseTarget.x - mouse.x) * 0.06;
    mouse.y += (mouseTarget.y - mouse.y) * 0.06;
    scrollVel += (scrollVelTarget - scrollVel) * 0.15;
    scrollVelTarget *= 0.85; // decay

    mat.uniforms.uTime.value += dt;
    mat.uniforms.uMouse.value.copy(mouse);
    mat.uniforms.uScrollVel.value = scrollVel;

    renderer.render(scene, camera);
  }

  tick();

  return { renderer, scene, camera, dispose: () => renderer.dispose() };
}
