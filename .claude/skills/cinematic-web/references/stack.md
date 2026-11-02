# Stack

Check current docs and licences before installing; pin exact versions.

- **GSAP + ScrollTrigger**: timelines, scroll scrubbing, pinning. Default animation engine.
- **Lenis**: smooth scrolling. Pair with GSAP:
```js
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
const lenis = new Lenis();
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
```
- **Three.js (or react-three-fiber)**: WebGL hero scenes, shaders, 3D models. Use only when it is the signature moment; keep one canvas.
- **View Transitions API / CSS scroll-driven animations** (`animation-timeline`): progressive enhancement; check browser support and provide a fallback.
- **Framer Motion**: only inside React projects for component-level animation.
- **Lottie**: small vector animations exported from design tools.
- Build: plain HTML/CSS/JS for simple sites; Vite for anything with modules.
