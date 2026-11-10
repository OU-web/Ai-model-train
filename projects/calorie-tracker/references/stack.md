# Web stack reference

## Core stack
- HTML5 semantics + modern CSS (Flexbox/Grid)
- Vanilla JS or Vite + React/Node if you add a frontend

## Optional libraries (only if you decide to add web later)
- GSAP core + ScrollTrigger for smooth scroll-driven choreo
- Lenis for jitter-free scrolling
- Three.js for 3D (if you project a nutrition globe)

## Setup snippet
```html
<!doctype html>
<head>
  <script src="https://cdn.gsap.com/sticky-scroll-trigger.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/lenis@1.1.14/bundled/lenis.min.js"></script>
</head>
<style>
  html.lenis { height: auto; }
  .lenis.lenis-smooth { scroll-behavior: auto; }
  .lenis.lenis-smooth [data-lenis-prevent] { overscroll-behavior: contain; }
  .lenis.lenis-stopped { overflow: hidden; }
  .lenis.lenis-scrolling iframe { pointer-events: none; }
</style>
<script>
  lenis = new Lenis();
  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
</script>
```