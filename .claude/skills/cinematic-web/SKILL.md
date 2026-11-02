---
name: cinematic-web
description: Use for any website, landing page, portfolio, product page or web app that should feel cinematic: scroll storytelling, GSAP/ScrollTrigger, Lenis smooth scroll, Three.js/WebGL, text reveals, page transitions, preloaders, motion-rich UI.
---
# Cinematic web

Goal: every site feels directed, like a film, but stays fast and usable.

## Workflow
1. Write a 5-line creative brief: audience, mood (3 adjectives), one signature moment, palette, type.
2. Storyboard sections: for each, name the motion beat (what moves, why, how long).
3. Build the static, responsive layout first. Add motion second.
4. Add smooth scroll + scroll-driven choreography (see references/stack.md).
5. Run the checks in references/performance-a11y.md.
6. Screenshot desktop + mobile and review. Apply the `impeccable` skill if installed.

## Core rules
- One signature moment per site; everything else supports it.
- Motion has a reason: guide attention, show hierarchy or cause/effect.
- Animate `transform` and `opacity` only. Never animate layout properties.
- Consistent easing and durations from one token set (references/motion-principles.md).
- Big, confident typography; limited palette; generous space.
- Always provide a `prefers-reduced-motion` version.
- Ask before adding a framework; default is semantic HTML + modern CSS + vanilla JS, or Vite if build tooling helps.

## Read when needed
- references/motion-principles.md : easing, durations, choreography, stagger
- references/stack.md : GSAP, ScrollTrigger, Lenis, Three.js, View Transitions, setup code
- references/techniques.md : reveals, pinned scenes, parallax, marquee, cursor, transitions
- references/performance-a11y.md : budgets, asset pipeline, accessibility, testing
