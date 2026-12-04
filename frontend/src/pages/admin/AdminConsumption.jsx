import React, { useContext, useState, useEffect, useMemo } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import api from '../../api/axios';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import { Panel, SectionHeader, LoadingState } from '../../components/ui/DesignSystem';
import { CHART_AXIS_STYLE, CHART_TOOLTIP_STYLE } from '../../styles/tokens';
import { formatRoomLabel, formatShortTime } from '../../utils/formatters';

const AdminConsumption = () => {
  const { summary, roomsOverview, loading } = useContext(FacilityDataContext);
  const [timeframe, setTimeframe] = useState('24h'); // '24h' | '7d' | '30d'
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [roomReadings, setRoomReadings] = useState([]);
  const [roomForecast, setRoomForecast] = useState([]);
  const [loadingRoom, setLoadingRoom] = useState(false);

  useEffect(() => {
    if (!selectedRoomId && roomsOverview.length > 0) {
      setSelectedRoomId(String(roomsOverview[0].id));
    }
  }, [roomsOverview, selectedRoomId]);

  useEffect(() => {
    if (!selectedRoomId) return undefined;
    let cancelled = false;
    const limitMap = { '24h': 24, '7d': 168, '30d': 500 };

    const loadRoomData = async () => {
      setLoadingRoom(true);
      try {
        const [readRes, predRes] = await Promise.all([
          api.get(`/rooms/${selectedRoomId}/readings?limit=${limitMap[timeframe]}`),
          api.get(`/predictions/${selectedRoomId}`),
        ]);
        if (!cancelled) {
          setRoomReadings(
            [...readRes.data].reverse().map((r) => ({
              ...r,
              label:
                timeframe === '24h'
                  ? formatShortTime(r.recorded_at)
                  : new Date(r.recorded_at).toLocaleDateString([], { month: 'short', day: 'numeric' }),
            }))
          );
          setRoomForecast(Array.isArray(predRes.data) ? predRes.data : []);
        }
      } catch (err) {
        console.error('Failed to fetch room consumption data', err);
      } finally {
        if (!cancelled) setLoadingRoom(false);
      }
    };

    loadRoomData();
    return () => {
      cancelled = true;
    };
  }, [selectedRoomId, timeframe]);

  const selectedRoomObj = useMemo(
    () => roomsOverview.find((r) => String(r.id) === String(selectedRoomId)),
    [roomsOverview, selectedRoomId]
  );

  const roomTotals = useMemo(() => {
    const elec = roomReadings.reduce((s, r) => s + (r.electricity_kwh || 0), 0);
    const water = roomReadings.reduce((s, r) => s + (r.water_liters || 0), 0);
    return { elec, water };
  }, [roomReadings]);

  if (loading && !summary) {
    return <LoadingState message="Loading consumption analytics..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
            Resource Analytics
          </p>
          <h2 className="text-xl font-semibold text-[#F2F0E9]">Electricity &amp; Water Consumption</h2>
        </div>

        {/* Timeframe Switcher */}
        <div className="bg-[#20231E] border border-[#2E332B] p-1 rounded-md flex text-xs w-fit">
          {[
            { id: '24h', label: 'Daily (24H)' },
            { id: '7d', label: 'Weekly (7D)' },
            { id: '30d', label: 'Monthly (30D)' },
          ].map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTimeframe(tf.id)}
              className={`px-3 py-1.5 rounded transition-colors cursor-pointer ${
                timeframe === tf.id
                  ? 'bg-[#A0AA87] text-[#171916] font-semibold'
                  : 'text-[#A4A69A] hover:text-[#F2F0E9]'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Campus Trends & Block Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="p-5 space-y-4">
          <SectionHeader
            title="Campus Electricity & Water Trend"
            subtitle="Aggregated hourly resource usage across all monitored blocks"
          />
          <div className="h-64 bg-[#171916] border border-[#2E332B] rounded-md p-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary?.recent_trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                <XAxis dataKey="time" {...CHART_AXIS_STYLE} />
                <YAxis yAxisId="left" {...CHART_AXIS_STYLE} width={36} />
                <YAxis yAxisId="right" orientation="right" {...CHART_AXIS_STYLE} width={44} />
                <Tooltip {...CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11, color: '#A4A69A' }} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="electricity_kwh"
                  name="Electricity (kWh)"
                  stroke="#D7A75C"
                  fill="#D7A75C"
                  fillOpacity={0.14}
                  strokeWidth={1.8}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="water_liters"
                  name="Water (L)"
                  stroke="#829D78"
                  fill="#829D78"
                  fillOpacity={0.12}
                  strokeWidth={1.8}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="p-5 space-y-4">
          <SectionHeader
            title="Hostel Block Comparison"
            subtitle="Cumulative electricity and water volume across Blocks A, B and C"
          />
          <div className="h-64 bg-[#171916] border border-[#2E332B] rounded-md p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.block_comparison || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                <XAxis dataKey="block" {...CHART_AXIS_STYLE} />
                <YAxis yAxisId="left" {...CHART_AXIS_STYLE} width={36} />
                <YAxis yAxisId="right" orientation="right" {...CHART_AXIS_STYLE} width={44} />
                <Tooltip {...CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  yAxisId="left"
                  dataKey="electricity_kwh"
                  name="Electricity (kWh)"
                  fill="#D7A75C"
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="water_liters"
                  name="Water (L)"
                  fill="#829D78"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Room-Level Breakdown & Estimated Upcoming Consumption */}
      <Panel className="p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#2E332B]">
          <div>
            <h3 className="text-base font-semibold text-[#F2F0E9]">
              Room-Level Breakdown &amp; Upcoming Estimate
            </h3>
            <p className="text-xs text-[#A4A69A] mt-0.5">
              Select a room to inspect its recorded usage history and 7-day baseline projection
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              aria-label="Select room for breakdown"
              className="px-3 py-1.5 rounded-md bg-[#171916] border border-[#3E4439] text-xs text-[#F2F0E9] outline-none cursor-pointer"
            >
              {roomsOverview.map((r) => (
                <option key={r.id} value={r.id}>
                  {formatRoomLabel(r.room_number)} (Block {r.block})
                </option>
              ))}
            </select>
            {selectedRoomObj && (
              <div className="text-xs font-mono-tech text-[#A4A69A] hidden md:block">
                {roomTotals.elec.toFixed(2)} kWh · {roomTotals.water.toFixed(1)} L ({roomReadings.length} pts)
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <p className="text-[11px] font-mono-tech uppercase tracking-wider text-[#7F8376] mb-2">
              Historical Readings ({timeframe.toUpperCase()})
            </p>
            <div className="h-64 bg-[#171916] border border-[#2E332B] rounded-md p-3">
              {loadingRoom ? (
                <div className="h-full flex items-center justify-center text-xs text-[#7F8376]">
                  Loading room history...
                </div>
              ) : roomReadings.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#7F8376]">
                  No historical readings recorded for this room yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={roomReadings}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                    <XAxis dataKey="label" {...CHART_AXIS_STYLE} />
                    <YAxis yAxisId="left" {...CHART_AXIS_STYLE} width={36} />
                    <YAxis yAxisId="right" orientation="right" {...CHART_AXIS_STYLE} width={40} />
                    <Tooltip {...CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="electricity_kwh"
                      name="Electricity (kWh)"
                      stroke="#D7A75C"
                      strokeWidth={1.8}
                      dot={false}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="water_liters"
                      name="Water (L)"
                      stroke="#A0AA87"
                      strokeWidth={1.8}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-mono-tech uppercase tracking-wider text-[#7F8376] mb-2">
              Estimated Upcoming Consumption (Next 7 Days)
            </p>
            <div className="h-64 bg-[#171916] border border-[#2E332B] rounded-md p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={roomForecast}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                  <XAxis dataKey="day" {...CHART_AXIS_STYLE} />
                  <YAxis yAxisId="left" {...CHART_AXIS_STYLE} width={36} />
                  <YAxis yAxisId="right" orientation="right" {...CHART_AXIS_STYLE} width={42} />
                  <Tooltip {...CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    yAxisId="left"
                    dataKey="predicted_electricity_kwh"
                    name="Estimated Elec (kWh/day)"
                    fill="#D7A75C"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="predicted_water_liters"
                    name="Estimated Water (L/day)"
                    fill="#829D78"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
};

export default AdminConsumption;
