# Performance & accessibility reference

## Budgets (desktop)
- Images: < 100KB each, use WebP + responsive sizes
- Fonts: < 100KB all styles (system font stack for critical)
- JS bundles: < 50KB minified

## Accessibility
- Color contrast ≥ 4.5:1 for body text (e.g. #1A1A1A bg, #FA5049 fg, #B4C5D9 fg on #11483D bg)
- Focus rings visible and distinctive
- Semantic headings: h1 → h6 (no skipping)
- Skip to main link (hidden until tabbed)

## Testing
- Playwright screenshots at desktop (1440px) and mobile (375px, 768px)
- Lighthouse (Core Web Vitals > 90)
- Manual keyboard vestibule test (no mouse needed)
- Reduced motion test in OS settings (animations disabled)