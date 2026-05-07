# OSIRIS — Joel O. Pena

Cinematic scroll-driven portfolio with Apple-style frame-sequence canvas scrubbing.

**Live demo (local):** `pnpm dev` → <http://localhost:5173/>

## Stack

- **Vite** — dev server + build
- **GSAP + ScrollTrigger** — pin, scrub, timelines
- **Lenis** — smooth scroll + programmatic auto-scroll
- **Canvas 2D** — pre-rendered frame sequence drawn synchronously (no `<video>`)

## Architecture

The hero is a sequence of pre-extracted JPG frames preloaded into `<img>` elements and drawn to a single fixed `<canvas>` based on scroll progress. This eliminates the jitter, black-flash, and Safari/iOS quirks you get when scrubbing `<video>.currentTime`.

Two videos chained sequentially (osirisA → osirisB → empty fondo). Auto-scroll respects narrative stop points: pause at the bridge UI ("WALK THE EDGE"), then continue to the content on the next user input.

## Build

```bash
pnpm install
pnpm dev      # local dev
pnpm build    # production build → dist/
pnpm preview  # serve dist/ locally
```

## Asset pipeline

```bash
# Extract frames from each video (24fps × 3.04s = 73 frames per video)
ffmpeg -i public/assets/initial.mp4 \
  -vf "crop=in_w:in_h-50:0:0,scale=1280:-2" \
  -q:v 4 public/assets/frames-1/f_%03d.jpg -y

ffmpeg -i public/assets/transition.mp4 \
  -vf "crop=in_w:in_h-50:0:0,scale=1280:-2" \
  -q:v 4 public/assets/frames-2/f_%03d.jpg -y
```

The crop removes the `KlingAI 3.0 Omni` watermark from the bottom-right of generated videos.

## File layout

```
public/assets/
├── osirisA.png       — frontal portrait (used as About portrait)
├── osirisB.png       — back-view full body (mid-cinematic reference)
├── fondo.png         — empty atmospheric scene (matches last frame of video 2)
├── initial.mp4       — video 1 source (osirisA → osirisB)
├── transition.mp4    — video 2 source (osirisB → empty)
├── frames-1/         — 73 frames extracted from initial.mp4
└── frames-2/         — 73 frames extracted from transition.mp4

src/
├── main.js           — Lenis init, boot sequence, scroll restoration
├── ui/cursor.js      — custom circle cursor with mix-blend-mode
├── ui/loader.js      — preload all frames + decode before unlock
├── scene/frames.js   — SEQUENCES export with HTMLImageElement arrays
├── animations/scroll.js — cinematic pin, UI overlays, auto-scroll, content reveals
└── styles/main.css   — design tokens + section styles
```

## How it works

See [`osiriswebskill.md`](./osiriswebskill.md) for the full reusable skill — questions to ask, asset specs, ffmpeg commands, code patterns, and the pitfalls to avoid.

## License

MIT — see [LICENSE](./LICENSE).
