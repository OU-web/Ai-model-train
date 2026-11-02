# SUMMARY FOR CLAUDE

## 1. COUNTS
*   **Total .md files:** 436
*   **Total subfolders:** 503
*   **Other file types:**
    *   **Configuration/Scripts:** .json (58), .js (26), .py (41), .ts (29), .tsx (43), .mjs (17), .yaml (52), .toml (5), .ini (4), .example (17), .html (6), .css (6), .yaml (52)
    *   **Media/Visual:** .png (13), .svg (50), .mp4 (3), .mp3 (2), .pptx (5), .pdf (2)
    *   **Binary/Build:** .o (61), .bin (3), .elf (1), .a (1), .map (1), .checksum (1), .dblite (1)
    *   **Data:** .geojson (8)
    *   **Headers:** .h (3), .hpp (5), .cpp (17)
    *   **Other:** .meta (2), .0 (1)

## 2. TREE
*   **archive/**: Contains legacy project templates and historical knowledge codex.
*   **knowledge/**: Compiled summaries, tools, and inventory digests.
*   **projects/**: Active working directory for new project instantiations.
*   **resources/**: Shared reference assets per domain (motion, robotics, web).
*   **scripts/**: Core project management tools (e.g., `new_project.py`).
*   **.claude/**: Skill definitions, hooks, and configuration.

## 3. CONFLICTS
*   **Duplicates**: Creative Studio skill appears in two locations. Project templates in `projects/` are redundant instances of `templates/`.
*   **Pathing**: `CLAUDE.md` specifies `scripts/new_project.py`, but it resides at `tools/new-project.py` in the archive.
*   **Technical**: CMake version (3.20+) is potentially outdated. Competing motion templates (Motion Canvas vs. Remotion) lack selection guidance.
*   **Security/Quality**: Plaintext Algolia API keys and app IDs (`[REDACTED]`) exist in Remotion docs. AGENTS.md files contain legacy encoding errors. Test outputs are incorrectly checked into the repository.

## 4. TOOLS
| Tool/Plugin | Purpose | Domain |
| :--- | :--- | :--- |
| **python-pptx/docx/reportlab** | Document production | Creative Studio |
| **Remotion/Motion Canvas** | Code-driven motion | Motion Graphics |
| **PlatformIO** | ESP32/Arduino development | Robotics |
| **CMake/pytest/jest/Playwright** | Build/Testing | Dev/Engineering |
| **FFmpeg** | Media manipulation | Motion/Audio |

## 5. EXISTING SKILLS
*   **motion-graphics**: Motion, animation, video, kinetic text. Rules: Read `resources/`, plan timeline, keep assets local.
*   **project-scaffold**: Standardizes project initiation. Rules: Use kebab-case, run `new_project.py`, work only in `projects/`.
*   **robotics**: Robotics code (Arduino, ESP32, Pi, ROS). Rules: State hardware assumptions, separate logic/drivers, add E-stop.
*   **web-building**: Web app/landing page development. Rules: Default to semantic HTML, mobile-first, minimal dependencies.
*   **creative-studio**: Professional creative production (Office/PDF). Rules: Content drives design, avoid generic templates, validate output.
*   **Remotion Suite (11+ modules)**: Video generation logic. Key Rules: Preserve user changes, start preview before rendering, drive animations via `useCurrentFrame()`.

## 6. CINEMATIC WEB
Teaches code-driven motion through Remotion and Motion Canvas (Vite/TS).
*   **Stack**: Remotion (React), GSAP, Lottie, Three.js.
*   **Techniques**: Inline interpolations, functional component extraction, `useCurrentFrame()`, `staticFile()` for assets.
*   **Rules**: "Content must drive the design, not the other way around." "Keep editable values inline." "Use `Easing.bezier()` for timing."
*   **Performance**: Use `HtmlInCanvas` for heavy DOM groups; keep frame subscriptions in narrow components to avoid massive re-renders.

## 7. MOTION GRAPHICS + AUDIO
*   **Tools**: Remotion (React), Mediabunny (browser audio/video).
*   **Audio**: Importing via `<Audio>`, `trimBefore`/`durationInFrames` for timing. `playbackRate` for speed.
*   **Visuals**: Use `<AnimatedImage>` for GIFs/APNG/WebP.
*   **Workflow**: Plan timing (scenes, fps) before coding. Use the Studio preview to steer progress. Render only when explicitly asked.
*   **SFX**: Large library of hosted sound effects (e.g., `[REDACTED]/whoosh.wav`).

## 8. ROBOTICS
*   **Hardware**: ESP32, Arduino, Raspberry Pi.
*   **Languages**: C++, Python.
*   **Libraries**: PlatformIO, native frameworks.
*   **Patterns**: Decouple hardware drivers from logic (enable simulation).
*   **Safety**: Always include limits, timeouts, and an E-stop in motor code.

## 9. GAPS
*   **Dependency Management**: Templates lack version pinning (no `requirements.txt` or `package.json` locking).
*   **Encoding**: AGENTS.md files contain corrupted text due to encoding mismatches.
*   **Tooling Contradictions**: Script naming and location mismatch between root instructions and archive files.
*   **Outdated**: CMake v3.20 references.

## 10. TOP 15 RULES
1. Work ONLY in the workspace folder.
2. Content must drive the design; never force generic templates.
3. No hardcoded secrets; use `.env` files.
4. Keep files small; clearly named; avoid root clutter.
5. Create new projects via `python scripts/new_project.py`.
6. Plan timeline (scenes/fps/duration) before coding motion.
7. Separate hardware drivers from logic in robotics.
8. Safety first: include E-stop in all motor code.
9. Drive animations with `useCurrentFrame()` and `interpolate()`.
10. Default to semantic HTML; ask before adding frameworks.
11. Inspect final output (alignment, typography) before delivery.
12. Preserve user changes; don't overwrite surprising edits.
13. Keep tests fast, deterministic, and mirroring `src/`.
14. Use imperative mood in commit messages.
15. Ask before deleting files or running destructive commands.
