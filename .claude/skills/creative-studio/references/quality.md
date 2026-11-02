# Quality Checklist Reference

## Universal Checks (All Formats)

### Typography
- [ ] Maximum 2 typefaces used
- [ ] Type scale follows modular scale (1.25 or 1.333 ratio)
- [ ] Line height ≥ 1.4 for body text
- [ ] Consistent vertical rhythm (multiples of 4pt/8pt)
- [ ] No widows/orphans (single lines at page/column breaks)
- [ ] Font weights used intentionally (not everything bold/regular)
- [ ] Smart quotes, proper dashes (– —), correct ellipsis (…)

### Colour
- [ ] Semantic colour roles defined (primary, secondary, accent, neutral, semantic)
- [ ] WCAG AA contrast (4.5:1) for all text
- [ ] WCAG AA contrast (3:1) for non-text UI elements
- [ ] Palette limited to 3-5 colours + neutrals
- [ ] Meaning not conveyed by colour alone
- [ ] Tested in grayscale

### Layout & Composition
- [ ] Grid system defined and followed
- [ ] Whitespace ≥ 30% of surface area
- [ ] Consistent margins and gutters
- [ ] Alignment: optical not just mathematical
- [ ] Visual hierarchy clear (scale, weight, colour, position)
- [ ] Focal points intentional (Rule of Thirds, eye tracking)

### Consistency
- [ ] Component system reused (cards, tables, headers)
- [ ] Spacing scale followed (4, 8, 12, 16, 24, 32, 48, 64...)
- [ ] Colour roles consistent across all pages/slides/sheets
- [ ] Type styles consistent (H1 always same, Body always same)

---

## PowerPoint (.pptx) Specific

### Per Slide
- [ ] 16:9 widescreen (13.333" × 7.5")
- [ ] Text word-wrapped, not overflowing
- [ ] Text frame margins zeroed (unless inside card)
- [ ] Font explicitly set on EVERY paragraph
- [ ] No default Calibri/Arial remaining
- [ ] Background set intentionally (not default white)
- [ ] Images placed precisely, not stretched
- [ ] Alignment checked (distribute, align tools)

### Whole Deck
- [ ] Slide master used for repeating elements
- [ ] Consistent slide template usage
- [ ] Section dividers for major transitions
- [ ] Page numbers / slide numbers if > 10 slides
- [ ] File opens in PowerPoint, Keynote, Google Slides
- [ ] File size reasonable (< 50MB typical)

---

## Word / PDF (.docx / .pdf) Specific

### Document Structure
- [ ] Styles used (not manual formatting)
- [ ] Heading hierarchy correct (H1 → H2 → H3)
- [ ] `keep_with_next` on headings
- [ ] Page margins correct (1" standard)
- [ ] Header/footer on every page (except cover)
- [ ] Page numbers correct
- [ ] Table of contents generated from headings (if > 10 pages)

### Tables
- [ ] Header row repeats on page break
- [ ] No table splits awkwardly across pages
- [ ] Alternating row shading
- [ ] Column widths appropriate
- [ ] Text not clipped in cells

### Images
- [ ] Appropriate DPI (150-300 for print)
- [ ] Images not stretched/distorted
- [ ] Captions present and styled
- [ ] Figures referenced in text

### PDF Specific
- [ ] Fonts embedded (not substituted)
- [ ] Bookmarks/outline present
- [ ] Links work (internal + external)
- [ ] No rendering artifacts
- [ ] File size reasonable

---

## Excel (.xlsx) Specific

### Data Presentation
- [ ] Column widths fit content (no #####)
- [ ] Header row frozen
- [ ] Number formats consistent (currency, %, 2dp)
- [ ] Alternating row shading
- [ ] Borders on all data cells
- [ ] Auto-filter enabled
- [ ] Freeze panes on header row

### Charts
- [ ] Chart type appropriate for data
- [ ] Chart has title, axis labels
- [ ] Legend present (if multiple series) or removed (if single)
- [ ] Data labels readable
- [ ] Colours from defined palette
- [ ] Chart size appropriate for sheet

### Advanced
- [ ] Conditional formatting has clear purpose
- [ ] Data validation on input cells
- [ ] Named ranges for key references
- [ ] Print area defined
- [ ] Page setup correct (landscape/portrait, margins)
- [ ] Opens in Excel, LibreOffice, Google Sheets

---

## Validation Scripts Usage

Run after generating each deliverable:

```bash
# PowerPoint
python scripts/validate_pptx.py output.pptx

# Word
python scripts/validate_docx.py output.docx

# PDF
python scripts/validate_pdf.py output.pdf

# Excel
python scripts/validate_xlsx.py output.xlsx
```

Exit codes: 0 = pass, 1 = warnings, 2 = errors
