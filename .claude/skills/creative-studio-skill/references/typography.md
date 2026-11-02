# Typography Reference

## Typeface Selection Principles

- **Content first**: Choose type that serves the content, not the other way around
- **Maximum 2 typefaces** per project (1 for display, 1 for body — or 1 versatile family)
- **Avoid defaults**: Calibri, Arial, Times New Roman signal "unconsidered"
- **Licensing**: Verify web/embed licensing before specifying

## Recommended Typeface Pairs

| Display / Heading | Body / UI | Style | Use Case |
|-------------------|-----------|-------|----------|
| Inter | Inter | Swiss/Neutral | Technical, UI, modern corporate |
| Space Grotesk | IBM Plex Sans | Technical/Geometric | Dev tools, engineering, data |
| Fraunces | IBM Plex Serif | Editorial/Serif | Long-form, reports, luxury |
| Syne | DM Sans | Experimental/Geometric | Creative, cultural, innovative |
| Outfit | Outfit | Geometric Humanist | Clean modern, approachable |
| Suisse Int'l | Suisse Int'l | Swiss/International | High-end corporate, editorial |
| GT America | GT America | Neo-Grotesk | Versatile, professional |
| Neue Haas Grotesk | Neue Haas Grotesk | Swiss Classic | Timeless, authoritative |

## Type Scale (Modular Scale)

Base: 16px (1rem) | Ratio: 1.25 (Major Third) or 1.333 (Perfect Fourth)

| Level | Size (1.25) | Size (1.333) | Use |
|-------|-------------|--------------|-----|
| Display XL | 96px / 6rem | 108px / 6.75rem | Hero, cover |
| Display L | 77px / 4.8rem | 81px / 5rem | Section hero |
| Display M | 61px / 3.8rem | 61px / 3.8rem | Page title |
| Display S | 49px / 3rem | 46px / 2.875rem | Section title |
| H1 | 39px / 2.4rem | 34px / 2.125rem | Slide title |
| H2 | 31px / 1.9rem | 26px / 1.625rem | Subsection |
| H3 | 25px / 1.5rem | 19px / 1.1875rem | Sub-subsection |
| Body L | 20px / 1.25rem | 18px / 1.125rem | Lead paragraph |
| Body | 16px / 1rem | 16px / 1rem | Body text |
| Body S | 13px / 0.8rem | 14px / 0.875rem | Captions, footnotes |
| Micro | 10px / 0.625rem | 11px / 0.6875rem | Legal, metadata |

## Hierarchy Rules

1. **Contrast through weight/size**, not just size
2. **Consistent vertical rhythm** — line-height multiples of 4px/8px
3. **Semantic colour roles** — not decorative colour
4. **Optical alignment** — hang punctuation, align numerals

## Font Loading (Python)

```python
# For reportlab/fpdf2
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

pdfmetrics.registerFont(TTFont("Inter", "assets/fonts/Inter-Regular.ttf"))
pdfmetrics.registerFont(TTFont("Inter-Bold", "assets/fonts/Inter-Bold.ttf"))

# For python-pptx / python-docx — use system fonts or embed via XML
# For weasyprint — @font-face in CSS
```
