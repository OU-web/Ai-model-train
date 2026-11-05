#!/usr/bin/env python3
"""Create a new organised project under projects/.

Robotics projects use the PlatformIO layout (src, include, lib, test)
so `pio` commands and the VS Code PlatformIO extension work out of the box.
"""
import argparse, json, re, datetime, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
LAYOUTS = {
    "web":      ["src", "public", "assets", "resources", "docs"],
    "motion":   ["src", "assets/images", "assets/audio", "renders", "resources", "docs"],
    "robotics": ["src", "include", "lib", "test", "hardware", "resources", "docs"],
    "general":  ["src", "assets", "resources", "docs"],
}

# board id -> PlatformIO platform
BOARDS = {
    "esp32dev": "espressif32",
    "esp32-s3-devkitc-1": "espressif32",
    "uno": "atmelavr",
    "nanoatmega328": "atmelavr",
    "megaatmega2560": "atmelavr",
}

PIO_GITIGNORE = """.pio
.vscode/.browse.c_cpp.db*
.vscode/c_cpp_properties.json
.vscode/launch.json
.vscode/ipch
"""

MAIN_CPP = """#include <Arduino.h>

void setup() {
  Serial.begin(115200);
  Serial.println("boot ok");
}

void loop() {
  // TODO: keep hardware access in drivers (lib/ or src/drivers) and logic separate.
}
"""

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "project"

def main():
    p = argparse.ArgumentParser()
    p.add_argument("name")
    p.add_argument("--type", choices=LAYOUTS, default="general")
    p.add_argument("--board", help="robotics only: PlatformIO board id, e.g. esp32dev, uno")
    a = p.parse_args()
    name = slug(a.name)
    d = ROOT / "projects" / name
    if d.exists():
        print(f"EXISTS: projects/{name}"); sys.exit(1)
    for sub in LAYOUTS[a.type]:
        (d / sub).mkdir(parents=True)
    meta = {"name": name, "type": a.type, "created": datetime.date.today().isoformat()}
    if a.type == "robotics":
        (d / ".gitignore").write_text(PIO_GITIGNORE)
        (d / "hardware" / "pinout.md").write_text("# Pinout\n\n| Pin | Connected to | Notes |\n|---|---|---|\n")
        if a.board and a.board in BOARDS:
            meta["board"] = a.board
            (d / "platformio.ini").write_text(
                f"; Pin the platform version after the first successful build.\n"
                f"[env:{a.board}]\nplatform = {BOARDS[a.board]}\nboard = {a.board}\n"
                f"framework = arduino\nmonitor_speed = 115200\n")
            (d / "src" / "main.cpp").write_text(MAIN_CPP)
        else:
            print("NOTE: no known --board given; run `pio project init --board <id>` inside the project.")
    (d / "project.json").write_text(json.dumps(meta, indent=2))
    (d / "README.md").write_text(f"# {name}\n\nType: {a.type}\n\n## Goal\n\n## Structure\n\n## How to run\n")
    (d / "notes.md").write_text("# Notes\n\n## Done\n\n## Next\n")
    print(f"CREATED: projects/{name} ({a.type})")

main()
