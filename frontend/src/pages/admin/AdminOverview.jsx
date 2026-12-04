import React, { useContext } from 'react';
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
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import Hostel3DView from '../../components/Hostel3DView';
import {
  Panel,
  SectionHeader,
  MetricStripItem,
  StatusBadge,
  LoadingState,
} from '../../components/ui/DesignSystem';
import { CHART_AXIS_STYLE, CHART_TOOLTIP_STYLE } from '../../styles/tokens';
import { formatRoomLabel, formatShortTime, humanizeAlertMessage } from '../../utils/formatters';
import api from '../../api/axios';

const AdminOverview = () => {
  const { summary, alerts, roomsOverview, loading, error, refreshData } =
    useContext(FacilityDataContext);
  const navigate = useNavigate();

  if (loading && !summary) {
    return <LoadingState message="Loading hostel spatial overview..." />;
  }

  const attentionRooms = roomsOverview.filter((r) => r.status === 'anomaly' || r.status === 'high');

  const handleResolveQuick = async (alertId) => {
    try {
      await api.post(`/alerts/${alertId}/resolve`);
      await refreshData();
    } catch (err) {
      console.error('Failed to resolve alert', err);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="px-4 py-2.5 rounded-md bg-[#C96B60]/15 border border-[#C96B60]/40 text-xs text-[#E5978E]">
          {error}
        </div>
      )}

      {/* Primary Spatial Composition: 3D Hostel Centerpiece + Operational Telemetry Rail */}
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-5 items-stretch">
        <div className="2xl:col-span-9">
          <Hostel3DView
            roomsOverview={roomsOverview}
            compact
            onOpenRoomDetail={(room) => navigate(`/admin/rooms?selected=${room.id}`)}
          />
        </div>

        {/* Restrained Vertical Telemetry Strip */}
        <Panel className="2xl:col-span-3 flex flex-col justify-between">
          <div>
            <div className="px-4 py-3 border-b border-[#2E332B] flex items-center justify-between">
              <span className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
                Campus Summary
              </span>
              <span className="text-[11px] font-mono-tech text-[#7F8376]">
                {summary?.total_readings ?? 0} readings
              </span>
            </div>

            <MetricStripItem
              label="Total Electricity"
              value={summary?.total_electricity_kwh?.toFixed(1) || '0.0'}
              unit="kWh"
              hint="Cumulative metered campus draw"
              statusColor="#D7A75C"
            />
            <MetricStripItem
              label="Total Water"
              value={summary?.total_water_liters?.toFixed(1) || '0.0'}
              unit="L"
              hint="Cumulative supply across Blocks A–C"
              statusColor="#A0AA87"
            />
            <MetricStripItem
              label="Rooms Requiring Attention"
              value={attentionRooms.length}
              unit={`/ ${roomsOverview.length || 30}`}
              hint={`${summary?.active_anomalies ?? 0} unresolved operational notice(s)`}
              statusColor={attentionRooms.length > 0 ? '#C96B60' : '#829D78'}
            />
          </div>

          <div className="p-4 border-t border-[#2E332B] bg-[#171916]/50 space-y-2">
            <button
              type="button"
              onClick={() => navigate('/admin/explorer')}
              className="w-full px-3 py-2 rounded-md bg-[#292D27] hover:bg-[#343931] border border-[#3E4439] text-xs font-medium text-[#F2F0E9] flex items-center justify-between cursor-pointer"
            >
              <span>Open Full Hostel Explorer</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#A0AA87]" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/consumption')}
              className="w-full px-3 py-2 rounded-md bg-transparent hover:bg-[#292D27] border border-[#2E332B] text-xs text-[#A4A69A] hover:text-[#F2F0E9] flex items-center justify-between cursor-pointer"
            >
              <span>Inspect Consumption Trends</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </Panel>
      </div>

      {/* Bottom Operational Band: Resource Trends + Active Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Resource Trends & Block Comparison */}
        <Panel className="lg:col-span-7 p-5 space-y-5">
          <SectionHeader
            title="Resource Usage Trends"
            subtitle="Hourly campus electricity progression alongside block-level resource distribution"
            action={
              <button
                type="button"
                onClick={() => navigate('/admin/consumption')}
                className="text-xs text-[#A0AA87] hover:underline cursor-pointer"
              >
                Full analytics →
              </button>
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <p className="text-[11px] font-mono-tech uppercase tracking-wider text-[#7F8376] mb-2">
                Hourly Electricity (kWh)
              </p>
              <div className="h-56 bg-[#171916] border border-[#2E332B] rounded-md p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={summary?.recent_trend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                    <XAxis dataKey="time" {...CHART_AXIS_STYLE} />
                    <YAxis {...CHART_AXIS_STYLE} width={36} />
                    <Tooltip {...CHART_TOOLTIP_STYLE} />
                    <Area
                      type="monotone"
                      dataKey="electricity_kwh"
                      name="Electricity (kWh)"
                      stroke="#D7A75C"
                      fill="#D7A75C"
                      fillOpacity={0.14}
                      strokeWidth={1.8}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-mono-tech uppercase tracking-wider text-[#7F8376] mb-2">
                Consumption by Block
              </p>
              <div className="h-56 bg-[#171916] border border-[#2E332B] rounded-md p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary?.block_comparison || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                    <XAxis dataKey="block" {...CHART_AXIS_STYLE} />
                    <YAxis yAxisId="left" {...CHART_AXIS_STYLE} width={34} />
                    <YAxis yAxisId="right" orientation="right" {...CHART_AXIS_STYLE} width={38} />
                    <Tooltip {...CHART_TOOLTIP_STYLE} />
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
            </div>
          </div>
        </Panel>

        {/* Right: Recent Operational Alerts */}
        <Panel className="lg:col-span-5 p-5 flex flex-col justify-between">
          <div>
            <SectionHeader
              title="Recent Important Alerts"
              subtitle="Rooms exhibiting consumption outside usual hourly norms"
              action={
                <button
                  type="button"
                  onClick={() => navigate('/admin/alerts')}
                  className="text-xs text-[#A0AA87] hover:underline cursor-pointer"
                >
                  Manage ({alerts.length}) →
                </button>
              }
              className="mb-4"
            />

            {alerts.length === 0 ? (
              <div className="py-10 text-center border border-[#2E332B] rounded-md bg-[#171916] flex flex-col items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-[#829D78]" />
                <p className="text-xs text-[#A4A69A]">No active alerts. All rooms are within normal baselines.</p>
              </div>
            ) : (
              <div className="divide-y divide-[#2E332B] border border-[#2E332B] rounded-md bg-[#171916]">
                {alerts.slice(0, 5).map((al) => (
                  <div key={al.id} className="p-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#F2F0E9]">
                          {formatRoomLabel(al.room_number)}
                        </span>
                        <StatusBadge status={al.severity} />
                        <span className="text-[10px] font-mono-tech text-[#7F8376]">
                          {formatShortTime(al.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-[#A4A69A] leading-snug">{humanizeAlertMessage(al)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleResolveQuick(al.id)}
                      className="shrink-0 px-2.5 py-1 rounded bg-[#292D27] hover:bg-[#343931] border border-[#3E4439] text-[11px] font-medium text-[#A0AA87] cursor-pointer"
                    >
                      Resolve
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
};

export default AdminOverview;
