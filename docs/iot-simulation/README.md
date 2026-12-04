# Future Physical Implementation — Wokwi IoT Simulation Starter

> **Important:** This Wokwi simulation is for **FUTURE PHYSICAL IMPLEMENTATION** reference only. The SmartHostel MVP runs completely on software simulation + SQLite without requiring physical ESP32 hardware.

## Components Simulated
1. **ESP32 DevKit v1** (`wokwi-esp32-devkit-v1`) — Wi-Fi microcontroller posting JSON telemetry every 10 seconds.
2. **PZEM-004T Proxy (`D34`)** — Potentiometer simulating AC electricity load (`0.0` – `5.5 kWh`).
3. **YF-S201 Proxy (`D35`)** — Potentiometer simulating water flow (`0.0` – `160.0 L`).
4. **Relay LED (`D26` + 220Ω resistor)** — Reflects `relay_state` returned by `POST /api/v1/iot/readings`.

## How to Run in Wokwi
1. Open [https://wokwi.com/projects/new/esp32](https://wokwi.com/projects/new/esp32).
2. Replace `diagram.json` with [diagram.json](diagram.json) and `sketch.ino` with [sketch.ino](sketch.ino).
3. Update `serverUrl` in `sketch.ino` to a public tunnel URL (such as ngrok or Cloudflare Tunnel) forwarding to `http://127.0.0.1:8000/api/v1/iot/readings`.
4. Start the simulation and adjust the potentiometers to inspect Serial telemetry or send spikes to the backend.

## Verified Limitations (Observed on Wokwi Cloud)
- **Localhost / Private LAN Unreachable:** Wokwi compiles and boots the firmware cleanly on Wokwi's build server, but Wokwi's cloud runner cannot connect directly to `127.0.0.1:8000` or private LAN IPs (`HTTP POST code: -1 error: connection refused`) without a public tunnel or Wokwi Private Gateway.
- **Sandboxed Webview Wi-Fi Gateway:** In restricted browser environments where `wss://netwi.wokwi.com/` is blocked, `Wokwi-GUEST` remains at `WiFi.status() == 0`; `sketch.ino` uses an 8-second Wi-Fi timeout so Serial Monitor still outputs live potentiometer telemetry payloads instead of hanging.
