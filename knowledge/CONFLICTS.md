# Conflicts, Duplicates and Outdated Advice

This document tracks inconsistencies found in the `archive/old-codex/` repository structure and documentation.

## Duplicates
- **Creative Studio Duplicate**: The folder `.agents/skills/creative-studio` is an exact file-for-file duplicate of `creative-studio-skill`.
- **Project Template Duplicates**: `projects/` contains 24 projects that appear to be instantiations of the 8 canonical templates found in `templates/`.
- **Template Multiplicity**: Same templates exist in both `projects/` and `templates/` folders.

## Path/Naming Contradictions
- **`scripts/new_project.py` vs `tools/new-project.py`**: Root `CLAUDE.md` mentions `scripts/new_project.py`, but the file is located at `tools/new-project.py` (hyphen vs underscore, tools vs scripts directory).

## Technical Disagreements
- **CMake Version**: `test-cpp` template specifies "CMake 3.20+", which may be out of date.
- **Motion Canvas vs Remotion**: Two competing motion graphics templates exist without clear guidance on when to choose one over the other.

## Data Quality Issues
- **Legacy Encodings**: Numerous `AGENTS.md` files are encoded in non-UTF-8 formats (Windows-1252/Shift-JIS/GBK), leading to character corruption () in the workspace.
- **Hardcoded Secrets/APIs**: Remotion documentation contains a raw Algolia API key (`3e42dbd4f895fe93ff5cf40d860c4a85`) and application ID.
- **Untracked Test Outputs**: Test results (e.g., `tests/f1-presentation`) are checked into the repository.
