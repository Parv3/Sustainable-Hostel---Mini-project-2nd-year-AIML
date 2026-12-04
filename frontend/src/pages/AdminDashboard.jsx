import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Zap, Droplets, AlertTriangle, CheckCircle, Cpu, Power, RefreshCw, Box, LayoutDashboard, Play, RotateCcw } from 'lucide-react';
import Hostel3DView from '../components/Hostel3DView';
import FutureIoTDiagram from '../components/FutureIoTDiagram';

const AdminDashboard = () => {
  const [summary, setSummary] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [devices, setDevices] = useState([]);
  const [roomsOverview, setRoomsOverview] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [statusMsg, setStatusMsg] = useState('');
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoLog, setDemoLog] = useState([]);
  const [demoResource, setDemoResource] = useState('electricity');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [sumRes, alertRes, devRes, roomsRes] = await Promise.all([
        api.get('/analytics/summary'),
        api.get('/alerts'),
        api.get('/iot/devices'),
        api.get('/rooms/overview'),
      ]);
      setSummary(sumRes.data);
      setAlerts(alertRes.data);
      setDevices(devRes.data);
      setRoomsOverview(roomsRes.data);
    } catch (err) {
      console.error('Failed to fetch admin dashboard data', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleResolveAlert = async (alertId) => {
    try {
      await api.post(`/alerts/${alertId}/resolve`);
      setStatusMsg(`Alert #${alertId} marked as resolved.`);
      fetchData();
    } catch (err) {
      console.error('Failed to resolve alert', err);
    }
  };

  const handleInjectAnomaly = async (resourceType, roomId = null) => {
    try {
      const query = roomId
        ? `/anomalies/inject?resource_type=${resourceType}&room_id=${roomId}`
        : `/anomalies/inject?resource_type=${resourceType}`;
      const res = await api.post(query);
      setStatusMsg(
        `Injected ${resourceType} spike in ${res.data.room_number} — Isolation Forest alerts created: ${res.data.alerts_created}`
      );
      fetchData();
    } catch (err) {
      console.error('Failed to inject anomaly', err);
    }
  };

  /**
   * Admin-only One-Click Live Demo:
   * 1. Generates 3 normal sensor readings -> sends via POST /api/v1/iot/readings
   * 2. Generates 1 abnormal electricity or water reading -> triggers real Isolation Forest
   * 3. Refreshes alerts, analytics, and 3D room status from SQLite
   */
  const handleRunLiveDemo = async () => {
    if (demoRunning) return;
    setDemoRunning(true);
    setDemoLog([]);
    const appendLog = (step) => setDemoLog((prev) => [...prev, step]);

    try {
      const normalPayloads = [
        { electricity_kwh: 0.19, water_liters: 9.4, current_amps: 0.83, flow_rate_lpm: 0.16 },
        { electricity_kwh: 0.24, water_liters: 11.2, current_amps: 1.04, flow_rate_lpm: 0.19 },
        { electricity_kwh: 0.21, water_liters: 10.1, current_amps: 0.91, flow_rate_lpm: 0.17 },
      ];

      for (let i = 0; i < normalPayloads.length; i++) {
        const p = normalPayloads[i];
        const res = await api.post('/iot/readings', {
          device_token: 'esp32_demo_room_101',
          ...p,
        });
        appendLog({
          label: `Normal Reading #${i + 1} -> Room ${res.data.room_id} (${p.electricity_kwh} kWh, ${p.water_liters} L)`,
          result: `Isolation Forest: anomaly_detected=${String(res.data.anomaly_detected)} (elec=${res.data.decision.elec_score}, water=${res.data.decision.water_score})`,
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
        result: `Isolation Forest Triggered: anomaly_detected=${String(anomRes.data.anomaly_detected)} (elec=${anomRes.data.decision.elec_score}, water=${anomRes.data.decision.water_score})`,
        isAlert: true,
      });

      await fetchData();
      setStatusMsg(
        `Live Demo complete: 3 normal readings + 1 abnormal ${demoResource} reading processed by Isolation Forest. Alerts & 3D room status refreshed.`
      );
    } catch (err) {
      console.error('Live demo failed', err);
      setStatusMsg('Live Demo failed — check backend server connection.');
    } finally {
      setDemoRunning(false);
    }
  };

  const handleToggleRelay = async (device) => {
    try {
      const nextState = !device.relay_state;
      await api.post(`/iot/devices/${device.id}/relay?state=${nextState}`);
      setStatusMsg(`${device.device_name} relay ${nextState ? 'ENABLED (Power ON)' : 'CUTOFF ACTIVE'}.`);
      fetchData();
    } catch (err) {
      console.error('Failed to toggle relay', err);
    }
  };

  const handleResetDemo = async () => {
    try {
      const res = await api.post('/demo/reset');
      setDemoLog([]);
      setStatusMsg(
        `Demo data reset: preserved ${res.data.preserved_seed_readings} seed readings and cleared ${res.data.deleted_readings} demo readings / ${res.data.deleted_alerts} demo alerts.`
      );
      await fetchData();
    } catch (err) {
      console.error('Failed to reset demo data', err);
      setStatusMsg('Failed to reset demo data.');
    }
  };

  if (loading && !summary) {
    return <div className="p-8 text-center text-slate-500">Loading hostel telemetry...</div>;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Admin Dashboard</h1>
          <p className="text-slate-500">Real-time hostel consumption, ML anomalies &amp; 3D Digital Twin (auto-refreshes every 10s)</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 gap-1 shadow-sm">
            <select
              value={demoResource}
              onChange={(e) => setDemoResource(e.target.value)}
              aria-label="Live Demo Anomaly Type"
              className="text-xs font-medium text-slate-700 px-2 py-1.5 bg-transparent outline-none cursor-pointer"
            >
              <option value="electricity">Elec Spike</option>
              <option value="water">Water Leak</option>
            </select>
            <button
              onClick={handleRunLiveDemo}
              disabled={demoRunning}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              {demoRunning ? 'Running Demo...' : 'Run Live Demo'}
            </button>
          </div>

          <button
            onClick={() => handleInjectAnomaly('electricity')}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            Simulate Electricity Spike
          </button>
          <button
            onClick={() => handleInjectAnomaly('water')}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            Simulate Water Leak
          </button>
          <button
            onClick={fetchData}
            className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            onClick={handleResetDemo}
            className="px-3 py-2 bg-white border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo
          </button>
        </div>
      </header>

      {/* View Switcher Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" /> Analytics Overview
        </button>
        <button
          onClick={() => setActiveTab('3d')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === '3d'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Box className="w-4 h-4" /> 3D Hostel Twin
        </button>
        <button
          onClick={() => setActiveTab('iot-blueprint')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'iot-blueprint'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Cpu className="w-4 h-4" /> Future IoT Hardware
        </button>
      </div>

      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm flex justify-between items-center">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg('')} className="text-xs font-bold underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {demoLog.length > 0 && (
        <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 border border-slate-800 space-y-2">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-emerald-400">
              One-Click Live Demo Execution Log (Real IoT API + Isolation Forest)
            </h3>
            <button onClick={() => setDemoLog([])} className="text-xs text-slate-400 hover:text-white cursor-pointer">
              Clear
            </button>
          </div>
          <div className="space-y-1.5 text-xs font-mono">
            {demoLog.map((item, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-lg flex flex-col md:flex-row md:justify-between gap-1 ${
                  item.isAlert ? 'bg-red-950/70 border border-red-700 text-red-200' : 'bg-slate-800/80 text-slate-200'
                }`}
              >
                <span>{item.label}</span>
                <span className={item.isAlert ? 'text-red-300 font-bold' : 'text-emerald-300'}>{item.result}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === '3d' && (
        <Hostel3DView roomsOverview={roomsOverview} onInjectForRoom={handleInjectAnomaly} />
      )}

      {activeTab === 'iot-blueprint' && <FutureIoTDiagram />}

      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
              <div className="p-4 bg-yellow-100 rounded-xl">
                <Zap className="w-8 h-8 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">Total Electricity</p>
                <h3 className="text-2xl font-bold text-slate-800">
                  {summary?.total_electricity_kwh?.toFixed(1) || '0.0'}{' '}
                  <span className="text-sm font-normal text-slate-500">kWh</span>
                </h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
              <div className="p-4 bg-blue-100 rounded-xl">
                <Droplets className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">Total Water</p>
                <h3 className="text-2xl font-bold text-slate-800">
                  {summary?.total_water_liters?.toFixed(1) || '0.0'}{' '}
                  <span className="text-sm font-normal text-slate-500">Liters</span>
                </h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
              <div className={`p-4 rounded-xl ${(summary?.active_anomalies || 0) > 0 ? 'bg-red-100' : 'bg-emerald-100'}`}>
                <AlertTriangle
                  className={`w-8 h-8 ${(summary?.active_anomalies || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}
                />
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">Active Anomalies</p>
                <h3 className="text-2xl font-bold text-slate-800">
                  {summary?.active_anomalies ?? 0}{' '}
                  <span className="text-sm font-normal text-slate-500">unresolved</span>
                </h3>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 mb-4">Block Consumption Comparison</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary?.block_comparison || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="block" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="left" dataKey="electricity_kwh" name="Electricity (kWh)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                    <Bar yAxisId="right" dataKey="water_liters" name="Water (Liters)" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 mb-4">Hourly Hostel Electricity Trend</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={summary?.recent_trend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="electricity_kwh"
                      name="Electricity (kWh)"
                      stroke="#16a34a"
                      fill="#bbf7d0"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Active Alerts Table */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-slate-800">Active Anomaly Alerts (Isolation Forest)</h2>
              <span className="text-xs font-medium text-slate-500">{alerts.length} active</span>
            </div>

            {alerts.length === 0 ? (
              <div className="py-8 text-center text-slate-500 flex flex-col items-center gap-2">
                <CheckCircle className="w-8 h-8 text-emerald-500" />
                <p>All hostel rooms are operating within normal ML baselines.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="py-3 pr-4">Room</th>
                      <th className="py-3 pr-4">Resource</th>
                      <th className="py-3 pr-4">Severity</th>
                      <th className="py-3 pr-4">IF Score</th>
                      <th className="py-3 pr-4">Details</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {alerts.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-semibold text-slate-800">{a.room_number}</td>
                        <td className="py-3 pr-4 capitalize">{a.resource_type}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              a.severity === 'HIGH' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {a.severity}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                          {typeof a.anomaly_score === 'number' ? a.anomaly_score.toFixed(3) : a.anomaly_score}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{a.message}</td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => handleResolveAlert(a.id)}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-lg text-xs cursor-pointer"
                          >
                            Resolve
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* IoT Node Status & Relay Controls */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 mb-4">
              <Cpu className="w-5 h-5 text-slate-700" />
              <h2 className="text-lg font-bold text-slate-800">IoT Hardware Nodes &amp; Relay Control</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {devices.map((dev) => (
                <div key={dev.id} className="border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${dev.is_online ? 'bg-emerald-500' : 'bg-red-500'}`} />
                      <p className="font-semibold text-slate-800">{dev.device_name}</p>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Token: {dev.device_token} • Room ID: {dev.room_id}
                    </p>
                  </div>
                  <button
                    onClick={() => handleToggleRelay(dev)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                      dev.relay_state
                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                        : 'bg-red-100 text-red-700 hover:bg-red-200'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {dev.relay_state ? 'Power ON' : 'Cutoff'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
