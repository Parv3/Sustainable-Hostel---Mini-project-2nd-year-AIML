import React, { useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Zap, Droplets, CheckCircle2, AlertTriangle, ArrowRight, Lightbulb } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import {
  Panel,
  SectionHeader,
  StatusBadge,
  LoadingState,
} from '../../components/ui/DesignSystem';
import { CHART_AXIS_STYLE, CHART_TOOLTIP_STYLE } from '../../styles/tokens';
import {
  formatRoomLabel,
  formatShortTime,
  humanizeAlertMessage,
  humanizeRecommendation,
  resolveRoomMeta,
} from '../../utils/formatters';

const StudentDashboard = () => {
  const { user } = useContext(AuthContext);
  const {
    blocks,
    studentReadings,
    studentExtendedReadings,
    studentForecast,
    alerts,
    studentRecommendations,
    loading,
  } = useContext(FacilityDataContext);
  const navigate = useNavigate();

  const roomMeta = useMemo(() => resolveRoomMeta(blocks, user?.room_id), [blocks, user?.room_id]);

  const chartReadings = useMemo(
    () =>
      studentReadings.map((r) => ({
        ...r,
        label: formatShortTime(r.recorded_at),
      })),
    [studentReadings]
  );

  // Self-comparison against room's own earlier baseline (strictly private to this room)
  const comparison = useMemo(() => {
    if (studentExtendedReadings.length < 4) {
      return {
        elecSummary: 'Collecting baseline readings for your room.',
        waterSummary: 'Collecting baseline readings for your room.',
      };
    }
    const mid = Math.floor(studentExtendedReadings.length / 2);
    const earlier = studentExtendedReadings.slice(0, mid);
    const recent = studentExtendedReadings.slice(mid);

    const avg = (arr, key) => arr.reduce((s, r) => s + (r[key] || 0), 0) / Math.max(1, arr.length);
    const eEarlier = avg(earlier, 'electricity_kwh');
    const eRecent = avg(recent, 'electricity_kwh');
    const wEarlier = avg(earlier, 'water_liters');
    const wRecent = avg(recent, 'water_liters');

    const ePct = eEarlier > 0 ? Math.round(((eRecent - eEarlier) / eEarlier) * 100) : 0;
    const wPct = wEarlier > 0 ? Math.round(((wRecent - wEarlier) / wEarlier) * 100) : 0;

    const elecSummary =
      Math.abs(ePct) < 5
        ? 'Your electricity usage is steady compared with your recent room history.'
        : ePct > 0
        ? `Your electricity usage is ${ePct}% higher than your earlier baseline.`
        : `Your electricity usage has decreased by ${Math.abs(ePct)}% compared with earlier readings.`;

    const waterSummary =
      Math.abs(wPct) < 5
        ? 'Your water consumption matches your usual room pattern.'
        : wPct > 0
        ? `Your water consumption is ${wPct}% higher than your earlier baseline.`
        : `Your water consumption has decreased by ${Math.abs(wPct)}% compared with earlier readings.`;

    return { elecSummary, waterSummary };
  }, [studentExtendedReadings]);

  const totalElec = studentReadings.reduce((acc, r) => acc + (r.electricity_kwh || 0), 0);
  const totalWater = studentReadings.reduce((acc, r) => acc + (r.water_liters || 0), 0);

  if (loading && studentReadings.length === 0) {
    return <LoadingState message="Loading your room summary..." />;
  }

  return (
    <div className="space-y-6">
      {/* Room Identity Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
            Block {roomMeta.blockName} · Floor {roomMeta.floor}
          </p>
          <h2 className="text-2xl font-semibold text-[#F2F0E9] mt-0.5">
            {formatRoomLabel(roomMeta.roomNumber)}
          </h2>
          <p className="text-xs text-[#A4A69A] mt-1">
            Personal room consumption overview, historical comparison, and conservation notices
          </p>
        </div>

        <StatusBadge
          status={alerts.length > 0 ? 'anomaly' : 'active'}
          label={alerts.length > 0 ? `${alerts.length} Active Notice` : 'Normal Usage'}
        />
      </div>

      {/* Alert Callout in Natural Resident-Friendly Language */}
      {alerts.length > 0 ? (
        <div className="bg-[#C96B60]/12 border border-[#C96B60]/40 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#E5978E] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-[#F2F0E9]">Unusual consumption noticed in your room</p>
              <p className="text-xs text-[#E5978E] mt-0.5">{humanizeAlertMessage(alerts[0])}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/alerts')}
            className="px-3 py-1.5 rounded-md bg-[#20231E] border border-[#3E4439] text-xs text-[#F2F0E9] shrink-0 cursor-pointer"
          >
            View notices
          </button>
        </div>
      ) : (
        <div className="bg-[#829D78]/10 border border-[#829D78]/35 rounded-lg p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#829D78] shrink-0" />
          <p className="text-xs text-[#F2F0E9]">No unusual consumption has been detected in your room.</p>
        </div>
      )}

      {/* Room Summary & Historical Self-Comparison Strip */}
      <Panel className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#2E332B]">
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A4A69A] flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#D7A75C]" /> Recent Electricity (Last 24 Readings)
            </span>
          </div>
          <p className="text-3xl font-semibold font-mono-tech text-[#F2F0E9]">
            {totalElec.toFixed(2)} <span className="text-sm text-[#7F8376]">kWh</span>
          </p>
          <p className="text-xs text-[#A4A69A]">{comparison.elecSummary}</p>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A4A69A] flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-[#A0AA87]" /> Recent Water (Last 24 Readings)
            </span>
          </div>
          <p className="text-3xl font-semibold font-mono-tech text-[#F2F0E9]">
            {totalWater.toFixed(1)} <span className="text-sm text-[#7F8376]">Liters</span>
          </p>
          <p className="text-xs text-[#A4A69A]">{comparison.waterSummary}</p>
        </div>
      </Panel>

      {/* Usage Trends & Upcoming Estimate */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="p-5 space-y-4">
          <SectionHeader
            title="Recent Room Usage"
            subtitle="Hourly electricity and water pattern for your room"
            action={
              <button
                type="button"
                onClick={() => navigate('/student/consumption')}
                className="text-xs text-[#A0AA87] hover:underline cursor-pointer"
              >
                Detailed breakdown →
              </button>
            }
          />
          <div className="h-60 bg-[#171916] border border-[#2E332B] rounded-md p-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartReadings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                <XAxis dataKey="label" {...CHART_AXIS_STYLE} />
                <YAxis yAxisId="left" {...CHART_AXIS_STYLE} width={34} />
                <YAxis yAxisId="right" orientation="right" {...CHART_AXIS_STYLE} width={38} />
                <Tooltip {...CHART_TOOLTIP_STYLE} />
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
            title="Estimated Upcoming Consumption"
            subtitle="Projected daily room baseline for the next 7 days"
          />
          <div className="h-60 bg-[#171916] border border-[#2E332B] rounded-md p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studentForecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                <XAxis dataKey="day" {...CHART_AXIS_STYLE} />
                <YAxis yAxisId="left" {...CHART_AXIS_STYLE} width={34} />
                <YAxis yAxisId="right" orientation="right" {...CHART_AXIS_STYLE} width={40} />
                <Tooltip {...CHART_TOOLTIP_STYLE} />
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
        </Panel>
      </div>

      {/* Practical Recommendations */}
      <Panel className="p-5 space-y-4">
        <SectionHeader
          title="Resource Saving Recommendations"
          subtitle="Guidance tailored to your room's recent consumption pattern"
          action={
            <button
              type="button"
              onClick={() => navigate('/student/tips')}
              className="text-xs text-[#A0AA87] hover:underline flex items-center gap-1 cursor-pointer"
            >
              All saving tips <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {studentRecommendations.map((raw, idx) => {
            const rec = humanizeRecommendation(raw);
            return (
              <div
                key={idx}
                className="p-4 rounded-md bg-[#171916] border border-[#2E332B] flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <Lightbulb className="w-4 h-4 text-[#D7A75C] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-medium text-[#F2F0E9]">{rec.title}</h3>
                    <p className="text-xs text-[#A4A69A] mt-1 leading-relaxed">{rec.description}</p>
                  </div>
                </div>
                <StatusBadge status={rec.severity} />
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
};

export default StudentDashboard;
