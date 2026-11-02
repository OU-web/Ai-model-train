# PDF Production Guide (reportlab / fpdf2 / weasyprint)

## Tool Selection

| Tool | Best For | Complexity | Output Quality |
|------|----------|------------|----------------|
| **reportlab** | Programmatic, data-driven, charts | Medium | Excellent |
| **fpdf2** | Simple documents, fast | Low | Good |
| **weasyprint** | HTML/CSS → PDF (web tech) | Low (if know CSS) | Excellent (print-quality) |

## ReportLab Patterns

### Initialize Document

```python
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import inch, mm
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Image, KeepTogether
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT, TA_JUSTIFY
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# Register custom fonts
pdfmetrics.registerFont(TTFont("Inter", "assets/fonts/Inter-Regular.ttf"))
pdfmetrics.registerFont(TTFont("Inter-Bold", "assets/fonts/Inter-Bold.ttf"))

doc = SimpleDocTemplate(
    "output.pdf",
    pagesize=A4,
    leftMargin=25*mm,
    rightMargin=25*mm,
    topMargin=25*mm,
    bottomMargin=25*mm,
)

styles = getSampleStyleSheet()
```

### Color Palette

```python
class Palette:
    PRIMARY = HexColor("#1A1A1A")
    SECONDARY = HexColor("#2563EB")
    ACCENT = HexColor("#F59E0B")
    TEXT_DARK = HexColor("#111827")
    TEXT_LIGHT = HexColor("#6B7280")
    NEUTRAL_LIGHT = HexColor("#F9FAFB")
    WHITE = HexColor("#FFFFFF")
```

### Custom Styles

```python
def get_custom_styles():
    return {
        "Title": ParagraphStyle(
            "CustomTitle",
            fontName="Inter-Bold",
            fontSize=36,
            leading=44,
            textColor=Palette.PRIMARY,
            spaceAfter=24,
            alignment=TA_LEFT,
        ),
        "H1": ParagraphStyle(
            "CustomH1",
            fontName="Inter-Bold",
            fontSize=24,
            leading=30,
            textColor=Palette.PRIMARY,
            spaceBefore=20,
            spaceAfter=12,
            keepWithNext=True,
        ),
        "H2": ParagraphStyle(
            "CustomH2",
            fontName="Inter-Bold",
            fontSize=18,
            leading=24,
            textColor=Palette.SECONDARY,
            spaceBefore=16,
            spaceAfter=8,
            keepWithNext=True,
        ),
        "Body": ParagraphStyle(
            "CustomBody",
            fontName="Inter",
            fontSize=11,
            leading=16,
            textColor=Palette.TEXT_DARK,
            spaceAfter=8,
            alignment=TA_JUSTIFY,
        ),
        "BodyBold": ParagraphStyle(
            "CustomBodyBold",
            fontName="Inter-Bold",
            fontSize=11,
            leading=16,
            textColor=Palette.TEXT_DARK,
            spaceAfter=8,
        ),
        "Caption": ParagraphStyle(
            "CustomCaption",
            fontName="Inter",
            fontSize=9,
            leading=12,
            textColor=Palette.TEXT_LIGHT,
            spaceBefore=4,
            spaceAfter=8,
            alignment=TA_CENTER,
            fontStyle="italic",
        ),
    }
```

### Building Document

```python
def build_pdf(content_elements):
    styles = get_custom_styles()
    story = []
    
    for elem in content_elements:
        if elem["type"] == "title":
            story.append(Paragraph(elem["text"], styles["Title"]))
        elif elem["type"] == "h1":
            story.append(Paragraph(elem["text"], styles["H1"]))
        elif elem["type"] == "h2":
            story.append(Paragraph(elem["text"], styles["H2"]))
        elif elem["type"] == "body":
            story.append(Paragraph(elem["text"], styles["Body"]))
        elif elem["type"] == "image":
            img = Image(elem["path"], width=elem.get("width", 6*inch))
            img.hAlign = "CENTER"
            story.append(img)
            if "caption" in elem:
                story.append(Paragraph(elem["caption"], styles["Caption"]))
        elif elem["type"] == "table":
            table = Table(elem["data"], colWidths=elem.get("colWidths"))
            table.setStyle(TableStyle([
                ("BACKGROUND", (0,0), (-1,0), Palette.SECONDARY),
                ("TEXTCOLOR", (0,0), (-1,0), Palette.WHITE),
                ("FONTNAME", (0,0), (-1,0), "Inter-Bold"),
                ("FONTSIZE", (0,0), (-1,0), 10),
                ("BOTTOMPADDING", (0,0), (-1,0), 8),
                ("BACKGROUND", (0,1), (-1,-1), Palette.NEUTRAL_LIGHT),
                ("TEXTCOLOR", (0,1), (-1,-1), Palette.TEXT_DARK),
                ("FONTNAME", (0,1), (-1,-1), "Inter"),
                ("FONTSIZE", (0,1), (-1,-1), 9),
                ("GRID", (0,0), (-1,-1), 0.5, HexColor("#D1D5DB")),
                ("ALIGN", (0,0), (-1,-1), "CENTER"),
                ("VALIGN", (0,0), (-1,-1), "MIDDLE"),
            ]))
            story.append(table)
        elif elem["type"] == "spacer":
            story.append(Spacer(1, elem.get("height", 12)))
        elif elem["type"] == "pagebreak":
            story.append(PageBreak())
    
    doc.build(story)
```

