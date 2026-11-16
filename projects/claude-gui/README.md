# claude-gui

Local AI workspace — single-command start, no cloud dependencies for Jarvis chat.

## How to run

```powershell
./start.ps1      # launches backend (8000) + Vite (5173), waits for ready
./stop.ps1       # stops both services
```

Then open http://localhost:5173/ in your browser.

Prerequisites:

- Python 3.10+ with virtualenv active (`pip install -r requirements.txt` or `python -m venv .venv`)
- Node.js 18+ and `npm install` in the project root
- Ollama running locally with at least one model pulled (e.g. `ollama pull qwen2.5:8b`)

## Troubleshooting

**Ollama down:** Jarvis and coding-agent will show "offline" on the dashboard. Start Ollama first (`ollama serve`) and reload.

**Gateway down:** If using the G0 SDK, ensure `GATEWAY_URL` is set in `.env` and reachable from this machine.

**GPU memory full:** The coding agent auto-falls back to a smaller model when VRAM is low. Check model size settings in Settings.

**Port already in use:** `./stop.ps1` then `./start.ps1`. On Windows, stale processes sometimes linger — kill them manually if needed.