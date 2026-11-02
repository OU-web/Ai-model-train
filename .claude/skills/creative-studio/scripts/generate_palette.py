#!/usr/bin/env python3
"""
Generate accessible colour palettes from a seed colour.
Usage: python generate_palette.py "#2563EB" [--format json|css|scss|python]
"""

import sys
import json
import colorsys
from pathlib import Path
from typing import Dict, List

def hex_to_hls(hex_color: str) -> tuple:
    """Convert hex to HLS (hue, lightness, saturation)."""
    hex_color = hex_color.lstrip("#")
    r, g, b = tuple(int(hex_color[i:i+2], 16) / 255 for i in (0, 2, 4))
    return colorsys.rgb_to_hls(r, g, b)

def hls_to_hex(h: float, l: float, s: float) -> str:
    """Convert HLS to hex."""
    r, g, b = colorsys.hls_to_rgb(h, l, s)
    return f"#{int(r*255):02X}{int(g*255):02X}{int(b*255):02X}"

def wcag_contrast(fg: str, bg: str) -> float:
    """Calculate WCAG contrast ratio between two hex colours."""
    def luminance(hex_color: str) -> float:
        hex_color = hex_color.lstrip("#")
        r, g, b = tuple(int(hex_color[i:i+2], 16) / 255 for i in (0, 2, 4))
        # sRGB to linear
        def lin(c):
            return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
        r, g, b = lin(r), lin(g), lin(b)
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
    
    l1 = luminance(fg)
    l2 = luminance(bg)
    lighter = max(l1, l2)
    darker = min(l1, l2)
    return (lighter + 0.05) / (darker + 0.05)

def generate_palette(seed: str) -> Dict:
    """Generate a full accessible palette from seed colour."""
    seed = seed.lstrip("#")
    h, l, s = hex_to_hls(seed)
    
    # Primary variations
    primary = f"#{seed.upper()}"
    primary_light = hls_to_hex(h, min(l + 0.18, 0.85), min(s * 1.1, 1.0))
    primary_dark = hls_to_hex(h, max(l - 0.18, 0.12), min(s * 1.1, 1.0))
    
    # Secondary (analogous - shift hue by ~30°)
    sec_h = (h + 0.083) % 1.0  # ~30 degrees
    secondary = hls_to_hex(sec_h, 0.48, 0.75)
    secondary_light = hls_to_hex(sec_h, 0.65, 0.7)
    secondary_dark = hls_to_hex(sec_h, 0.35, 0.8)
    
    # Accent (complementary - shift hue by 180°)
    acc_h = (h + 0.5) % 1.0
    accent = hls_to_hex(acc_h, 0.52, 0.85)
    accent_light = hls_to_hex(acc_h, 0.68, 0.8)
    accent_dark = hls_to_hex(acc_h, 0.38, 0.9)
    
    # Neutrals (cool gray)
    neutrals = {
        "900": "#111827",
        "800": "#1F2937",
        "700": "#374151",
        "600": "#4B5563",
        "500": "#6B7280",
        "400": "#9CA3AF",
        "300": "#D1D5DB",
        "200": "#E5E7EB",
        "100": "#F3F4F6",
        "50":  "#F9FAFB",
    }
    
    # Semantic colours
    semantic = {
        "success": "#059669",
        "success_light": "#10B981",
        "success_bg": "#D1FAE5",
        "warning": "#D97706",
        "warning_light": "#F59E0B",
        "warning_bg": "#FEF3C7",
        "error": "#DC2626",
        "error_light": "#EF4444",
        "error_bg": "#FEE2E2",
        "info": "#2563EB",
        "info_light": "#3B82F6",
        "info_bg": "#DBEAFE",
    }
    
    # Verify text contrast on primary backgrounds
    text_on_primary = "#FFFFFF" if wcag_contrast("#FFFFFF", primary) >= 4.5 else "#111827"
    text_on_secondary = "#FFFFFF" if wcag_contrast("#FFFFFF", secondary) >= 4.5 else "#111827"
    text_on_accent = "#111827" if wcag_contrast("#111827", accent) >= 4.5 else "#FFFFFF"
    
    return {
        "seed": primary,
        "primary": primary,
        "primary_light": primary_light,
        "primary_dark": primary_dark,
        "text_on_primary": text_on_primary,
        "secondary": secondary,
        "secondary_light": secondary_light,
        "secondary_dark": secondary_dark,
        "text_on_secondary": text_on_secondary,
        "accent": accent,
        "accent_light": accent_light,
        "accent_dark": accent_dark,
        "text_on_accent": text_on_accent,
        "neutrals": neutrals,
        "semantic": semantic,
        "contrast_ratios": {
            "text_on_primary": round(wcag_contrast(text_on_primary, primary), 2),
            "text_on_secondary": round(wcag_contrast(text_on_secondary, secondary), 2),
            "text_on_accent": round(wcag_contrast(text_on_accent, accent), 2),
        }
    }

def format_json(palette: Dict) -> str:
    return json.dumps(palette, indent=2)

def format_css(palette: Dict) -> str:
    lines = [":root {"]
    for key, value in palette.items():
        if isinstance(value, dict):
            for sub_key, sub_val in value.items():
                lines.append(f"  --{key}-{sub_key}: {sub_val};")
        else:
            lines.append(f"  --{key}: {value};")
    lines.append("}")
    return "\n".join(lines)

def format_scss(palette: Dict) -> str:
    lines = []
    for key, value in palette.items():
        if isinstance(value, dict):
            for sub_key, sub_val in value.items():
                lines.append(f"${key}-{sub_key}: {sub_val};")
        else:
            lines.append(f"${key}: {value};")
    return "\n".join(lines)

def format_python(palette: Dict) -> str:
    lines = ["PALETTE = {"]
    for key, value in palette.items():
        if isinstance(value, dict):
            lines.append(f"    '{key}': {{")
            for sub_key, sub_val in value.items():
                lines.append(f"        '{sub_key}': '{sub_val}',")
            lines.append("    },")
        else:
            lines.append(f"    '{key}': '{value}',")
    lines.append("}")
    return "\n".join(lines)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python generate_palette.py <seed_hex> [--format json|css|scss|python]")
        print("Example: python generate_palette.py '#2563EB' --format python")
        sys.exit(1)
    
    seed = sys.argv[1]
    fmt = "json"
    
    if "--format" in sys.argv:
        idx = sys.argv.index("--format")
        if idx + 1 < len(sys.argv):
            fmt = sys.argv[idx + 1]
    
    palette = generate_palette(seed)
    
    if fmt == "json":
        output = format_json(palette)
    elif fmt == "css":
        output = format_css(palette)
    elif fmt == "scss":
        output = format_scss(palette)
    elif fmt == "python":
        output = format_python(palette)
    else:
        print(f"Unknown format: {fmt}")
        sys.exit(1)
    
    print(output)
