# Techniques

- **Preloader / intro**: short (under ~2s), skippable, reveals the hero with a staggered timeline.
- **Text reveals**: split into lines/words, mask with overflow hidden, translate Y 100% -> 0, stagger. Keep real text in the DOM for accessibility.
- **Pinned scenes**: ScrollTrigger `pin: true`, `scrub: 1`, `end: "+=200%"`; drive a timeline across the pinned duration.
- **Parallax**: small speed differences on 2-3 layers only; use `transform: translate3d`.
- **Horizontal scroll sections**: pin a container and translate X by its scroll width; give mobile a vertical fallback.
- **Marquee**: CSS keyframes or GSAP loop; pause on hover or reduced motion.
- **Custom cursor / magnetic buttons**: desktop only (`@media (hover: hover)`), never hide the system cursor on touch.
- **Image reveals**: clip-path inset animation plus slight scale-down from 1.15 to 1.
- **Page transitions**: View Transitions API where supported, otherwise a quick fade.
- **Video backgrounds**: muted, loop, playsinline, poster image, compressed.
- **Grain / noise overlay**: low-opacity static texture adds filmic feel cheaply.
