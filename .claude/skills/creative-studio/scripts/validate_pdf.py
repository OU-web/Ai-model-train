#!/usr/bin/env python3
"""
Validate PDF file for quality issues.
Usage: python validate_pdf.py file.pdf
"""

import sys
from pathlib import Path

def validate_pdf(filepath: Path) -> tuple[int, list[str], list[str]]:
    """Returns (exit_code, warnings, errors)"""
    warnings = []
    errors = []
    
    try:
        import fitz  # PyMuPDF
    except ImportError:
        return 1, ["PyMuPDF (fitz) not installed - limited validation"], []
    
    try:
        doc = fitz.open(filepath)
    except Exception as e:
        return 2, [], [f"Cannot open PDF: {e}"]
    
    if doc.page_count == 0:
        return 2, [], ["PDF has no pages"]
    
    # Check fonts
    embedded_fonts = set()
    substituted_fonts = set()
    
    for page_num in range(doc.page_count):
        page = doc[page_num]
        fonts = page.get_fonts()
        for font in fonts:
            # font = (xref, gen, type, basefont, name, encoding, is_embedded)
            is_embedded = font[6] if len(font) > 6 else False
            font_name = font[4] if len(font) > 4 else "Unknown"
            if is_embedded:
                embedded_fonts.add(font_name)
            else:
                substituted_fonts.add(font_name)
    
    if substituted_fonts:
        warnings.append(f"Substituted (non-embedded) fonts: {', '.join(substituted_fonts)}")
    
    # Check page sizes
    page_sizes = set()
    for page_num in range(doc.page_count):
        page = doc[page_num]
        rect = page.rect
        page_sizes.add((round(rect.width), round(rect.height)))
    
    if len(page_sizes) > 1:
        warnings.append(f"Mixed page sizes: {page_sizes}")
    
    # Check for text content
    total_text_length = 0
    for page_num in range(doc.page_count):
        page = doc[page_num]
        text = page.get_text()
        total_text_length += len(text.strip())
    
    if total_text_length == 0:
        warnings.append("No extractable text found - may be image-only PDF")
    
    # Check metadata
    metadata = doc.metadata
    if metadata:
        if not metadata.get("title"):
            warnings.append("PDF missing title metadata")
        if not metadata.get("author"):
            warnings.append("PDF missing author metadata")
    
    # Check file size
    file_size_mb = filepath.stat().st_size / (1024 * 1024)
    if file_size_mb > 50:
        warnings.append(f"Large file size: {file_size_mb:.1f} MB")
    
    # Check for links/annotations
    link_count = 0
    for page_num in range(doc.page_count):
        page = doc[page_num]
        links = page.get_links()
        link_count += len(links)
    
    if link_count == 0 and doc.page_count > 5:
        warnings.append("No links/bookmarks in multi-page document")
    
    doc.close()
    
    exit_code = 2 if errors else (1 if warnings else 0)
    return exit_code, warnings, errors


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python validate_pdf.py <file.pdf>")
        sys.exit(1)
    
    filepath = Path(sys.argv[1])
    if not filepath.exists():
        print(f"File not found: {filepath}")
        sys.exit(1)
    
    code, warnings, errors = validate_pdf(filepath)
    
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
