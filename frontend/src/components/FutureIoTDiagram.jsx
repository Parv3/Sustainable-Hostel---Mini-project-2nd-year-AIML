import React, { useState } from 'react';
import { Cpu, Wifi, ShieldAlert } from 'lucide-react';

const NODES = {
  pzem: {
    title: 'PZEM-004T Energy Meter',
    badge: 'Future Physical AC Sensor',
    pins: 'UART RX2 = GPIO 16, TX2 = GPIO 17 (or Potentiometer D34 in Wokwi)',
    payload: 'electricity_kwh (float), current_amps (float)',
    detail:
      'Non-invasive CT coil clamps around the room AC live wire to measure RMS current, voltage, and cumulative kWh without cutting mains wiring.',
  },
  water: {
    title: 'YF-S201 Water-Flow Sensor',
    badge: 'Future Physical Flow Sensor',
    pins: 'Pulse Signal = GPIO 4 Interrupt (or Potentiometer D35 in Wokwi)',
    payload: 'water_liters (float), flow_rate_lpm (float)',
    detail:
      'Inline water turbine generates hall-effect pulses proportional to liters/minute. ESP32 counts pulses every 10s to detect continuous tap leaks.',
  },
  esp32: {
    title: 'ESP32 DevKit v1 Microcontroller',
    badge: 'Virtual / Future Edge Node',
    pins: 'GPIO 16/17 (PZEM), GPIO 4 (YF-S201), D26 (Relay LED)',
    payload: 'device_token = "<configured-device-token>"',
    detail:
      'Aggregates readings every 10 seconds and dispatches JSON payloads over Wi-Fi; switches relay output D26 if backend marks supply cutoff.',
  },
  wifi: {
    title: 'Wi-Fi / HTTP REST Transport',
    badge: 'Network Layer',
    pins: 'IEEE 802.11 b/g/n → HTTP POST JSON',
    payload: 'Content-Type: application/json',
    detail:
      'Connects virtual simulation or future ESP32 hardware directly to FastAPI without custom MQTT brokers or intermediate gateways.',
  },
  backend: {
    title: 'FastAPI + SQLite + Isolation Forest',
    badge: 'Live Implemented Backend',
    pins: 'POST /api/v1/iot/readings',
    payload: 'Returns { relay_state, anomaly_detected, decision }',
    detail:
      'Production endpoint in backend/routers/iot.py: inserts Reading row in SQLite, runs Isolation Forest predict() + decision_function(), and writes Anomaly + Alert rows.',
  },
};

/**
 * Interactive Virtual Sensor & Future Physical IoT Architecture visualization.
 * Used exclusively inside the judge-facing /presentation/technical route.
 */
