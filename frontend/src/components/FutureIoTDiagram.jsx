import React, { useState } from 'react';
import { Cpu, Wifi, Zap, Droplets, ShieldAlert, Server } from 'lucide-react';

const NODES = {
  pzem: {
    title: 'PZEM-004T Energy Meter',
    badge: 'AC Power Sensor',
    pins: 'UART RX2 = GPIO 16, TX2 = GPIO 17 (or ADC GPIO 34 in Wokwi)',
    payload: 'electricity_kwh (float), current_amps (float)',
    detail:
      'Non-invasive CT coil clamps around the room AC live wire to measure RMS current, voltage, and cumulative kWh without cutting mains wiring.',
  },
  water: {
    title: 'YF-S201 Water-Flow Sensor',
    badge: 'Hall-Effect Flow Sensor',
    pins: 'Pulse Signal = GPIO 4 (Interrupt) | VCC = 5V | GND = GND',
    payload: 'water_liters (float), flow_rate_lpm (float)',
    detail:
      'Inline water turbine generates hall-effect pulses proportional to liters/minute. ESP32 counts pulses every 10s to detect continuous tap leaks.',
  },
  esp32: {
    title: 'ESP32 DevKit v1 Microcontroller',
    badge: 'Edge Node',
    pins: 'GPIO 16/17 (PZEM), GPIO 4 (YF-S201), GPIO 26 (Relay Output)',
    payload: 'device_token = "esp32_demo_room_101"',
    detail:
      'Aggregates sensor readings every 10 seconds and dispatches authenticated JSON payloads over Wi-Fi; switches GPIO 26 relay if backend flags cutoff.',
  },
  wifi: {
    title: 'Campus Wi-Fi (HTTP / REST)',
    badge: '2.4 GHz Transport',
    pins: 'IEEE 802.11 b/g/n → HTTPS / HTTP POST',
    payload: 'Content-Type: application/json',
    detail:
      'Connects each room node directly to the FastAPI backend without custom MQTT brokers or extra hardware gateways.',
  },
  backend: {
    title: 'SmartHostel FastAPI + Isolation Forest',
    badge: 'Already Implemented in MVP',
    pins: 'POST /api/v1/iot/readings',
    payload: 'Returns { relay_state, anomaly_detected, decision }',
    detail:
      'Existing production endpoint in backend/routers/iot.py: stores reading in SQLite, runs Scikit-learn Isolation Forest, and creates Alert rows.',
  },
};

/**
 * Interactive Future Hardware Architecture Visualization.
 * Clearly labelled as FUTURE PHYSICAL IMPLEMENTATION — current MVP uses software simulation.
 */
