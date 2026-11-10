# Motion techniques reference

## Common HTML+CSS patterns

### Reveal (fade in)
```css
.reveal {
  opacity: 0;
  transform: translateY(20px);
}
.reveal.visible {
  opacity: 1;
  transform: translateY(0);
}
```

### Staggered list
```css
.reveal-item {
  opacity: 0;
  transform: translateX(-20px);
}
.reveal-item.visible {
  opacity: 1;
  transform: translateX(0);
}
```

### Marquee
```js
let maxWidth = marqueeTrack.scrollWidth;
let marquee = setInterval(() => {
  marqueeTrack.style.transform = `translateX(-${current}px)`;
  current -= 1;
  if (-current >= maxWidth - marqueeTrack.offsetWidth) current = 0;
}, 20);
```

### Pinned scene
```js
ScrollTrigger.create({
  trigger: scene,
  start: "top top",
  end: "+=120vh",
  pin: true,
  scrub: 1
});
```