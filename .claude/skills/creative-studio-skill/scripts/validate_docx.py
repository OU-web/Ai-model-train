#!/usr/bin/env python3
"""
Validate Word (.docx) file for quality issues.
Usage: python validate_docx.py file.docx
"""

import sys
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, Cm

def validate_docx(filepath: Path) -> tuple[int, list[str], list[str]]:
    """Returns (exit_code, warnings, errors)"""
    warnings = []
    errors = []
    
    try:
        doc = Document(filepath)
    except Exception as e:
        return 2, [], [f"Cannot open file: {e}"]
    
    # Check page margins
    section = doc.sections[0]
    expected_margin = Cm(2.54)
    for margin_name in ["top_margin", "bottom_margin", "left_margin", "right_margin"]:
        margin = getattr(section, margin_name)
        if abs(margin - expected_margin) > Cm(0.2):
            warnings.append(f"Margin {margin_name} = {margin}, expected ~{expected_margin}")
    
    # Check styles are used
    used_styles = set()
    for para in doc.paragraphs:
        if para.style:
            used_styles.add(para.style.name)
    
    if "Normal" not in used_styles:
        warnings.append("Normal style not used")
    
    heading_styles = [s for s in used_styles if s.startswith("Heading")]
    if not heading_styles:
        warnings.append("No heading styles used")
    
    # Check for manual formatting overrides (basic check)
    manual_format_count = 0
    for para in doc.paragraphs:
        for run in para.runs:
            if run.font.name or run.font.size or run.font.bold or run.font.italic:
                manual_format_count += 1
    
    if manual_format_count > len(doc.paragraphs) * 0.3:
        warnings.append("High manual formatting override rate - consider using styles")
    
    # Check tables
    for i, table in enumerate(doc.tables):
        if len(table.rows) == 0:
            warnings.append(f"Table {i}: Empty table")
            continue
        
        # Check header row
        header_row = table.rows[0]
        has_header = any(cell.text.strip() for cell in header_row.cells)
        if not has_header:
            warnings.append(f"Table {i}: No header row content")
        
        # Check for very narrow columns
        for cell in header_row.cells:
            if cell.width and cell.width < Inches(0.5):
                warnings.append(f"Table {i}: Very narrow column ({cell.width})")
    
    # Check images
    from docx.oxml.ns import qn
    for i, rel in enumerate(doc.part.rels.values()):
        if "image" in rel.target_ref:
            pass  # Could check image sizes
    
    # Check page breaks
    page_breaks = sum(1 for para in doc.paragraphs 
                      for run in para.runs 
                      if run._element.xml.find("w:br") != -1 and "type=\"page\"" in run._element.xml)
    if len(doc.paragraphs) > 50 and page_breaks == 0:
        warnings.append("Long document (>50 paragraphs) with no explicit page breaks")
    
    # Check for orphaned headings (heading followed by page break)
    for i, para in enumerate(doc.paragraphs):
        if para.style.name.startswith("Heading"):
            if i + 1 < len(doc.paragraphs):
                next_para = doc.paragraphs[i + 1]
                # Check if heading has keep_with_next
                if not para.paragraph_format.keep_with_next:
                    warnings.append(f"Heading at para {i} ({para.text[:30]}...) missing keep_with_next")
    
    exit_code = 2 if errors else (1 if warnings else 0)
    return exit_code, warnings, errors


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python validate_docx.py <file.docx>")
        sys.exit(1)
    
    filepath = Path(sys.argv[1])
    if not filepath.exists():
        print(f"File not found: {filepath}")
        sys.exit(1)
    
    code, warnings, errors = validate_docx(filepath)
    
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