const FutureIoTDiagram = () => {
  const [selectedId, setSelectedId] = useState('esp32');
  const [signalMode, setSignalMode] = useState('normal'); // 'normal' | 'cutoff'
  const selected = NODES[selectedId];

  return (
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 flex items-start gap-3">
        <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-950 text-xs font-bold uppercase tracking-wide mb-1">
            FUTURE PHYSICAL IMPLEMENTATION — NO PHYSICAL HARDWARE CONNECTED
          </span>
          <h2 className="text-lg font-bold text-slate-800">
            ESP32 + PZEM-004T Energy Meter + YF-S201 Water Sensor Architecture
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            The current college MVP runs 100% on FastAPI&apos;s software simulator and SQLite database. Click any component below
            to inspect how optional future physical hardware (or the Wokwi simulation under{' '}
            <code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs font-mono">docs/iot-simulation/</code>) connects to{' '}
            <code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs font-mono">POST /api/v1/iot/readings</code>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Interactive SVG Circuit / Architecture */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Cpu className="w-5 h-5 text-emerald-600" />
              Interactive Future-IoT Circuit &amp; Signal Flow (Click a Node)
            </h3>
            <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setSignalMode('normal')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  signalMode === 'normal' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-600'
                }`}
              >
                Normal Telemetry Flow
              </button>
              <button
                type="button"
                onClick={() => setSignalMode('cutoff')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  signalMode === 'cutoff' ? 'bg-red-600 text-white font-semibold' : 'text-slate-600'
                }`}
              >
                Anomaly Cutoff Flow
              </button>
            </div>
          </div>

          <svg viewBox="0 0 900 320" className="w-full h-auto bg-slate-950 rounded-xl p-3">
            {/* Watermark */}
            <text x="450" y="24" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="bold" letterSpacing="2">
              FUTURE PHYSICAL IMPLEMENTATION (WOKWI SIMULATION READY)
            </text>

            {/* Connections */}
            <line
              x1="210"
              y1="95"
              x2="295"
              y2="145"
              stroke={selectedId === 'pzem' || selectedId === 'esp32' ? '#fbbf24' : '#475569'}
              strokeWidth="3"
              strokeDasharray="6,4"
            />
            <line
              x1="210"
              y1="235"
              x2="295"
              y2="185"
              stroke={selectedId === 'water' || selectedId === 'esp32' ? '#60a5fa' : '#475569'}
              strokeWidth="3"
              strokeDasharray="6,4"
            />
            <line
              x1="475"
              y1="165"
              x2="545"
              y2="165"
              stroke={signalMode === 'cutoff' ? '#ef4444' : '#4ade80'}
              strokeWidth="3.5"
            />
            <line
              x1="665"
              y1="165"
              x2="725"
              y2="165"
              stroke={signalMode === 'cutoff' ? '#ef4444' : '#4ade80'}
              strokeWidth="3.5"
            />

            {/* PZEM-004T */}
            <g onClick={() => setSelectedId('pzem')} className="cursor-pointer">
              <rect
                x="25"
                y="50"
                width="185"
                height="90"
                rx="10"
                fill="#1e293b"
                stroke={selectedId === 'pzem' ? '#fde047' : '#f59e0b'}
                strokeWidth={selectedId === 'pzem' ? '3.5' : '2'}
              />
              <text x="117" y="82" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="bold">
                PZEM-004T
              </text>
              <text x="117" y="102" textAnchor="middle" fill="#cbd5e1" fontSize="11">
                Energy Meter (kWh / A)
              </text>
              <text x="117" y="122" textAnchor="middle" fill="#94a3b8" fontSize="10">
                UART GPIO 16 / 17
              </text>
            </g>

            {/* YF-S201 */}
            <g onClick={() => setSelectedId('water')} className="cursor-pointer">
              <rect
                x="25"
                y="190"
                width="185"
                height="90"
                rx="10"
                fill="#1e293b"
                stroke={selectedId === 'water' ? '#93c5fd' : '#3b82f6'}
                strokeWidth={selectedId === 'water' ? '3.5' : '2'}
              />
              <text x="117" y="222" textAnchor="middle" fill="#60a5fa" fontSize="13" fontWeight="bold">
                YF-S201 Sensor
              </text>
              <text x="117" y="242" textAnchor="middle" fill="#cbd5e1" fontSize="11">
                Water-Flow Sensor (L)
              </text>
              <text x="117" y="262" textAnchor="middle" fill="#94a3b8" fontSize="10">
                Interrupt GPIO 4
              </text>
            </g>

            {/* ESP32 */}
            <g onClick={() => setSelectedId('esp32')} className="cursor-pointer">
              <rect
                x="295"
                y="95"
                width="180"
                height="140"
                rx="12"
                fill="#0f172a"
                stroke={selectedId === 'esp32' ? '#86efac' : '#22c55e'}
                strokeWidth={selectedId === 'esp32' ? '3.5' : '2'}
              />
              <text x="385" y="130" textAnchor="middle" fill="#4ade80" fontSize="15" fontWeight="bold">
                ESP32
              </text>
              <text x="385" y="152" textAnchor="middle" fill="#e2e8f0" fontSize="11">
                DevKit v1 Controller
              </text>
              <text x="385" y="175" textAnchor="middle" fill="#94a3b8" fontSize="10">
                JSON Telemetry Builder
              </text>
              <rect
                x="320"
                y="192"
                width="130"
                height="26"
                rx="6"
                fill={signalMode === 'cutoff' ? '#7f1d1d' : '#14532d'}
              />
              <text
                x="385"
                y="209"
                textAnchor="middle"
                fill={signalMode === 'cutoff' ? '#fca5a5' : '#86efac'}
                fontSize="10"
                fontWeight="bold"
              >
                {signalMode === 'cutoff' ? 'GPIO 26: RELAY CUTOFF' : 'GPIO 26: RELAY ON'}
              </text>
            </g>

            {/* Wi-Fi */}
            <g onClick={() => setSelectedId('wifi')} className="cursor-pointer">
              <rect
                x="545"
                y="115"
                width="120"
                height="100"
                rx="12"
                fill="#1e293b"
                stroke={selectedId === 'wifi' ? '#67e8f9' : '#06b6d4'}
                strokeWidth={selectedId === 'wifi' ? '3.5' : '2'}
              />
              <text x="605" y="155" textAnchor="middle" fill="#22d3ee" fontSize="14" fontWeight="bold">
                Wi-Fi
              </text>
              <text x="605" y="176" textAnchor="middle" fill="#cbd5e1" fontSize="10">
                HTTP POST JSON
              </text>
              <text x="605" y="194" textAnchor="middle" fill="#94a3b8" fontSize="9">
                Every 10s
              </text>
            </g>

            {/* Backend */}
            <g onClick={() => setSelectedId('backend')} className="cursor-pointer">
              <rect
                x="725"
                y="95"
                width="155"
                height="140"
                rx="12"
                fill="#1e293b"
                stroke={selectedId === 'backend' ? '#d8b4fe' : '#a855f7'}
                strokeWidth={selectedId === 'backend' ? '3.5' : '2'}
              />
              <text x="802" y="128" textAnchor="middle" fill="#c084fc" fontSize="13" fontWeight="bold">
                FastAPI Backend
              </text>
              <text x="802" y="150" textAnchor="middle" fill="#e2e8f0" fontSize="10">
                /api/v1/iot/readings
              </text>
              <text x="802" y="172" textAnchor="middle" fill="#cbd5e1" fontSize="10">
                SQLite + Isolation Forest
              </text>
              <text
                x="802"
                y="204"
                textAnchor="middle"
                fill={signalMode === 'cutoff' ? '#f87171' : '#4ade80'}
                fontSize="10"
                fontWeight="bold"
              >
                {signalMode === 'cutoff' ? 'ALERT RAISED!' : 'Normal Baseline'}
              </text>
            </g>
          </svg>
        </div>

        {/* Component Inspector Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <span className="inline-block px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
              {selected.badge}
            </span>
            <h3 className="text-xl font-bold text-slate-800">{selected.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{selected.detail}</p>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div>
                <span className="font-bold text-slate-700">Interface / Pins:</span>
                <p className="font-mono text-slate-600 mt-0.5">{selected.pins}</p>
              </div>
              <div className="pt-1 border-t border-slate-200">
                <span className="font-bold text-slate-700">API Payload Mapping:</span>
                <p className="font-mono text-slate-600 mt-0.5">{selected.payload}</p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs space-y-1">
            <div className="font-bold text-blue-900 flex items-center gap-1.5">
              <Wifi className="w-4 h-4" /> Wokwi Simulation Starter Ready
            </div>
            <p className="text-blue-800">
              Load <code className="font-mono">docs/iot-simulation/diagram.json</code> and{' '}
              <code className="font-mono">docs/iot-simulation/sketch.ino</code> into Wokwi to test ESP32 Wi-Fi telemetry
              without buying physical parts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FutureIoTDiagram;