const FutureIoTDiagram = () => {
  const [selectedId, setSelectedId] = useState('esp32');
  const [signalMode, setSignalMode] = useState('normal'); // 'normal' | 'cutoff'
  const selected = NODES[selectedId];

  return (
    <div className="space-y-4">
      <div className="bg-[#D7A75C]/12 border border-[#D7A75C]/40 rounded-lg p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#D7A75C] shrink-0 mt-0.5" />
        <div>
          <span className="inline-block px-2 py-0.5 rounded bg-[#D7A75C]/25 text-[#E6BF80] text-[10px] font-mono-tech font-semibold uppercase tracking-wider mb-1">
            Virtual Simulation Active · No Physical Sensors Connected
          </span>
          <h3 className="text-sm font-semibold text-[#F2F0E9]">
            Virtual Sensor-to-Server Pipeline &amp; Future Physical Hardware Plan
          </h3>
          <p className="text-xs text-[#A4A69A] mt-1 leading-relaxed">
            Currently, all telemetry flows via software simulation and HTTP test payloads. For future physical
            deployment, an ESP32 + PZEM-004T + YF-S201 node (prototyped in{' '}
            <code className="font-mono-tech text-[#F2F0E9]">docs/iot-simulation/</code>) posts to the exact same{' '}
            <code className="font-mono-tech text-[#F2F0E9]">POST /api/v1/iot/readings</code> endpoint.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive SVG Architecture */}
        <div className="lg:col-span-8 bg-[#20231E] border border-[#2E332B] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-[#F2F0E9] flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#A0AA87]" />
              Interactive Signal Flow (Click Any Node)
            </h4>
            <div className="flex gap-1 bg-[#171916] border border-[#2E332B] p-0.5 rounded-md text-[11px]">
              <button
                type="button"
                onClick={() => setSignalMode('normal')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  signalMode === 'normal'
                    ? 'bg-[#829D78] text-[#171916] font-semibold'
                    : 'text-[#A4A69A] hover:text-[#F2F0E9]'
                }`}
              >
                Normal Baseline Flow
              </button>
              <button
                type="button"
                onClick={() => setSignalMode('cutoff')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  signalMode === 'cutoff'
                    ? 'bg-[#C96B60] text-[#171916] font-semibold'
                    : 'text-[#A4A69A] hover:text-[#F2F0E9]'
                }`}
              >
                Anomaly Cutoff Flow
              </button>
            </div>
          </div>

          <svg viewBox="0 0 900 310" className="w-full h-auto bg-[#171916] border border-[#2E332B] rounded-md p-2">
            <text
              x="450"
              y="22"
              textAnchor="middle"
              fill="#D7A75C"
              fontSize="10"
              fontWeight="bold"
              letterSpacing="1.6"
            >
              VIRTUAL TELEMETRY &amp; FUTURE PHYSICAL ARCHITECTURE (WOKWI READY)
            </text>

            <line
              x1="210"
              y1="95"
              x2="295"
              y2="145"
              stroke={selectedId === 'pzem' || selectedId === 'esp32' ? '#D7A75C' : '#3E4439'}
              strokeWidth="2.5"
              strokeDasharray="6,4"
            />
            <line
              x1="210"
              y1="230"
              x2="295"
              y2="185"
              stroke={selectedId === 'water' || selectedId === 'esp32' ? '#A0AA87' : '#3E4439'}
              strokeWidth="2.5"
              strokeDasharray="6,4"
            />
            <line
              x1="475"
              y1="165"
              x2="545"
              y2="165"
              stroke={signalMode === 'cutoff' ? '#C96B60' : '#829D78'}
              strokeWidth="3"
            />
            <line
              x1="665"
              y1="165"
              x2="725"
              y2="165"
              stroke={signalMode === 'cutoff' ? '#C96B60' : '#829D78'}
              strokeWidth="3"
            />

            {/* PZEM-004T */}
            <g onClick={() => setSelectedId('pzem')} className="cursor-pointer">
              <rect
                x="25"
                y="50"
                width="185"
                height="88"
                rx="6"
                fill="#20231E"
                stroke={selectedId === 'pzem' ? '#F0EFE8' : '#D7A75C'}
                strokeWidth={selectedId === 'pzem' ? '2.5' : '1.5'}
              />
              <text x="117" y="80" textAnchor="middle" fill="#D7A75C" fontSize="13" fontWeight="bold">
                PZEM-004T Meter
              </text>
              <text x="117" y="100" textAnchor="middle" fill="#F2F0E9" fontSize="11">
                Electricity (kWh / A)
              </text>
              <text x="117" y="120" textAnchor="middle" fill="#A4A69A" fontSize="10">
                UART GPIO 16/17 · Wokwi D34
              </text>
            </g>

            {/* YF-S201 */}
            <g onClick={() => setSelectedId('water')} className="cursor-pointer">
              <rect
                x="25"
                y="185"
                width="185"
                height="88"
                rx="6"
                fill="#20231E"
                stroke={selectedId === 'water' ? '#F0EFE8' : '#A0AA87'}
                strokeWidth={selectedId === 'water' ? '2.5' : '1.5'}
              />
              <text x="117" y="215" textAnchor="middle" fill="#A0AA87" fontSize="13" fontWeight="bold">
                YF-S201 Sensor
              </text>
              <text x="117" y="235" textAnchor="middle" fill="#F2F0E9" fontSize="11">
                Water Flow (Liters)
              </text>
              <text x="117" y="255" textAnchor="middle" fill="#A4A69A" fontSize="10">
                GPIO 4 · Wokwi D35
              </text>
            </g>

            {/* ESP32 */}
            <g onClick={() => setSelectedId('esp32')} className="cursor-pointer">
              <rect
                x="295"
                y="95"
                width="180"
                height="138"
                rx="6"
                fill="#20231E"
                stroke={selectedId === 'esp32' ? '#F0EFE8' : '#829D78'}
                strokeWidth={selectedId === 'esp32' ? '2.5' : '1.5'}
              />
              <text x="385" y="128" textAnchor="middle" fill="#829D78" fontSize="14" fontWeight="bold">
                ESP32 Node
              </text>
              <text x="385" y="148" textAnchor="middle" fill="#F2F0E9" fontSize="11">
                Future Edge Controller
              </text>
              <text x="385" y="170" textAnchor="middle" fill="#A4A69A" fontSize="10">
                Builds JSON Telemetry
              </text>
              <rect
                x="320"
                y="188"
                width="130"
                height="24"
                rx="4"
                fill={signalMode === 'cutoff' ? '#461F1B' : '#2B3527'}
              />
              <text
                x="385"
                y="204"
                textAnchor="middle"
                fill={signalMode === 'cutoff' ? '#E5978E' : '#B4CCA9'}
                fontSize="10"
                fontWeight="bold"
              >
                {signalMode === 'cutoff' ? 'D26: RELAY CUTOFF' : 'D26: RELAY ACTIVE'}
              </text>
            </g>

            {/* Wi-Fi */}
            <g onClick={() => setSelectedId('wifi')} className="cursor-pointer">
              <rect
                x="545"
                y="115"
                width="120"
                height="98"
                rx="6"
                fill="#20231E"
                stroke={selectedId === 'wifi' ? '#F0EFE8' : '#858E6C'}
                strokeWidth={selectedId === 'wifi' ? '2.5' : '1.5'}
              />
              <text x="605" y="152" textAnchor="middle" fill="#F2F0E9" fontSize="13" fontWeight="bold">
                Wi-Fi
              </text>
              <text x="605" y="172" textAnchor="middle" fill="#A4A69A" fontSize="10">
                HTTP POST JSON
              </text>
              <text x="605" y="190" textAnchor="middle" fill="#7F8376" fontSize="9">
                10s Interval
              </text>
            </g>

            {/* Backend */}
            <g onClick={() => setSelectedId('backend')} className="cursor-pointer">
              <rect
                x="725"
                y="95"
                width="155"
                height="138"
                rx="6"
                fill="#20231E"
                stroke={selectedId === 'backend' ? '#F0EFE8' : '#A0AA87'}
                strokeWidth={selectedId === 'backend' ? '2.5' : '1.5'}
              />
              <text x="802" y="126" textAnchor="middle" fill="#A0AA87" fontSize="13" fontWeight="bold">
                FastAPI Backend
              </text>
              <text x="802" y="146" textAnchor="middle" fill="#F2F0E9" fontSize="10">
                /api/v1/iot/readings
              </text>
              <text x="802" y="166" textAnchor="middle" fill="#A4A69A" fontSize="10">
                SQLite + Isolation Forest
              </text>
              <text
                x="802"
                y="198"
                textAnchor="middle"
                fill={signalMode === 'cutoff' ? '#E5978E' : '#B4CCA9'}
                fontSize="10"
                fontWeight="bold"
              >
                {signalMode === 'cutoff' ? 'ALERT CREATED' : 'NORMAL BASELINE'}
              </text>
            </g>
          </svg>
        </div>

        {/* Component Inspector */}
        <div className="lg:col-span-4 bg-[#20231E] border border-[#2E332B] rounded-lg p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <span className="inline-block px-2 py-0.5 rounded bg-[#292D27] border border-[#3E4439] text-[#A0AA87] text-[10px] font-mono-tech uppercase">
              {selected.badge}
            </span>
            <h4 className="text-base font-semibold text-[#F2F0E9]">{selected.title}</h4>
            <p className="text-xs text-[#A4A69A] leading-relaxed">{selected.detail}</p>

            <div className="p-3 rounded-md bg-[#171916] border border-[#2E332B] text-xs space-y-2">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#7F8376]">Interface / Pins</span>
                <p className="font-mono-tech text-[#F2F0E9] mt-0.5">{selected.pins}</p>
              </div>
              <div className="pt-2 border-t border-[#2E332B]">
                <span className="text-[10px] uppercase tracking-wider text-[#7F8376]">API Payload Mapping</span>
                <p className="font-mono-tech text-[#A0AA87] mt-0.5">{selected.payload}</p>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-md bg-[#171916] border border-[#2E332B] text-xs space-y-1">
            <div className="font-medium text-[#F2F0E9] flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-[#A0AA87]" /> Wokwi Starter Reference
            </div>
            <p className="text-[#A4A69A] leading-relaxed">
              Starter files live under <code className="font-mono-tech text-[#F2F0E9]">docs/iot-simulation/</code>{' '}
              (<code className="font-mono-tech">diagram.json</code>, <code className="font-mono-tech">sketch.ino</code>).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FutureIoTDiagram;
