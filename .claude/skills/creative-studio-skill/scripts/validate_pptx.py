#!/usr/bin/env python3
"""
Validate PowerPoint (.pptx) file for quality issues.
Usage: python validate_pptx.py file.pptx
"""

import sys
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt

def validate_pptx(filepath: Path) -> tuple[int, list[str], list[str]]:
    """Returns (exit_code, warnings, errors)"""
    warnings = []
    errors = []
    
    try:
        prs = Presentation(filepath)
    except Exception as e:
        return 2, [], [f"Cannot open file: {e}"]
    
    # Check slide dimensions (16:9)
    expected_w = Inches(13.333)
    expected_h = Inches(7.5)
    if abs(prs.slide_width - expected_w) > Inches(0.1) or abs(prs.slide_height - expected_h) > Inches(0.1):
        warnings.append(f"Slide dimensions not 16:9: {prs.slide_width}, {prs.slide_height}")
    
    default_fonts = {"Calibri", "Arial", "Times New Roman", "Helvetica"}
    
    for i, slide in enumerate(prs.slides, 1):
        slide_warnings = []
        slide_errors = []
        
        # Check shapes for text
        for shape in slide.shapes:
            if not shape.has_text_frame:
                continue
            
            tf = shape.text_frame
            
            # Check word wrap
            if not tf.word_wrap:
                slide_warnings.append(f"Slide {i}: Text frame missing word_wrap=True")
            
            # Check margins (should be 0 unless in a card-like container)
            if tf.margin_left != 0 or tf.margin_top != 0 or tf.margin_right != 0 or tf.margin_bottom != 0:
                slide_warnings.append(f"Slide {i}: Text frame has non-zero margins")
            
            # Check every paragraph
            for para_idx, para in enumerate(tf.paragraphs):
                # Font explicitly set?
                if para.font.name is None and para.font.size is None and para.font.color.rgb is None:
                    slide_warnings.append(f"Slide {i}, para {para_idx}: No font formatting applied")
                
                # Check for default fonts
                if para.font.name in default_fonts:
                    slide_warnings.append(f"Slide {i}, para {para_idx}: Using default font '{para.font.name}'")
                
                # Check for very small text
                if para.font.size and para.font.size < Pt(8):
                    slide_warnings.append(f"Slide {i}, para {para_idx}: Text very small ({para.font.size})")
        
        # Check for empty slides
        if len(slide.shapes) == 0:
            slide_errors.append(f"Slide {i}: Empty slide")
        
        # Check for background
        has_bg = any(shape.shape_type == 1 for shape in slide.shapes)  # MSO_SHAPE.RECTANGLE
        if not has_bg:
            slide_warnings.append(f"Slide {i}: No background shape detected")
        
        warnings.extend(slide_warnings)
        errors.extend(slide_errors)
    
    # Overall
    if len(prs.slides) == 0:
        errors.append("No slides in presentation")
    
    if len(prs.slides) > 20 and not any(s.has_notes_slide for s in prs.slides):
        warnings.append("Long deck (>20 slides) without speaker notes")
    
    exit_code = 2 if errors else (1 if warnings else 0)
    return exit_code, warnings, errors


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python validate_pptx.py <file.pptx>")
        sys.exit(1)
    
    filepath = Path(sys.argv[1])
    if not filepath.exists():
        print(f"File not found: {filepath}")
        sys.exit(1)
    
    code, warnings, errors = validate_pptx(filepath)
    
    print(f"=== Validation: {filepath.name} ===")
    print(f"Exit code: {code} (0=pass, 1=warnings, 2=errors)")
    
    if errors:
        print("\nERRORS:")
        for e in errors:
            print(f"  ✗ {e}")
    
    if warnings:
        print("\nWARNINGS:")
        for w in warnings:
            print(f"  ⚠ {w}")
    
    if not errors and not warnings:
        print("All checks passed!")
    
    sys.exit(code)
