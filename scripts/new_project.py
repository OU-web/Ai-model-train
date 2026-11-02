#!/usr/bin/env python3
"""Create a new organised project under projects/."""
import argparse, json, re, datetime, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
LAYOUTS = {
    "web":      ["src", "public", "assets", "resources", "docs"],
    "motion":   ["src", "assets/images", "assets/audio", "renders", "resources", "docs"],
    "robotics": ["src", "firmware", "hardware", "tests", "resources", "docs"],
    "general":  ["src", "assets", "resources", "docs"],
}

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "project"

def main():
    p = argparse.ArgumentParser()
    p.add_argument("name")
    p.add_argument("--type", choices=LAYOUTS, default="general")
    a = p.parse_args()
    name = slug(a.name)
    d = ROOT / "projects" / name
    if d.exists():
        print(f"EXISTS: projects/{name}"); sys.exit(1)
    for sub in LAYOUTS[a.type]:
        (d / sub).mkdir(parents=True)
    meta = {"name": name, "type": a.type, "created": datetime.date.today().isoformat()}
    (d / "project.json").write_text(json.dumps(meta, indent=2))
    (d / "README.md").write_text(f"# {name}\n\nType: {a.type}\n\n## Goal\n\n## Structure\n\n## How to run\n")
    (d / "notes.md").write_text("# Notes\n\n## Done\n\n## Next\n")
    print(f"CREATED: projects/{name} ({a.type})")

main()
