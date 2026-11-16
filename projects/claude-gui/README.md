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

**GPU memory full:** When free VRAM drops below ~4 GB, Jarvis automatically switches to the small model (`qwen2.5:1.5b` by default). Configure these thresholds in `.env`:

| Variable | Default | Description |
|---|---|---|
| `JARVIS_MODEL` | `qwen3:8b` | Primary model |
| `JARVIS_SMALL_MODEL` | `qwen2.5:1.5b` | Fallback model when VRAM is low |
| `JARVIS_VRAM_THRESHOLD_MB` | `4000` | Free VRAM trigger (MB) |

See the [model-size table](#model-sizes) below for rough sizes.

**Port already in use:** `./stop.ps1` then `./start.ps1`. On Windows, stale processes sometimes linger — kill them manually if needed.

### Restarting Jarvis manually

To force-unload the model from GPU memory immediately:

```powershell
# Via curl (or any HTTP client):
curl -X POST http://127.0.0.1:8000/api/v1/jarvis/restart \
  -H "Origin: http://localhost:5173" \
  -H "X-API-TOKEN: <your-token>"
```

Or go to the Jarvis tab and click **Clear chat** — this clears the conversation but leaves the model loaded. Use the restart endpoint above to fully unload.

The model will reload on the next message, respecting your current `JARVIS_MODEL` setting. If free VRAM is now sufficient it loads the primary model; otherwise it falls back to `JARVIS_SMALL_MODEL`.

#### Model sizes (approximate, per family)

| Model | Est. MB |
|---|---|
| qwen2.5:0.5b / phi3.5-mini | 400–800 |
| qwen2.5:1.5b / llama3.2:1b | 800–1100 |
| qwen2.5:3b / llama3.2:3b | 2000–2100 |
| qwen2.5:7b / qwen3:8b / llama3.1:8b | 4600–5500 |
| qwen2.5:14b / deepseek-coder-v2-lite | 8000–9000 |
| qwen3:14b / gemma3:12b | 8000–9000 |
| mistral-nemo / mistral-large | 6000–24000 |
| qwq / deepseek-coder-v2 | 14000–24000 |
| llama3.1:70b | 40000 |
| llama3.1:405b | 230000 |