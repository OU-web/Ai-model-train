"""Render terminal output text to PNG screenshots."""
from PIL import Image, ImageDraw, ImageFont
import textwrap
import os

FONT_PATH = r"C:\Windows\Fonts\consola.ttf"
OUT = r"D:\AI model\claude-workspace\projects\calorie-tracker\_work\screens"
os.makedirs(OUT, exist_ok=True)

def make_screenshot(text, filename, width=900, bg=(30,30,30), fg=(220,220,220), title=None):
    font = ImageFont.truetype(FONT_PATH, 15)
    line_h = font.getmetrics()[0] + font.getmetrics()[1]
    lines = text.split("\n")
    wrapped = []
    for ln in lines:
        if ln.strip() == "":
            wrapped.append("")
            continue
        max_chars = max(1, int((width - 40) / 9.2))
        wrapped.extend(textwrap.wrap(ln, max_chars) or [""])
    n = len(wrapped)
    h = 60 + n * line_h + 40
    im = Image.new("RGB", (width, h), bg)
    draw = ImageDraw.Draw(im)
    if title:
        tf = ImageFont.truetype(FONT_PATH, 16)
        draw.text((width//2, 14), title, fill=(255,200,100), font=tf, anchor="mt")
    y = 50
    for ln in wrapped:
        draw.text((20, y), ln, fill=fg, font=font)
        y += line_h
    im.save(os.path.join(OUT, filename))
    print(f"Saved {filename} ({width}x{h})")

# Read the full output and normalize line endings
with open(r"D:\AI model\claude-workspace\projects\calorie-tracker\_work\full_output.txt", "rb") as f:
    raw = f.read().decode("utf-8", errors="replace")
full = raw.replace("\r\n", "\n").replace("\r", "\n")

sections = full.split("==================================================\n         CALORIE TRACKER (SQLite)\n==================================================")

# Section 0: before first menu (seed message)
sec0 = sections[0].strip()
if sec0:
    make_screenshot(sec0, "00_seed.png", title="Seeding Demo Foods")

# Each subsequent section starts with menu + choice + output
for i, sec in enumerate(sections[1:], 1):
    sec = sec.strip()
    if not sec:
        continue
    lines = sec.split("\n")
    # Find the "Choice (0-7):" line to split menu from output
    choice_idx = None
    for j, ln in enumerate(lines):
        if "Choice (0-7):" in ln:
            choice_idx = j
            break
    if choice_idx is None:
        continue
    menu_block = "\n".join(lines[:choice_idx])
    rest = "\n".join(lines[choice_idx:])
    if "Choice (0-7):" in rest:
        idx = rest.index("Choice (0-7):")
        prompt_line = rest[:idx+len("Choice (0-7):")]
        output = rest[idx+len("Choice (0-7):"):].strip()
    else:
        prompt_line = ""
        output = rest.strip()

    if output:
        block = menu_block + "\n" + prompt_line + "\n" + output
        make_screenshot(block, f"sec_{i:02d}.png", title=f"Output {i}")

# Combined screenshot of all outputs
all_outputs = []
for i, sec in enumerate(sections[1:], 1):
    sec = sec.strip()
    if not sec:
        continue
    lines = sec.split("\n")
    choice_idx = None
    for j, ln in enumerate(lines):
        if "Choice (0-7):" in ln:
            choice_idx = j
            break
    if choice_idx is None:
        continue
    rest = "\n".join(lines[choice_idx:])
    if "Choice (0-7):" in rest:
        idx = rest.index("Choice (0-7):")
        output = rest[idx+len("Choice (0-7):"):].strip()
        if output:
            all_outputs.append(f"--- Menu Option {i} ---\n{output}")

combined = "\n\n".join(all_outputs)
make_screenshot(combined, "combined_all.png", width=1000, title="All Outputs")