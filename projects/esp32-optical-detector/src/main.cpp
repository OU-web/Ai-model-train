#include <WiFi.h>
#include <ESPAsyncWebServer.h>
#include <Adafruit_TCS34725.h>

// Wi-Fi credentials live in src/secrets.h (git-ignored). Copy secrets.example.h to secrets.h and fill it in.
#include "secrets.h"
const char* ssid = WIFI_SSID;
const char* password = WIFI_PASSWORD;

AsyncWebServer server(80);
Adafruit_TCS34725 tcs = Adafruit_TCS34725(TCS34725_INTEGRATIONTIME_24MS, TCS34725_GAIN_16X);

const int IR_PIN = 35;

void setup() {
  Serial.begin(115200);

  if (!tcs.begin()) {
    Serial.println("TCS34725 not found!");
  }

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected. IP: ");
  Serial.println(WiFi.localIP());

  server.on("/data", HTTP_GET, [](AsyncWebServerRequest *request){
    uint16_t r, g, b, c;
    tcs.getRawData(&r, &g, &b, &c);
    int ir = analogRead(IR_PIN);

    String json = "{";
    json += "\"r\":" + String(r) + ",";
    json += "\"g\":" + String(g) + ",";
    json += "\"b\":" + String(b) + ",";
    json += "\"c\":" + String(c) + ",";
    json += "\"ir\":" + String(ir);
    json += "}";
    request->send(200, "application/json", json);
  });

  server.on("/", HTTP_GET, [](AsyncWebServerRequest *request){
    request->send(200, "text/html", R"rawliteral(
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>OPTIC // QUANTUM NEXUS</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Rajdhani:wght@500;700&family=Share+Tech+Mono&display=swap');

        :root {
            --bg: #050508;
            --panel: rgba(12, 12, 20, 0.85);
            --border: rgba(255, 255, 255, 0.08);
            --neon-red: #ff2a5f;
            --neon-green: #00ff88;
            --neon-blue: #00d2ff;
            --neon-ir: #ffaa00;
            --text: #c0c0d0;
            --glow-red: 0 0 20px rgba(255, 42, 95, 0.3);
            --glow-green: 0 0 20px rgba(0, 255, 136, 0.3);
            --glow-blue: 0 0 20px rgba(0, 210, 255, 0.3);
        }

        * { box-sizing: border-box; }
        body {
            font-family: 'Share Tech Mono', monospace;
            background: var(--bg);
            color: var(--text);
            margin: 0;
            padding: 20px;
            min-height: 100vh;
            overflow-x: hidden;
            background-image: radial-gradient(circle at 50% 20%, #101026 0%, #050508 80%);
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid var(--border);
            padding-bottom: 15px;
            margin-bottom: 25px;
        }

        .header h1 {
            font-family: 'Cinzel', serif;
            margin: 0;
            font-size: 22px;
            letter-spacing: 6px;
            color: #fff;
            text-shadow: 0 0 10px rgba(255,255,255,0.2);
        }

        .mode-switch {
            display: flex;
            background: var(--panel);
            border: 1px solid var(--border);
            border-radius: 4px;
            padding: 4px;
            gap: 4px;
        }

        .mode-btn {
            background: transparent;
            border: none;
            color: #666;
            padding: 8px 18px;
            font-family: 'Rajdhani', sans-serif;
            font-weight: 700;
            font-size: 11px;
            letter-spacing: 2px;
            cursor: pointer;
            transition: 0.3s;
            border-radius: 2px;
        }

        .mode-btn.active {
            background: #fff;
            color: #000;
            box-shadow: 0 0 15px rgba(255,255,255,0.3);
        }

        .workspace {
            display: grid;
            grid-template-columns: 320px 1fr;
            gap: 20px;
        }
        @media(max-width: 900px) { .workspace { grid-template-columns: 1fr; } }

        .cards-col { display: flex; flex-direction: column; gap: 12px; }

        .metric-card {
            background: var(--panel);
            border: 1px solid var(--border);
            border-radius: 6px;
            padding: 15px;
            position: relative;
            overflow: hidden;
            backdrop-filter: blur(10px);
            transition: 0.3s;
        }
        .metric-card:hover { border-color: rgba(255,255,255,0.2); transform: translateY(-2px); }
        .metric-card::before {
            content: ''; position: absolute; top: 0; left: 0; width: 3px; height: 100%;
        }
        .metric-card.r::before { background: var(--neon-red); box-shadow: var(--glow-red); }
        .metric-card.g::before { background: var(--neon-green); box-shadow: var(--glow-green); }
        .metric-card.b::before { background: var(--neon-blue); box-shadow: var(--glow-blue); }
        .metric-card.ir::before { background: var(--neon-ir); }

        .m-label { font-size: 9px; text-transform: uppercase; letter-spacing: 2px; color: #777; margin-bottom: 6px; display: block; }
        .m-val { font-family: 'Rajdhani', sans-serif; font-size: 34px; font-weight: 700; color: #fff; }
        .m-sub { font-size: 10px; color: #555; display: flex; justify-content: space-between; margin-top: 4px; }

        .view-section {
            background: var(--panel);
            border: 1px solid var(--border);
            border-radius: 6px;
            padding: 20px;
            display: flex;
            flex-direction: column;
            gap: 15px;
            min-height: 520px;
            backdrop-filter: blur(10px);
        }

        .controls-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;
        }

        .toggles { display: flex; gap: 6px; }
        .t-btn {
            background: transparent;
            border: 1px solid var(--border);
            padding: 6px 14px;
            font-size: 10px;
            font-family: 'Rajdhani', sans-serif;
            font-weight: 700;
            letter-spacing: 1px;
            cursor: pointer;
            border-radius: 3px;
            transition: 0.2s;
            color: #555;
        }
        .t-btn.r.active { border-color: var(--neon-red); color: var(--neon-red); background: rgba(255,42,95,0.05); }
        .t-btn.g.active { border-color: var(--neon-green); color: var(--neon-green); background: rgba(0,255,136,0.05); }
        .t-btn.b.active { border-color: var(--neon-blue); color: var(--neon-blue); background: rgba(0,210,255,0.05); }
        .t-btn.ir.active { border-color: var(--neon-ir); color: var(--neon-ir); background: rgba(255,170,0,0.05); }

        .display-container {
            position: relative;
            flex-grow: 1;
            width: 100%;
            min-height: 400px;
        }

        .display-container canvas {
            width: 100% !important;
            height: 100% !important;
            display: block;
        }

        .physics-panel {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
            gap: 10px;
            background: rgba(0,0,0,0.3);
            border: 1px solid var(--border);
            padding: 12px;
            border-radius: 4px;
        }
        .p-box label { font-size: 8px; color: #666; text-transform: uppercase; letter-spacing: 1px; display: block; }
        .p-box div { font-family: 'Rajdhani', sans-serif; font-size: 15px; font-weight: 700; color: #fff; margin-top: 2px; }

        .footer {
            margin-top: 25px;
            border-top: 1px solid var(--border);
            padding-top: 15px;
            display: flex;
            justify-content: space-between;
            font-size: 9px;
            color: #444;
            letter-spacing: 2px;
        }

        /* Hidden helper for view switching */
        .hidden { display: none !important; }
    </style>
</head>
<body>

    <div class="header">
        <div>
            <h1>OPTIC // LAB</h1>
            <div style="font-size: 9px; letter-spacing: 3px; color: var(--neon-blue); margin-top: 4px;">CBSE CLASS 11-12 SPECTROSCOPIC & WAVE ANALYSER</div>
        </div>
        <div class="mode-switch">
            <button class="mode-btn active" id="btn-graph" onclick="switchMode('graph')">OSCILLOSCOPE GRAPH</button>
            <button class="mode-btn" id="btn-wave" onclick="switchMode('wave')">PURE WAVES</button>
        </div>
    </div>

    <div class="workspace">
        <div class="cards-col">
            <div class="metric-card r">
                <span class="m-label">Red Spectrum (620nm)</span>
                <div class="m-val" id="val-r">0</div>
                <div class="m-sub"><span>Amplitude</span><span>ADC 16-bit</span></div>
            </div>

            <div class="metric-card g">
                <span class="m-label">Green Spectrum (530nm)</span>
                <div class="m-val" id="val-g">0</div>
                <div class="m-sub"><span>Amplitude</span><span>ADC 16-bit</span></div>
            </div>

            <div class="metric-card b">
                <span class="m-label">Blue Spectrum (460nm)</span>
                <div class="m-val" id="val-b">0</div>
                <div class="m-sub"><span>Amplitude</span><span>ADC 16-bit</span></div>
            </div>

            <div class="metric-card ir">
                <span class="m-label">Infrared / Broadband</span>
                <div class="m-val" id="val-ir">0</div>
                <div class="m-sub"><span>BPW34 Detector</span><span>Remote Signal</span></div>
            </div>
        </div>

        <div class="view-section">
            <div class="controls-row">
                <span class="m-label" style="margin:0" id="view-title">Real-Time Precision Oscilloscope</span>
                <div class="toggles">
                    <button class="t-btn r active" onclick="toggleDataset(0, this)">RED</button>
                    <button class="t-btn g active" onclick="toggleDataset(1, this)">GREEN</button>
                    <button class="t-btn b active" onclick="toggleDataset(2, this)">BLUE</button>
                    <button class="t-btn ir active" onclick="toggleDataset(3, this)">IR</button>
                </div>
            </div>

            <div class="display-container">
                <!-- Chart.js Graph View -->
                <canvas id="graphCanvas"></canvas>
                <!-- Pure Waves Canvas View -->
                <canvas id="waveCanvas" class="hidden"></canvas>
            </div>

            <div class="physics-panel">
                <div class="p-box">
                    <label>Dominant Photon</label>
                    <div id="phys-dom">--</div>
                </div>
                <div class="p-box">
                    <label>Frequency (ν)</label>
                    <div id="phys-freq">-- THz</div>
                </div>
                <div class="p-box">
                    <label>Energy (E = hν)</label>
                    <div id="phys-energy">-- eV</div>
                </div>
                <div class="p-box">
                    <label>De Broglie (λ)</label>
                    <div id="phys-wave">-- nm</div>
                </div>
            </div>
        </div>
    </div>

    <div class="footer">
        <span>SYSTEM: ONLINE (ESP32-DEV)</span>
        <span>SAMPLING RATE: 50HZ HIGH-PRECISION</span>
        <span>CBSE PHYSICS LAB MODULE v3.0</span>
    </div>

    <script>
        let currentMode = 'graph';
        const MAX_POINTS = 120;

        const dataBuffers = {
            r: new Array(MAX_POINTS).fill(0),
            g: new Array(MAX_POINTS).fill(0),
            b: new Array(MAX_POINTS).fill(0),
            ir: new Array(MAX_POINTS).fill(0)
        };

        // Initialize Chart.js
        const ctx = document.getElementById('graphCanvas').getContext('2d');
        const chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: new Array(MAX_POINTS).fill(''),
                datasets: [
                    { label: 'Red', data: dataBuffers.r, borderColor: '#ff2a5f', borderWidth: 2, pointRadius: 0, tension: 0.3, fill: true, backgroundColor: 'rgba(255,42,95,0.03)' },
                    { label: 'Green', data: dataBuffers.g, borderColor: '#00ff88', borderWidth: 2, pointRadius: 0, tension: 0.3, fill: true, backgroundColor: 'rgba(0,255,136,0.03)' },
                    { label: 'Blue', data: dataBuffers.b, borderColor: '#00d2ff', borderWidth: 2, pointRadius: 0, tension: 0.3, fill: true, backgroundColor: 'rgba(0,210,255,0.03)' },
                    { label: 'IR', data: dataBuffers.ir, borderColor: '#ffaa00', borderWidth: 1.5, pointRadius: 0, tension: 0.3 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        suggestedMax: 1000,
                        grid: { color: 'rgba(255,255,255,0.03)' },
                        ticks: { color: '#555', font: { size: 9, family: 'Share Tech Mono' } }
                    },
                    x: { display: false }
                },
                plugins: { legend: { display: false } }
            }
        });

        // Pure Waves Canvas Setup
        const waveCanvas = document.getElementById('waveCanvas');
        const waveCtx = waveCanvas.getContext('2d');
        let activeWaves = { r: true, g: true, b: true, ir: true };

        function switchMode(mode) {
            currentMode = mode;
            document.getElementById('btn-graph').classList.toggle('active', mode === 'graph');
            document.getElementById('btn-wave').classList.toggle('active', mode === 'wave');

            document.getElementById('graphCanvas').classList.toggle('hidden', mode === 'wave');
            document.getElementById('waveCanvas').classList.toggle('hidden', mode === 'graph');
            document.getElementById('view-title').innerText = mode === 'graph' ? 'Real-Time Precision Oscilloscope' : 'Pure Harmonic Waveform Viewer';
        }

        function toggleDataset(index, btn) {
            btn.classList.toggle('active');
            const keys = ['r', 'g', 'b', 'ir'];
            activeWaves[keys[index]] = btn.classList.contains('active');

            if (currentMode === 'graph') {
                const meta = chart.getDatasetMeta(index);
                meta.hidden = !activeWaves[keys[index]];
                chart.update();
            }
        }

        // Render Pure Harmonic Sine Waves - runs continuously
        function renderPureWaves() {
            // Always schedule next frame to keep loop alive
            requestAnimationFrame(renderPureWaves);

            // Only draw when in wave mode
            if (currentMode !== 'wave') return;

            waveCanvas.width = waveCanvas.offsetWidth;
            waveCanvas.height = waveCanvas.offsetHeight;

            waveCtx.fillStyle = '#0a0a14';
            waveCtx.fillRect(0, 0, waveCanvas.width, waveCanvas.height);

            // Draw grid lines
            waveCtx.strokeStyle = 'rgba(255,255,255,0.03)';
            waveCtx.lineWidth = 1;
            for(let y=0; y<waveCanvas.height; y+=40) {
                waveCtx.beginPath(); waveCtx.moveTo(0, y); waveCtx.lineTo(waveCanvas.width, y); waveCtx.stroke();
            }

            const time = Date.now() * 0.003;
            const centerY = waveCanvas.height / 2;

            const wavesToDraw = [
                { key: 'r', color: '#ff2a5f', val: dataBuffers.r[dataBuffers.r.length-1], freq: 0.02 },
                { key: 'g', color: '#00ff88', val: dataBuffers.g[dataBuffers.g.length-1], freq: 0.03 },
                { key: 'b', color: '#00d2ff', val: dataBuffers.b[dataBuffers.b.length-1], freq: 0.04 },
                { key: 'ir', color: '#ffaa00', val: dataBuffers.ir[dataBuffers.ir.length-1], freq: 0.015 }
            ];

            wavesToDraw.forEach(w => {
                if (!activeWaves[w.key]) return;

                waveCtx.strokeStyle = w.color;
                waveCtx.lineWidth = 2;
                waveCtx.beginPath();

                const amp = Math.max(10, (w.val / 1000) * (waveCanvas.height * 0.35));

                for (let x = 0; x < waveCanvas.width; x++) {
                    const y = centerY + Math.sin(x * w.freq + time) * amp;
                    if (x === 0) waveCtx.moveTo(x, y);
                    else waveCtx.lineTo(x, y);
                }
                waveCtx.stroke();
            });
        }

        requestAnimationFrame(renderPureWaves);

        // Fetch telemetry & update physics (CBSE Portions)
        async function poll() {
            try {
                const res = await fetch('/data');
                const d = await res.json();

                document.getElementById('val-r').innerText = d.r;
                document.getElementById('val-g').innerText = d.g;
                document.getElementById('val-b').innerText = d.b;
                document.getElementById('val-ir').innerText = d.ir;

                dataBuffers.r.push(d.r); dataBuffers.r.shift();
                dataBuffers.g.push(d.g); dataBuffers.g.shift();
                dataBuffers.b.push(d.b); dataBuffers.b.shift();
                dataBuffers.ir.push(d.ir); dataBuffers.ir.shift();

                if (currentMode === 'graph') {
                    chart.update('none');
                }

                // CBSE Physics Calculations
                const h = 6.626e-34;
                const c = 3e8;
                const eV = 1.602e-19;

                let maxVal = Math.max(d.r, d.g, d.b);
                let dom = "Ambient / None";
                let waveLen = 550; // nm

                if (maxVal > 10) {
                    if (maxVal === d.r) { dom = "Red Spectrum"; waveLen = 620; }
                    else if (maxVal === d.g) { dom = "Green Spectrum"; waveLen = 530; }
                    else if (maxVal === d.b) { dom = "Blue Spectrum"; waveLen = 460; }
                }

                const freq = c / (waveLen * 1e-9);
                const energy = (h * freq) / eV;

                document.getElementById('phys-dom').innerText = dom;
                document.getElementById('phys-freq').innerText = (freq / 1e12).toFixed(2) + " THz";
                document.getElementById('phys-energy').innerText = energy.toFixed(2) + " eV";
                document.getElementById('phys-wave').innerText = waveLen + " nm";

            } catch (e) {}
        }

        setInterval(poll, 60);
    </script>
</body>
</html>
)rawliteral");
  });

  server.begin();
}

void loop() {}
