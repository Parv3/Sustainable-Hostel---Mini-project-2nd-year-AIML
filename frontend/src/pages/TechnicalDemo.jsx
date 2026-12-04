import React, { useContext, useState } from 'react';
import { Play, RotateCcw, Zap, Droplets, ArrowRight, Terminal } from 'lucide-react';
import api from '../api/axios';
import { FacilityDataContext } from '../context/FacilityDataContext';
import Hostel3DView from '../components/Hostel3DView';
import FutureIoTDiagram from '../components/FutureIoTDiagram';
import { Panel, SectionHeader, StatusBadge, LoadingState } from '../components/ui/DesignSystem';
import { formatShortTime } from '../utils/formatters';

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Virtual Sensor Payload',
    detail: 'APScheduler or Run Live Demo posts electricity_kwh & water_liters with device_token.',
  },
  {
    step: '02',
    title: 'FastAPI Ingestion',
    detail: 'POST /api/v1/iot/readings authenticates node, updates ping, and opens DB transaction.',
  },
  {
    step: '03',
    title: 'SQLite Persistence',
    detail: 'Inserts a timestamped Reading row linked to the target room in smarthostel.db.',
  },
  {
    step: '04',
    title: 'Isolation Forest Inference',
    detail: 'iso_forest_elec.pkl & iso_forest_water.pkl evaluate [hour_of_day, day_of_week, value].',
  },
  {
    step: '05',
    title: 'Alert & Random Forest Forecast',
    detail: 'Outliers (-1) write Anomaly & Alert rows; RandomForestRegressor blends 7-day baseline forecasts.',
  },
  {
    step: '06',
    title: 'Digital Twin Sync',
    detail: 'Frontend polls /analytics/summary, /alerts & /rooms/overview to update 3D room state live.',
  },
];

/**
 * Separate judge-facing technical demonstration workspace at /presentation/technical.
 * Not listed in ordinary student/admin navigation. Protected by roleRequired="admin".
 */
