import React, { useContext, useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { AuthContext } from '../../context/AuthContext';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import { Panel, SectionHeader, LoadingState } from '../../components/ui/DesignSystem';
import { CHART_AXIS_STYLE, CHART_TOOLTIP_STYLE } from '../../styles/tokens';
import { formatRoomLabel, formatShortTime, resolveRoomMeta } from '../../utils/formatters';

const StudentConsumption = () => {
  const { user } = useContext(AuthContext);
  const { blocks, studentReadings, studentExtendedReadings, studentForecast, loading } =
    useContext(FacilityDataContext);
  const [range, setRange] = useState('daily'); // 'daily' | 'weekly' | 'monthly'

  const roomMeta = useMemo(() => resolveRoomMeta(blocks, user?.room_id), [blocks, user?.room_id]);

  const seriesData = useMemo(() => {
    const source = range === 'daily' ? studentReadings : studentExtendedReadings;
    if (range === 'daily') {
      return source.map((r) => ({
        label: formatShortTime(r.recorded_at),
        electricity_kwh: r.electricity_kwh,
        water_liters: r.water_liters,
      }));
    }

    // Aggregate by date bucket for weekly / monthly views
    const buckets = {};
    for (const r of source) {
      const key = new Date(r.recorded_at).toLocaleDateString([], { month: 'short', day: 'numeric' });
      if (!buckets[key]) buckets[key] = { label: key, electricity_kwh: 0, water_liters: 0 };
      buckets[key].electricity_kwh += r.electricity_kwh || 0;
      buckets[key].water_liters += r.water_liters || 0;
    }
    const list = Object.values(buckets).map((b) => ({
      ...b,
      electricity_kwh: Number(b.electricity_kwh.toFixed(2)),
      water_liters: Number(b.water_liters.toFixed(1)),
    }));
    return range === 'weekly' ? list.slice(-7) : list;
  }, [range, studentReadings, studentExtendedReadings]);

  const explanation = useMemo(() => {
    if (seriesData.length < 2) {
      return 'Usage data is still accumulating for this timeframe.';
    }
    const maxElec = Math.max(...seriesData.map((d) => d.electricity_kwh));
    const avgElec = seriesData.reduce((s, d) => s + d.electricity_kwh, 0) / seriesData.length;
    if (maxElec > avgElec * 2.5) {
      return 'There was a sharp temporary peak compared with your room average. Switching off high-wattage appliances when not in use keeps consumption steady.';
    }
    return 'Your room electricity and water draw remain balanced across this window without sudden spikes.';
  }, [seriesData]);

  if (loading && studentReadings.length === 0) {
    return <LoadingState message="Loading room consumption history..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
            {formatRoomLabel(roomMeta.roomNumber)} · Block {roomMeta.blockName}
          </p>
          <h2 className="text-xl font-semibold text-[#F2F0E9]">My Consumption History</h2>
        </div>

        <div className="bg-[#20231E] border border-[#2E332B] p-1 rounded-md flex text-xs w-fit">
          {[
            { id: 'daily', label: 'Daily' },
            { id: 'weekly', label: 'Weekly' },
            { id: 'monthly', label: 'Monthly' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRange(tab.id)}
              className={`px-3 py-1.5 rounded cursor-pointer ${
                range === tab.id
                  ? 'bg-[#A0AA87] text-[#171916] font-semibold'
                  : 'text-[#A4A69A] hover:text-[#F2F0E9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Plain-English Usage Explanation */}
      <div className="bg-[#20231E] border border-[#2E332B] rounded-lg px-4 py-3 text-xs text-[#A4A69A]">
        <span className="text-[#A0AA87] font-medium mr-1.5">Pattern summary:</span>
        {explanation}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="p-5 space-y-4">
          <SectionHeader
            title="Electricity & Water Usage"
            subtitle={`Recorded measurements (${range} view)`}
          />
          <div className="h-64 bg-[#171916] border border-[#2E332B] rounded-md p-3">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={seriesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                <XAxis dataKey="label" {...CHART_AXIS_STYLE} />
                <YAxis yAxisId="left" {...CHART_AXIS_STYLE} width={34} />
                <YAxis yAxisId="right" orientation="right" {...CHART_AXIS_STYLE} width={38} />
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
                  stroke="#829D78"
                  strokeWidth={1.8}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="p-5 space-y-4">
          <SectionHeader
            title="Estimated Upcoming Week"
            subtitle="Expected daily usage based on your room's historical schedule"
          />
          <div className="h-64 bg-[#171916] border border-[#2E332B] rounded-md p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studentForecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                <XAxis dataKey="day" {...CHART_AXIS_STYLE} />
                <YAxis yAxisId="left" {...CHART_AXIS_STYLE} width={34} />
                <YAxis yAxisId="right" orientation="right" {...CHART_AXIS_STYLE} width={40} />
                <Tooltip {...CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  yAxisId="left"
                  dataKey="predicted_electricity_kwh"
                  name="Estimated Elec (kWh)"
                  fill="#D7A75C"
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="predicted_water_liters"
                  name="Estimated Water (L)"
                  fill="#829D78"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export default StudentConsumption;
