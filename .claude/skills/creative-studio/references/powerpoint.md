# PowerPoint Production Guide (python-pptx)

## Core Code Patterns

### Initialize Presentation

```python
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

prs = Presentation()

# Set 16:9 widescreen format
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

# Use blank slide layout
blank_layout = prs.slide_layouts[6]
```

### Color Palette Class

```python
class Palette:
    PRIMARY = RGBColor(0x1A, 0x1A, 0x1A)      # Near black
    SECONDARY = RGBColor(0x25, 0x63, 0xEB)    # Blue
    ACCENT = RGBColor(0xF5, 0x9E, 0x0B)       # Amber
    NEUTRAL_DARK = RGBColor(0x11, 0x18, 0x27) # Text dark
    NEUTRAL_LIGHT = RGBColor(0xF9, 0xFA, 0xFB)# Background light
    WHITE = RGBColor(0xFF, 0xFF, 0xFF)
```

### Adding Text with Precise Formatting

```python
def add_heading(slide, text, left, top, width, height, font_size=36, color=Palette.NEUTRAL_DARK):
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    
    p = tf.paragraphs[0]
    p.text = text
    p.font.name = "Inter"
    p.font.size = Pt(font_size)
    p.font.bold = True
    p.font.color.rgb = color
    return txBox

def add_body_paragraph(tf, text, font_size=16, color=Palette.NEUTRAL_DARK, space_after=12):
    p = tf.add_paragraph()
    p.text = text
    p.font.name = "Inter"
    p.font.size = Pt(font_size)
    p.font.color.rgb = color
    p.space_after = Pt(space_after)
    return p
```

### Background Color / Full Bleed Shape

```python
def set_slide_background(slide, color):
    # Add rectangle covering full slide
    rect = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5)
    )
    rect.fill.solid()
    rect.fill.fore_color.rgb = color
    rect.line.fill.background()  # No border
    
    # Send to back (reorder shapes list)
    slide.shapes._spTree.remove(rect._element)
    slide.shapes._spTree.insert(2, rect._element)
    return rect
```

### Card Component (Subtle Rectangle Container)

```python
def add_card(slide, left, top, width, height, bg_color=Palette.NEUTRAL_LIGHT, border_color=None):
    rect = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
    rect.fill.solid()
    rect.fill.fore_color.rgb = bg_color
    
    if border_color:
        rect.line.color.rgb = border_color
        rect.line.width = Pt(1)
    else:
        rect.line.fill.background()
        
    return rect
```

### Image Placement

```python
def add_image(slide, image_path, left, top, width=None, height=None):
    if width and height:
        return slide.shapes.add_picture(image_path, left, top, width, height)
    elif width:
        return slide.shapes.add_picture(image_path, left, top, width=width)
    elif height:
        return slide.shapes.add_picture(image_path, left, top, height=height)
    else:
        return slide.shapes.add_picture(image_path, left, top)
```

## Slide Templates

### 1. Title Slide

```python
def create_title_slide(prs, title, subtitle, author_date):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_background(slide, Palette.PRIMARY)
    
    # Title
    add_heading(slide, title, Inches(1.0), Inches(2.2), Inches(11.333), Inches(2.0),
                font_size=54, color=Palette.WHITE)
    
    # Subtitle
    add_heading(slide, subtitle, Inches(1.0), Inches(4.3), Inches(11.333), Inches(1.0),
                font_size=24, color=Palette.ACCENT)
                
    # Footer info
    add_heading(slide, author_date, Inches(1.0), Inches(6.0), Inches(11.333), Inches(0.5),
                font_size=14, color=RGBColor(0x9CA3AF))
    return slide
```

### 2. 3-Column Card Slide

```python
def create_3_column_slide(prs, title, columns):
    """columns = [{'title': '...', 'body': '...'}, ...]"""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_background(slide, Palette.NEUTRAL_LIGHT)
    
    # Title
    add_heading(slide, title, Inches(0.8), Inches(0.6), Inches(11.733), Inches(0.8),
                font_size=32, color=Palette.NEUTRAL_DARK)
    
    col_width = Inches(3.644)
    col_gap = Inches(0.4)
    left_margin = Inches(0.8)
    top = Inches(1.8)
    height = Inches(4.8)
    
    for i, col in enumerate(columns[:3]):
        col_left = left_margin + i * (col_width + col_gap)
        
        # Card background
        add_card(slide, col_left, top, col_width, height, bg_color=Palette.WHITE)
        
        # Content box
        padding = Inches(0.3)
        txBox = slide.shapes.add_textbox(col_left + padding, top + padding,
                                          col_width - 2*padding, height - 2*padding)
        tf = txBox.text_frame
        tf.word_wrap = True
        
        # Column title
        p_title = tf.paragraphs[0]
        p_title.text = col['title']
        p_title.font.name = "Inter"
        p_title.font.size = Pt(20)
        p_title.font.bold = True
        p_title.font.color.rgb = Palette.SECONDARY
        p_title.space_after = Pt(14)
        
        # Column body
        p_body = tf.add_paragraph()
        p_body.text = col['body']
        p_body.font.name = "Inter"
        p_body.font.size = Pt(14)
        p_body.font.color.rgb = Palette.NEUTRAL_DARK
        
    return slide
```

## Quality Control Rules for python-pptx

- Always set `word_wrap = True` on text frames
- Zero out text frame margins (`margin_left = margin_top = margin_right = margin_bottom = 0`) unless inside a card container
- Check line counts to prevent text overflowing shape height
- Explicitly set `font.name`, `font.size`, `font.color.rgb` on EVERY paragraph
- Use 16:9 widescreen dimensions (`13.333` x `7.5` inches)