const TechnicalDemo = () => {
  const { summary, alerts, roomsOverview, loading, refreshData } = useContext(FacilityDataContext);
  const [demoResource, setDemoResource] = useState('electricity');
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoLog, setDemoLog] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');

  const handleRunLiveDemo = async () => {
    if (demoRunning) return;
    setDemoRunning(true);
    setDemoLog([]);
    const appendLog = (entry) => setDemoLog((prev) => [...prev, entry]);

    try {
      const normalPayloads = [
        { electricity_kwh: 0.19, water_liters: 9.4, current_amps: 0.83, flow_rate_lpm: 0.16 },
        { electricity_kwh: 0.24, water_liters: 11.2, current_amps: 1.04, flow_rate_lpm: 0.19 },
        { electricity_kwh: 0.21, water_liters: 10.1, current_amps: 0.91, flow_rate_lpm: 0.17 },
      ];

      for (let i = 0; i < normalPayloads.length; i += 1) {
        const p = normalPayloads[i];
        const res = await api.post('/iot/readings', {
          device_token: 'esp32_demo_room_101',
          ...p,
        });
        appendLog({
          label: `Normal Reading #${i + 1} -> Room ${res.data.room_id} (${p.electricity_kwh} kWh, ${p.water_liters} L)`,
          result: `IsolationForest: anomaly_detected=${String(res.data.anomaly_detected)} (elec_score=${res.data.decision.elec_score}, water_score=${res.data.decision.water_score})`,
          isAlert: res.data.anomaly_detected,
        });
      }

      const abnormalPayload =
        demoResource === 'electricity'
          ? { electricity_kwh: 4.85, water_liters: 11.8, current_amps: 21.1, flow_rate_lpm: 0.2 }
          : { electricity_kwh: 0.22, water_liters: 152.0, current_amps: 0.95, flow_rate_lpm: 18.2 };

      const anomRes = await api.post('/iot/readings', {
        device_token: 'esp32_demo_room_101',
        ...abnormalPayload,
      });

      appendLog({
        label: `Abnormal ${demoResource.toUpperCase()} Reading -> Room ${anomRes.data.room_id} (${abnormalPayload.electricity_kwh} kWh, ${abnormalPayload.water_liters} L)`,
        result: `IsolationForest Triggered: anomaly_detected=${String(anomRes.data.anomaly_detected)} (elec_score=${anomRes.data.decision.elec_score}, water_score=${anomRes.data.decision.water_score})`,
        isAlert: true,
      });

      await refreshData();
      setStatusMsg(
        `Live Demo complete: 3 normal readings + 1 abnormal ${demoResource} spike ingested via /api/v1/iot/readings, scored by IsolationForest, and synced to the 3D Digital Twin.`
      );
    } catch (err) {
      console.error('Technical live demo failed', err);
      setStatusMsg('Live Demo failed — verify FastAPI backend is reachable at 127.0.0.1:8000.');
    } finally {
      setDemoRunning(false);
    }
  };

  const handleInjectAnomaly = async (resourceType, roomId = null) => {
    try {
      const query = roomId
        ? `/anomalies/inject?resource_type=${resourceType}&room_id=${roomId}`
        : `/anomalies/inject?resource_type=${resourceType}`;
      const res = await api.post(query);
      setStatusMsg(
        `Injected ${resourceType} spike in ${res.data.room_number}: IsolationForest created ${res.data.alerts_created} alert(s) (elec_score=${res.data.decision.elec_score}, water_score=${res.data.decision.water_score}).`
      );
      await refreshData();
    } catch (err) {
      console.error('Failed to inject anomaly', err);
    }
  };

  const handleResetDemo = async () => {
    try {
      const res = await api.post('/demo/reset');
      setDemoLog([]);
      setStatusMsg(
        `Demo reset complete: preserved ${res.data.preserved_seed_readings} seed readings and cleared ${res.data.deleted_readings} demo readings / ${res.data.deleted_alerts} demo alerts.`
      );
      await refreshData();
    } catch (err) {
      console.error('Failed to reset demo', err);
      setStatusMsg('Failed to reset demo data.');
    }
  };

  if (loading && !summary) {
    return <LoadingState message="Loading technical demonstration environment..." />;
  }

  return (
    <div className="space-y-6">
      {/* Judge Banner & Live Controls */}
      <div className="bg-[#20231E] border border-[#3E4439] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono-tech uppercase tracking-widest text-[#D7A75C]">
            Judge Presentation Route · /presentation/technical
          </span>
          <h2 className="text-xl font-semibold text-[#F2F0E9] mt-0.5">
            Virtual IoT Telemetry, Isolation Forest &amp; Forecasting Pipeline
          </h2>
          <p className="text-xs text-[#A4A69A] mt-1">
            Interactive technical harness backed by FastAPI, SQLite, Scikit-learn (.pkl), and live 3D twin updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#171916] border border-[#3E4439] rounded-md p-1 gap-1">
            <select
              value={demoResource}
              onChange={(e) => setDemoResource(e.target.value)}
              aria-label="Select anomaly type for Run Live Demo"
              className="text-xs text-[#F2F0E9] bg-transparent px-2 py-1 outline-none cursor-pointer"
            >
              <option value="electricity" className="bg-[#20231E]">
                Elec Spike
              </option>
              <option value="water" className="bg-[#20231E]">
                Water Leak
              </option>
            </select>
            <button
              type="button"
              onClick={handleRunLiveDemo}
              disabled={demoRunning}
              className="px-3.5 py-1.5 rounded bg-[#A0AA87] hover:bg-[#858E6C] disabled:opacity-60 text-[#171916] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {demoRunning ? 'Running Demo...' : 'Run Live Demo'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleInjectAnomaly('electricity')}
            className="px-3 py-2 rounded-md bg-[#D7A75C] hover:bg-[#c5964c] text-[#171916] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" /> Simulate Electricity Spike
          </button>

          <button
            type="button"
            onClick={() => handleInjectAnomaly('water')}
            className="px-3 py-2 rounded-md bg-[#858E6C] hover:bg-[#757e5e] text-[#171916] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Droplets className="w-3.5 h-3.5" /> Simulate Water Leak
          </button>

          <button
            type="button"
            onClick={handleResetDemo}
            className="px-3 py-2 rounded-md bg-[#171916] hover:bg-[#292D27] border border-[#C96B60]/50 text-[#E5978E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-md bg-[#829D78]/15 border border-[#829D78]/40 text-xs text-[#F2F0E9] flex justify-between items-center gap-3">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg('')}
            className="text-[11px] font-mono-tech underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Live Execution Log */}
      {demoLog.length > 0 && (
        <Panel className="p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono-tech uppercase tracking-wider text-[#A0AA87] flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" /> One-Click Live Demo Execution Log
            </h3>
            <button
              type="button"
              onClick={() => setDemoLog([])}
              className="text-[11px] text-[#A4A69A] hover:text-[#F2F0E9] cursor-pointer"
            >
              Clear log
            </button>
          </div>
          <div className="space-y-1.5 text-xs font-mono-tech">
            {demoLog.map((entry, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded border flex flex-col md:flex-row md:justify-between gap-1 ${
                  entry.isAlert
                    ? 'bg-[#C96B60]/15 border-[#C96B60]/50 text-[#E5978E]'
                    : 'bg-[#171916] border-[#2E332B] text-[#A4A69A]'
                }`}
              >
                <span>{entry.label}</span>
                <span className={entry.isAlert ? 'text-[#F2F0E9] font-semibold' : 'text-[#829D78]'}>
                  {entry.result}
                </span>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* Processing Flow Strip */}
      <Panel className="p-5 space-y-4">
        <SectionHeader
          title="End-to-End Processing Pipeline"
          subtitle="Live path from virtual IoT telemetry through Isolation Forest & Random Forest to the 3D Twin"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {PIPELINE_STEPS.map((item) => (
            <div key={item.step} className="p-3.5 rounded-md bg-[#171916] border border-[#2E332B] space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono-tech text-[#A0AA87]">STEP {item.step}</span>
                <ArrowRight className="w-3 h-3 text-[#7F8376]" />
              </div>
              <h4 className="text-xs font-semibold text-[#F2F0E9]">{item.title}</h4>
              <p className="text-[11px] text-[#A4A69A] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </Panel>

      {/* Interactive Virtual IoT & Future Hardware Circuit */}
      <FutureIoTDiagram />

      {/* Technical Alert Telemetry Table */}
      <Panel className="p-5 space-y-3 overflow-x-auto">
        <SectionHeader
          title="Recent Raw Isolation Forest Scores & Alerts"
          subtitle={`Total DB readings: ${summary?.total_readings ?? 0} · Active anomalies: ${summary?.active_anomalies ?? 0}`}
        />
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#2E332B] text-[#7F8376] uppercase text-[10px]">
              <th className="py-2 pr-3">Room</th>
              <th className="py-2 pr-3">Resource</th>
              <th className="py-2 pr-3">IF Decision Score</th>
              <th className="py-2 pr-3">Severity</th>
              <th className="py-2 pr-3">Timestamp</th>
              <th className="py-2">Raw Backend Message</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2E332B]">
            {alerts.slice(0, 6).map((a) => (
              <tr key={a.id}>
                <td className="py-2 pr-3 font-mono-tech text-[#F2F0E9]">{a.room_number}</td>
                <td className="py-2 pr-3 capitalize text-[#A4A69A]">{a.resource_type}</td>
                <td className="py-2 pr-3 font-mono-tech text-[#D7A75C]">
                  {typeof a.anomaly_score === 'number' ? a.anomaly_score.toFixed(4) : a.anomaly_score}
                </td>
                <td className="py-2 pr-3">
                  <StatusBadge status={a.severity} />
                </td>
                <td className="py-2 pr-3 font-mono-tech text-[#7F8376]">{formatShortTime(a.created_at)}</td>
                <td className="py-2 text-[#A4A69A]">{a.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      {/* Live Digital Twin Output Preview */}
      <Hostel3DView
        roomsOverview={roomsOverview}
        showDemoControls
        onInjectForRoom={handleInjectAnomaly}
        compact
      />
    </div>
  );
};

export default TechnicalDemo;
