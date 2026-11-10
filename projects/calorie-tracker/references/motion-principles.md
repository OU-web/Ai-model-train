# Motion principles for web (not app) reference

If you add a web UI later, keep these in mind:

## Easing
- `ease-out EXP(−x)` for natural slowdown
- `ease-in-out` for key moments
- Only animate: `transform`, `opacity` and `will-change`
- Never animate: `width`, `height`, `top`, `left`

## Durations (Token set: 300ms, 600ms)
- Micro: 300ms (hover, text reveal)
- Macro: 600ms (page transition, modal)

## Choreography
- Stagger: `stagger: 150ms, [items.map...]` for list reveals
- Layout: horizontal scroll sections with `translate` transforms
- Pinned: keep key stat tiles fixed (`position: sticky`) while list scrolls

## Reduced motion fallback
```css
@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```