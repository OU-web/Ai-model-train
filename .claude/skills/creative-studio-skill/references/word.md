# Word Production Guide (python-docx)

## Core Code Patterns

### Initialize Document

```python
from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml.ns import qn

doc = Document()

# Set default page size (A4)
section = doc.sections[0]
section.page_width = Cm(21.0)
section.page_height = Cm(29.7)
section.top_margin = Cm(2.54)
section.bottom_margin = Cm(2.54)
section.left_margin = Cm(2.54)
section.right_margin = Cm(2.54)
```

### Color Palette

```python
class Palette:
    PRIMARY = RGBColor(0x1A, 0x1A, 0x1A)
    SECONDARY = RGBColor(0x25, 0x63, 0xEB)
    ACCENT = RGBColor(0xF5, 0x9E, 0x0B)
    TEXT_DARK = RGBColor(0x11, 0x18, 0x27)
    TEXT_LIGHT = RGBColor(0x6B, 0x72, 0x80)
    WHITE = RGBColor(0xFF, 0xFF, 0xFF)
```

### Style Definitions

```python
def setup_styles(doc):
    style = doc.styles["Normal"]
    font = style.font
    font.name = "Inter"
    font.size = Pt(11)
    font.color.rgb = Palette.TEXT_DARK
    style.paragraph_format.space_after = Pt(8)
    style.paragraph_format.line_spacing = 1.5

    # Heading 1
    h1 = doc.styles["Heading 1"]
    h1.font.name = "Inter"
    h1.font.size = Pt(28)
    h1.font.bold = True
    h1.font.color.rgb = Palette.PRIMARY
    h1.paragraph_format.space_before = Pt(24)
    h1.paragraph_format.space_after = Pt(12)
    h1.paragraph_format.keep_with_next = True

    # Heading 2
    h2 = doc.styles["Heading 2"]
    h2.font.name = "Inter"
    h2.font.size = Pt(22)
    h2.font.bold = True
    h2.font.color.rgb = Palette.SECONDARY
    h2.paragraph_format.space_before = Pt(18)
    h2.paragraph_format.space_after = Pt(10)
    h2.paragraph_format.keep_with_next = True

    # Heading 3
    h3 = doc.styles["Heading 3"]
    h3.font.name = "Inter"
    h3.font.size = Pt(16)
    h3.font.bold = True
    h3.font.color.rgb = Palette.TEXT_DARK
    h3.paragraph_format.space_before = Pt(14)
    h3.paragraph_format.space_after = Pt(6)
    h3.paragraph_format.keep_with_next = True

    # Caption style
    if "Caption" in doc.styles:
        cap = doc.styles["Caption"]
    else:
        cap = doc.styles.add_style("Caption", WD_STYLE_TYPE.PARAGRAPH)
    cap.font.name = "Inter"
    cap.font.size = Pt(9)
    cap.font.italic = True
    cap.font.color.rgb = Palette.TEXT_LIGHT
    cap.paragraph_format.space_before = Pt(4)
    cap.paragraph_format.space_after = Pt(8)
    cap.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
```

### Adding Content

```python
def add_heading(doc, text, level=1):
    return doc.add_heading(text, level=level)

def add_body(doc, text):
    p = doc.add_paragraph(text)
    p.style = doc.styles["Normal"]
    return p

def add_bullet(doc, text, level=0):
    p = doc.add_paragraph(text, style="List Bullet")
    if level > 0:
        p.paragraph_format.left_indent = Cm(1.27 * (level + 1))
    return p

def add_numbered(doc, text, level=0):
    p = doc.add_paragraph(text, style="List Number")
    if level > 0:
        p.paragraph_format.left_indent = Cm(1.27 * (level + 1))
    return p

def add_table(doc, headers, rows, style="Table Grid"):
    table = doc.add_table(rows=len(rows) + 1, cols=len(headers))
    table.style = style
    
    # Header row
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = h
        for p in cell.paragraphs:
            p.runs[0].font.bold = True
            p.runs[0].font.color.rgb = Palette.WHITE
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    # Data rows
    for r_idx, row in enumerate(rows):
        for c_idx, val in enumerate(row):
            cell = table.rows[r_idx + 1].cells[c_idx]
            cell.text = str(val)
            for p in cell.paragraphs:
                p.runs[0].font.color.rgb = Palette.TEXT_DARK
    
    # Alternating row shading
    for r_idx in range(1, len(rows) + 1):
        shading = "F3F4F6" if r_idx % 2 == 0 else "FFFFFF"
        for cell in table.rows[r_idx].cells:
            shading_elm = parse_xml(f"<w:shd {qn('w:fill')}={shading} {qn('w:val')}=clear/>")
            cell._tc.get_or_add_tcPr().append(shading_elm)
    
    return table

def add_image(doc, image_path, width=None):
    if width:
        doc.add_picture(image_path, width=width)
    else:
        doc.add_picture(image_path)
```

### Page Breaks & Section Control

```python
def add_page_break(doc):
    doc.add_page_break()

def add_section_break(doc, start_type="NEW_PAGE"):
    """start_type: NEW_PAGE, EVEN_PAGE, ODD_PAGE, CONTINUOUS"""
    from docx.enum.section import WD_SECTION
    section = doc.add_section(getattr(WD_SECTION, start_type))
    return section
```

### Header / Footer

```python
def setup_header_footer(doc, header_text="", footer_text=""):
    section = doc.sections[0]
    header = section.header
    footer = section.footer
    
    # Clear existing
    for p in header.paragraphs:
        p.clear()
    for p in footer.paragraphs:
        p.clear()
    
    # Header
    if header_text:
        p = header.paragraphs[0]
        p.text = header_text
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.runs[0].font.size = Pt(9)
        p.runs[0].font.color.rgb = Palette.TEXT_LIGHT
    
    # Footer with page number
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run()
    fldChar1 = OxmlElement("w:fldChar")
    fldChar1.set(qn("w:fldCharType"), "begin")
    run._r.append(fldChar1)
    run2 = p.add_run("PAGE")
    fldChar2 = OxmlElement("w:fldChar")
    fldChar2.set(qn("w:fldCharType"), "end")
    run2._r.append(fldChar2)
```

## Quality Control

- Verify `keep_with_next` on headings to prevent orphaned headings
- Check page margins match specification
- Validate table row counts fit on pages
- Ensure images do not overflow margins
- Verify style inheritance (Normal → Body → List → etc.)
- Test with long content for pagination issues
