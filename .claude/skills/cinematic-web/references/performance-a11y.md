# Performance and accessibility

## Performance
- Target 60fps. Animate transform/opacity; use `will-change` only on actively animating elements.
- Images: AVIF/WebP, correct sizes, `loading="lazy"` below the fold, explicit width/height.
- Video: H.264 MP4 (+ WebM), short loops, under a few MB; poster frame.
- Fonts: subset, `font-display: swap`, 1-2 families.
- Lazy-load heavy libraries (Three.js) and only init when in view.
- Kill ScrollTriggers and listeners on teardown; refresh after fonts/images load.
- Check with Lighthouse and the browser Performance panel.

## Accessibility
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}
```
- In JS, check `matchMedia('(prefers-reduced-motion: reduce)')` and skip pinning/smooth scroll/parallax.
- Keep keyboard focus visible; don't trap scroll; keep contrast AA; real text stays selectable.
- Never put essential content only inside canvas.

## Testing
- Playwright screenshots at 1440px and 390px; scroll through and capture each section.
- Look for: layout jumps, cut-off text, janky pins, console errors.
