import React, { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Zap, Droplets, AlertTriangle, Lightbulb } from 'lucide-react';

const StudentDashboard = () => {
  const { user } = useContext(AuthContext);
  const [readings, setReadings] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);

  useEffect(() => {
    if (!user?.room_id) return;

    const fetchData = async () => {
      try {
        const [readRes, predRes, alertRes, recRes] = await Promise.all([
          api.get(`/rooms/${user.room_id}/readings?limit=24`),
          api.get(`/predictions/${user.room_id}`),
          api.get('/alerts'),
          api.get(`/recommendations/${user.room_id}`),
        ]);

        const formattedReadings = [...readRes.data]
          .reverse()
          .map((r) => ({
            ...r,
            label: new Date(r.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }));
        setReadings(formattedReadings);

        if (Array.isArray(predRes.data)) {
          setPredictions(predRes.data);
        }
        setAlerts(alertRes.data);
        setRecommendations(recRes.data);
      } catch (err) {
        console.error('Failed to fetch student dashboard data', err);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [user]);

  const totalElec = readings.reduce((acc, r) => acc + (r.electricity_kwh || 0), 0);
  const totalWater = readings.reduce((acc, r) => acc + (r.water_liters || 0), 0);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">My Room (ID: {user?.room_id})</h1>
        <p className="text-slate-500">Monitor your recent consumption, AI 7-day forecast, and efficiency alerts.</p>
      </header>

      {alerts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start space-x-4">
          <AlertTriangle className="text-red-500 w-6 h-6 mt-1 shrink-0" />
          <div>
            <h3 className="text-red-800 font-bold">Action Required ({alerts.length} Active Alert)</h3>
            <p className="text-red-600 mt-1">{alerts[0].message}</p>
          </div>
        </div>
      )}

      {/* Room KPI Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-4 bg-yellow-100 rounded-xl">
            <Zap className="w-8 h-8 text-yellow-600" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Last 24 Readings Electricity</p>
            <h3 className="text-2xl font-bold text-slate-800">
              {totalElec.toFixed(2)} <span className="text-sm font-normal text-slate-500">kWh</span>
            </h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-4 bg-blue-100 rounded-xl">
            <Droplets className="w-8 h-8 text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Last 24 Readings Water</p>
            <h3 className="text-2xl font-bold text-slate-800">
              {totalWater.toFixed(1)} <span className="text-sm font-normal text-slate-500">Liters</span>
            </h3>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Recent Room Usage (Electricity & Water)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={readings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="electricity_kwh"
                  name="Electricity (kWh)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="water_liters"
                  name="Water (Liters)"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4">7-Day AI Baseline Forecast (Random Forest + History)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={predictions}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar
                  yAxisId="left"
                  dataKey="predicted_electricity_kwh"
                  name="Predicted Elec (kWh/day)"
                  fill="#16a34a"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="predicted_water_liters"
                  name="Predicted Water (L/day)"
                  fill="#60a5fa"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb className="w-5 h-5 text-amber-500" />
          <h2 className="text-lg font-bold text-slate-800">Smart Efficiency Recommendations</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div className="flex justify-between items-center mb-1">
                <h3 className="font-semibold text-slate-800">{rec.title}</h3>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    rec.severity === 'HIGH'
                      ? 'bg-red-100 text-red-700'
                      : rec.severity === 'MEDIUM'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {rec.severity}
                </span>
              </div>
              <p className="text-sm text-slate-600">{rec.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
