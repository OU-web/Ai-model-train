---
name: motion-graphics
description: Use for motion graphics, animation, video, kinetic typography, title sequences, explainers, social reels, and anything involving sound: music, SFX, voiceover, audio sync, ducking, ffmpeg audio, Remotion, Motion Canvas, GSAP/Lottie/canvas animation.
---
# Motion graphics + audio

## Workflow
1. Define the spec: resolution, fps, duration, aspect ratio (16:9, 9:16 reel, 1:1), where it will be used.
2. Plan the timeline on paper: scenes with start/end frames, key beats, audio cues.
3. Gather assets into `assets/` (images, audio, fonts). Normalise audio first.
4. Build with code-driven animation so it is reproducible.
5. Preview in the studio and steer; render only when I ask.
6. Check the render: sync, levels, text legibility, safe margins.

## Tool choice
- **Remotion (default)**: React, frame-based; best for video with audio, templates, data-driven edits.
- **Motion Canvas**: better for diagram/explainer-style animation. Use only if I ask or the piece is diagram-heavy.
- **GSAP/Lottie/canvas**: for animation that lives inside a website (see cinematic-web).

## Core rules
- Drive everything from the frame: `useCurrentFrame()`, `interpolate()`, `spring()`. No CSS transitions or timers.
- Keep editable values (colors, text, timings) inline or in one props object.
- Use `Easing.bezier()` for custom curves; consistent easing across the piece.
- Assets via `staticFile()`; keep them local.
- Start the preview before rendering. Preserve my manual edits.
- Extract repeated pieces into small components; keep frame subscriptions in narrow components.

## Read when needed
- references/remotion.md : setup, patterns, render commands
- references/audio.md : audio in Remotion, sync to beats, ducking, loudness, ffmpeg recipes
- references/sound-design.md : SFX mapping, mixing rules, sources and licences
