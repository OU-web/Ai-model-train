# Colour Reference

## Palette Generation Principles

- **Semantic roles over decorative**: Every colour has a job
- **Accessibility first**: WCAG AA (4.5:1) minimum for text
- **3-5 colours max** per palette (plus neutrals)
- **Systematic**: Generate from seed, not picked arbitrarily

## Semantic Colour Roles

| Role | Purpose | Contrast Requirement |
|------|---------|---------------------|
| **Primary** | Brand, CTAs, key actions | AA on white/black |
| **Secondary** | Supporting actions, accents | AA on white/black |
| **Accent** | Highlights, data points | AA on background |
| **Neutral** | Text, borders, surfaces | AA for text |
| **Semantic** | Success, warning, error, info | AA on background |

## Palette Structure

```
Primary:        #1A1A1A  (near-black, not pure black)
Primary Light:  #333333
Primary Dark:   #0D0D0D

Secondary:      #2563EB  (blue)
Secondary Light:#3B82F6
Secondary Dark: #1D4ED8

Accent:         #F59E0B  (amber)
Accent Light:   #FBBF24
Accent Dark:    #D97706

Neutral 900:    #111827  (text primary)
Neutral 700:    #374151  (text secondary)
Neutral 500:    #6B7280  (muted text, borders)
Neutral 300:    #D1D5DB  (dividers, disabled)
Neutral 100:    #F3F4F6  (surface, backgrounds)
Neutral 50:     #F9FAFB  (page background)

Success:        #059669
Warning:        #D97706
Error:          #DC2626
Info:           #2563EB
```

## Generating Palettes (Python)

```python
def generate_palette(seed_hex: str) -> dict:
    """Generate accessible palette from seed colour."""
    import colorsys
    
    # Convert hex to HSL
    r, g, b = tuple(int(seed_hex[i:i+2], 16) / 255 for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    
    # Generate variations
    palette = {
        "primary": seed_hex,
        "primary_light": hls_to_hex(h, min(l + 0.15, 0.9), s),
        "primary_dark": hls_to_hex(h, max(l - 0.15, 0.1), s),
        "secondary": hls_to_hex((h + 0.15) % 1.0, 0.5, 0.7),
        "accent": hls_to_hex((h + 0.5) % 1.0, 0.5, 0.8),
        "neutral_900": "#111827",
        "neutral_700": "#374151",
        "neutral_500": "#6B7280",
        "neutral_300": "#D1D5DB",
        "neutral_100": "#F3F4F6",
        "neutral_50": "#F9FAFB",
        "success": "#059669",
        "warning": "#D97706",
        "error": "#DC2626",
        "info": "#2563EB",
    }
    return palette

def check_contrast(fg: str, bg: str) -> float:
    """Calculate WCAG contrast ratio."""
    # Implementation here
    pass
```

## Accessibility Checklist

- [ ] All text meets 4.5:1 (AA) or 7:1 (AAA)
- [ ] Non-text elements (borders, icons) meet 3:1
- [ ] Colour not sole conveyor of meaning
- [ ] Tested in grayscale / colour-blind simulators
- [ ] Focus states visible (not colour-only)

## Colour Psychology Quick Reference

| Hue | Association | Use For |
|-----|-------------|---------|
| Blue | Trust, competence, calm | Corporate, tech, finance, healthcare |
| Green | Growth, nature, stability | Sustainability, finance, health |
| Red | Urgency, passion, energy | Alerts, retail, entertainment |
| Amber/Orange | Warmth, optimism, creativity | CTAs, creative, food |
| Purple | Luxury, wisdom, innovation | Premium, tech, creative |
| Teal | Balance, clarity, modernity | Data, healthcare, tech |
| Monochrome | Timeless, authoritative | Editorial, luxury, legal |
