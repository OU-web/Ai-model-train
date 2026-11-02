# Audio

## In Remotion
- Add audio with `<Audio src={staticFile('music.mp3')} />` inside a `<Sequence>` to control when it starts.
- Trim with `trimBefore` / `trimAfter` (or the props in your installed version), set `volume`, and `playbackRate` for speed.
- Volume can be a function of frame, which is how you fade and duck:
```tsx
<Audio src={staticFile('music.mp3')}
  volume={(f) => interpolate(f, [0, 30, durationInFrames - 45, durationInFrames], [0, 0.6, 0.6, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
```
- Ducking: lower music to ~0.2-0.3 while a voiceover plays, with 10-15 frame ramps.

## Sync to beats
- Frames per beat = fps * 60 / bpm. Beat n lands at frame round(n * fps * 60 / bpm).
- Cut scenes, text hits and camera moves on beats or half-beats. Put big impacts on downbeats.

## Loudness (ffmpeg)
- Normalise before use: `ffmpeg -i in.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 out.wav` (about -14 LUFS suits web/social).
- Trim silence: `ffmpeg -i in.mp3 -af silenceremove=start_periods=1:start_threshold=-50dB out.mp3`
- Convert: `ffmpeg -i in.wav -c:a libmp3lame -q:a 2 out.mp3`
- Extract audio from video: `ffmpeg -i in.mp4 -vn -c:a copy out.m4a`
- Mix check: nothing clips (peaks under -1 dBFS); voice clearly above music.

## Delivery
- Render with H.264 video + AAC audio for broad compatibility.
