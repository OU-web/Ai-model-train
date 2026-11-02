# Motion principles

## Tokens (define once as CSS variables / JS constants)
- Durations: micro 150-250ms, UI 300-500ms, section reveal 700-1200ms, hero intro 1.2-2.5s.
- Easing: entrances `power3.out` / `cubic-bezier(0.16, 1, 0.3, 1)`; exits `power2.in`; scrubbed scroll `none` (linear) or light ease.
- Stagger: 0.05-0.12s between siblings; never more than ~12 items staggered.

## Choreography
- Lead with the most important element; others follow in reading order.
- Overlap motions (start the next at 60-80% of the previous) so it flows.
- Use contrast: slow big movement vs quick small details.
- Give moments room: pin or pause on the key scene, then release.
- Motion should respond to input (scroll, hover, click), not play endlessly.

## Avoid
- Everything fading up identically.
- Parallax on every layer, long unskippable intros, motion that blocks reading or navigation.