## fpdf2 Patterns (Simpler Alternative)

```python
from fpdf import FPDF

class PDF(FPDF):
    def __init__(self):
        super().__init__("P", "mm", "A4")
        self.add_font("Inter", "", "assets/fonts/Inter-Regular.ttf", uni=True)
        self.add_font("Inter", "B", "assets/fonts/Inter-Bold.ttf", uni=True)
        self.set_auto_page_break(auto=True, margin=25)
    
    def header(self):
        self.set_font("Inter", "", 8)
        self.set_text_color(107, 114, 128)
        self.cell(0, 5, "Document Title", 0, 0, "L")
        self.cell(0, 5, f"Page {self.page_no()}", 0, 1, "R")
        self.line(10, 12, 200, 12)
        self.ln(8)
    
    def footer(self):
        self.set_y(-15)
        self.set_font("Inter", "", 8)
        self.set_text_color(107, 114, 128)
        self.cell(0, 10, f"Page {self.page_no()}/{{nb}}", 0, 0, "C")

pdf = PDF()
pdf.add_page()
pdf.set_font("Inter", "B", 24)
pdf.set_text_color(26, 26, 26)
pdf.cell(0, 12, "Report Title", 0, 1, "L")
pdf.ln(4)
pdf.set_font("Inter", "", 11)
pdf.set_text_color(17, 24, 39)
pdf.multi_cell(0, 6, "Body text content...")
pdf.output("output.pdf")
```

## Weasyprint (HTML/CSS → PDF)

```python
from weasyprint import HTML, CSS
from weasyprint.text.fonts import FontConfiguration

font_config = FontConfiguration()

html_content = """
<!DOCTYPE html>
<html>
<head>
<style>
@font-face {
    font-family: "Inter";
    src: url("assets/fonts/Inter-Regular.ttf");
    font-weight: normal;
}
@font-face {
    font-family: "Inter";
    src: url("assets/fonts/Inter-Bold.ttf");
    font-weight: bold;
}
@page {
    size: A4;
    margin: 25mm;
    @bottom-center {
        content: "Page " counter(page);
        font-family: Inter;
        font-size: 9pt;
        color: #6B7280;
    }
}
body {
    font-family: "Inter", sans-serif;
    font-size: 11pt;
    line-height: 1.5;
    color: #111827;
}
h1 { font-size: 24pt; color: #1A1A1A; margin-top: 20pt; margin-bottom: 12pt; }
h2 { font-size: 18pt; color: #2563EB; margin-top: 16pt; margin-bottom: 8pt; }
table { width: 100%; border-collapse: collapse; margin: 12pt 0; }
th { background: #2563EB; color: white; padding: 8pt; text-align: left; }
td { background: #F9FAFB; padding: 8pt; border: 1px solid #D1D5DB; }
img { max-width: 100%; height: auto; display: block; margin: 12pt auto; }
</style>
</head>
<body>
    <h1>Report Title</h1>
    <p>Body content...</p>
</body>
</html>
"""

HTML(string=html_content).write_pdf(
    "output.pdf",
    font_config=font_config,
    stylesheets=[CSS(string="@page { margin: 25mm; }")]
)
```

## Quality Control for PDFs

- [ ] Fonts embedded (not substituted)
- [ ] Page numbers present and correct
- [ ] No content cut off at margins
- [ ] Table headers repeat on page breaks (reportlab: `repeatRows=1`)
- [ ] Images at appropriate DPI (150-300 for print)
- [ ] Links/bookmarks work (if applicable)
- [ ] PDF/A compliance if required for archival
- [ ] File size reasonable for distribution
