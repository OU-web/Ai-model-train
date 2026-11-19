
## M6: Autonomy modes + file upload (backend only; do not touch the frontend)
Rules: small files (under ~150 lines each), write each file once, never use python -c, run tests only with
`python -m pytest projects/claude-gui/backend -q`. Pin new dependencies in backend/requirements.txt
(python-multipart, pypdf, python-docx are already installed).
- [ ] `app/agent/autonomy.py`: enum AutonomyMode (ask, auto, unrestricted) and a parser that defaults to ask.
      The task request gets `autonomy` (default "ask"), `confirm_unrestricted` (bool, default false) and `attachments` (list of relative paths).
      unrestricted WITHOUT confirm_unrestricted=true -> HTTP 400. Tests for every combination.
- [ ] `app/agent/denylist.py`: `check_bash(command, project_dir) -> (allowed: bool, reason: str)` for auto mode. Block: recursive/forced
      delete (rm -rf, del /s, rmdir /s, Remove-Item -Recurse), disk and format tools (format, diskpart, mkfs, dd), registry edits (reg add/delete,
      Set-ItemProperty on HKLM/HKCU), shutdown/restart, encoded or hidden PowerShell (-enc, -EncodedCommand, -WindowStyle Hidden),
      download-and-run pipes (curl|sh, iwr|iex, Invoke-Expression), network to non-local hosts (curl, wget, Invoke-WebRequest, Invoke-RestMethod,
      nc, ssh, scp, ftp to anything but 127.0.0.1/localhost), git push --force, any absolute path or `..` that resolves outside the project,
      and any reference to .env files. Allow normal dev commands (npm, python -m pytest, pip install, git status/add/commit/diff, dir, ls, type on project files).
      At least 30 test cases: both blocked and allowed, including tricky ones (quotes, && chains, mixed case, variable-style tricks).
- [ ] `permissions.decide(...)` takes the autonomy mode: ask = today's behaviour; auto = Bash runs without asking if check_bash allows it, otherwise deny with
      the reason; edits/reads stay limited to the project; unrestricted = allow everything. Existing tests keep passing.
- [ ] `runner.py`: map autonomy to ClaudeAgentOptions. Confirm the valid permission_mode values by reading the installed claude_agent_sdk source
      with Read/Grep (not python -c). unrestricted uses the bypass mode only when confirm_unrestricted is true.
- [ ] `app/agent/checkpoint.py`: before every run, in all modes, `git add -A -- projects/<name>` and commit "checkpoint: before agent run <task_id>"
      (allow-empty) in the workspace repo. Emit event `checkpoint` {commit} on success; if git is missing, the identity is not set or it fails, emit
      `checkpoint_failed` {reason} and continue. Never stage .env files. Test with a temporary git repo.
- [ ] `app/agent/uploads.py` and `POST /api/v1/coding-agent/upload` (multipart: project + files): saves to projects/<name>/inputs/. Sanitise names
      (strip any directory part, reject empty names, Windows reserved names CON PRN AUX NUL COM1-9 LPT1-9, trailing dots/spaces, max 100 chars;
      de-duplicate with a numeric suffix). Limits: 10 files, 25 MB each (count bytes while streaming, delete partial files on failure).
      Block .exe .dll .msi .bat .cmd .ps1 .scr .vbs .com .lnk. For .pdf (pypdf) and .docx (python-docx) also write <name>.txt with the extracted text.
      Response: list of {name, path (relative to the project), size, text_path or null}. Tests: traversal names (..\..\x, C:\x, /etc/passwd),
      reserved names, size and count limits, blocked types, docx extraction (create the sample in the test), duplicate names.
- [ ] Task prompt: validated `attachments` paths (must resolve inside projects/<name>/inputs/) are appended as "Attached files are in inputs/: <list>".
- [ ] Every route is covered by the existing token + Origin + Host checks; add tests for the two new routes (no token -> 401).
Done when: `python -m pytest projects/claude-gui/backend -q` passes and everything above is committed.
