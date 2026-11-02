#!/usr/bin/env python3
"""
Font utilities for creative studio.
Usage: python font_utils.py <command> [args]
Commands:
  list-system        List available system fonts
  check-embedding    Check if font can be embedded
  subset            Subset font to specific characters
  fallback-chain    Generate CSS font-family fallback chain
"""

import sys
import subprocess
from pathlib import Path
from typing import List, Dict, Optional

# System font detection
def list_system_fonts() -> List[Dict]:
    """List available system fonts with metadata."""
    fonts = []
    
    # Windows font directories
    font_dirs = [
        Path(r"C:\Windows\Fonts"),
        Path.home() / "AppData" / "Local" / "Microsoft" / "Windows" / "Fonts",
    ]
    
    for font_dir in font_dirs:
        if not font_dir.exists():
            continue
        for font_file in font_dir.glob("*.ttf"):
            fonts.append({
                "path": str(font_file),
                "name": font_file.stem,
                "ext": ".ttf",
            })
        for font_file in font_dir.glob("*.otf"):
            fonts.append({
                "path": str(font_file),
                "name": font_file.stem,
                "ext": ".otf",
            })
    
    return fonts

def check_font_embedding(font_path: Path) -> Dict:
    """Check if font permits embedding using fonttools."""
    try:
        from fonttools.ttLib import TTFont
    except ImportError:
        return {"error": "fonttools not installed"}
    
    try:
        ttfont = TTFont(font_path)
        os2 = ttfont.get("OS/2")
        
        if not os2:
            return {"embeddable": False, "reason": "No OS/2 table"}
        
        # fsType bits (https://docs.microsoft.com/en-us/typography/opentype/spec/os2#fstype)
        fs_type = os2.fsType
        
        # Bit 0: Installable embedding
        # Bit 1: Restricted license embedding
        # Bit 2: Preview & print embedding
        # Bit 3: Editable embedding
        
        if fs_type == 0:
            return {"embeddable": True, "level": "installable", "fsType": fs_type}
        elif fs_type & 0x0002:  # Bit 1
            return {"embeddable": True, "level": "restricted", "fsType": fs_type}
        elif fs_type & 0x0004:  # Bit 2
            return {"embeddable": True, "level": "preview_print", "fsType": fs_type}
        elif fs_type & 0x0008:  # Bit 3
            return {"embeddable": True, "level": "editable", "fsType": fs_type}
        else:
            return {"embeddable": False, "reason": f"fsType={fs_type} prohibits embedding", "fsType": fs_type}
            
    except Exception as e:
        return {"error": str(e)}

def generate_fallback_chain(primary: str, category: str = "sans-serif") -> str:
    """Generate CSS font-family fallback chain."""
    
    fallbacks = {
        "sans-serif": [
            "Inter", "system-ui", "-apple-system", "BlinkMacSystemFont",
            "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"
        ],
        "serif": [
            "Fraunces", "Georgia", "Cambria", "Times New Roman", "serif"
        ],
        "monospace": [
            "JetBrains Mono", "Fira Code", "SF Mono", "Monaco", "Consolas", "monospace"
        ],
        "display": [
            "Syne", "Space Grotesk", "Outfit", "Inter", "sans-serif"
        ],
    }
    
    chain = fallbacks.get(category, fallbacks["sans-serif"])
    
    # Insert primary at front if not already present
    if primary not in chain:
        chain = [primary] + chain
    
    return ", ".join(f'"{f}"' if " " in f else f for f in chain)

def subset_font(font_path: Path, text: str, output_path: Path) -> bool:
    """Subset font to only include glyphs needed for text."""
    try:
        from fonttools.subset import Subsetter, Options
        from fonttools.ttLib import TTFont
    except ImportError:
        print("fonttools not installed")
        return False
    
    try:
        options = Options()
        options.layout_features = "*"
        options.notdef_outline = True
        options.recalc_bounds = True
        options.recalc_timestamp = True
        options.canonical_order = True
        
        font = TTFont(font_path)
        subsetter = Subsetter(options=options)
        subsetter.populate(text=text)
        subsetter.subset(font)
        font.save(output_path)
        return True
    except Exception as e:
        print(f"Subset failed: {e}")
        return False


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    
    cmd = sys.argv[1]
    
    if cmd == "list-system":
        fonts = list_system_fonts()
        for f in sorted(fonts, key=lambda x: x["name"].lower()):
            print(f"{f['name']} ({f['ext']}) -> {f['path']}")
    
    elif cmd == "check-embedding":
        if len(sys.argv) < 3:
            print("Usage: python font_utils.py check-embedding <font_path>")
            sys.exit(1)
        result = check_font_embedding(Path(sys.argv[2]))
        print(result)
    
    elif cmd == "fallback-chain":
        primary = sys.argv[2] if len(sys.argv) > 2 else "Inter"
        category = sys.argv[3] if len(sys.argv) > 3 else "sans-serif"
        print(generate_fallback_chain(primary, category))
    
    elif cmd == "subset":
        if len(sys.argv) < 5:
            print("Usage: python font_utils.py subset <font_path> <text> <output_path>")
            sys.exit(1)
        ok = subset_font(Path(sys.argv[2]), sys.argv[3], Path(sys.argv[4]))
        print("Success" if ok else "Failed")
    
    else:
        print(f"Unknown command: {cmd}")
        sys.exit(1)
