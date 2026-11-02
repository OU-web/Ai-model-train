# Remotion patterns

Check the installed version's docs before using any API; pin versions. Check Remotion's licence terms for commercial use.

```tsx
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, interpolate, spring, Easing } from 'remotion';

export const Title = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const y = spring({ frame, fps, config: { damping: 200 } });
  const opacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1) });
  return <AbsoluteFill style={{ opacity, transform: `translateY(${(1 - y) * 40}px)` }}>Hello</AbsoluteFill>;
};
```
- Use `<Sequence from={..} durationInFrames={..}>` to place scenes.
- Compositions are registered with fixed width, height, fps, durationInFrames.
- Images/GIF: `<Img>` / `<AnimatedImage>`. Video: `<Video>`/`<OffthreadVideo>` per installed docs.
- Heavy DOM groups can be slow; keep components small.
- Commands: `npx remotion studio` (preview), `npx remotion render <CompositionId> out/video.mp4`.
- Typical fps: 30 (web/explainer), 60 (smooth UI), 24 (filmic). Vertical reels: 1080x1920.
