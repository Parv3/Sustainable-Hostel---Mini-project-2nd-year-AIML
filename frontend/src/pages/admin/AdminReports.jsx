import React, { useContext, useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import { Panel, SectionHeader, StatusBadge, LoadingState } from '../../components/ui/DesignSystem';
import { formatDateTime, formatRoomLabel, getRoomFloor } from '../../utils/formatters';

const AdminReports = () => {
  const { summary, allAlerts, roomsOverview, loading } = useContext(FacilityDataContext);

  const alertCounts = useMemo(() => {
    const active = allAlerts.filter((a) => !a.is_resolved).length;
    const resolved = allAlerts.filter((a) => a.is_resolved).length;
    const electricity = allAlerts.filter((a) => a.resource_type === 'electricity').length;
    const water = allAlerts.filter((a) => a.resource_type === 'water').length;
    return { total: allAlerts.length, active, resolved, electricity, water };
  }, [allAlerts]);

  const handleExportCsv = () => {
    const headers = [
      'Room',
      'Block',
      'Floor',
      'Status',
      'Total Electricity (kWh)',
      'Total Water (L)',
      'Latest Electricity (kWh)',
      'Latest Water (L)',
      'Active Alerts',
      'Last Recorded',
    ];
    const rows = roomsOverview.map((r) => [
      r.room_number,
      r.block,
      getRoomFloor(r.room_number),
      r.status,
      r.total_electricity_kwh,
      r.total_water_liters,
      r.latest_electricity_kwh,
      r.latest_water_liters,
      r.active_anomalies,
      r.last_recorded_at || '',
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smarthostel-resource-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !summary) {
    return <LoadingState message="Compiling resource reports..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
            Operational Reporting
          </p>
          <h2 className="text-xl font-semibold text-[#F2F0E9]">Campus Resource Summary Report</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-md bg-[#A0AA87] hover:bg-[#858E6C] text-[#171916] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-md bg-[#20231E] hover:bg-[#292D27] border border-[#2E332B] text-xs font-medium text-[#F2F0E9] flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* Overall & Alert Summary Strip */}
      <Panel className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#2E332B]">
        <div className="p-4">
          <span className="text-[11px] uppercase tracking-wider text-[#A4A69A]">Campus Electricity</span>
          <p className="text-2xl font-mono-tech font-semibold text-[#D7A75C] mt-1">
            {summary?.total_electricity_kwh?.toFixed(2) || '0.00'}{' '}
            <span className="text-xs text-[#7F8376]">kWh</span>
          </p>
        </div>
        <div className="p-4">
          <span className="text-[11px] uppercase tracking-wider text-[#A4A69A]">Campus Water</span>
          <p className="text-2xl font-mono-tech font-semibold text-[#A0AA87] mt-1">
            {summary?.total_water_liters?.toFixed(1) || '0.0'}{' '}
            <span className="text-xs text-[#7F8376]">L</span>
          </p>
        </div>
        <div className="p-4">
          <span className="text-[11px] uppercase tracking-wider text-[#A4A69A]">Active / Resolved Alerts</span>
          <p className="text-2xl font-mono-tech font-semibold text-[#F2F0E9] mt-1">
            {alertCounts.active} <span className="text-sm text-[#7F8376]">/ {alertCounts.resolved}</span>
          </p>
        </div>
        <div className="p-4">
          <span className="text-[11px] uppercase tracking-wider text-[#A4A69A]">Alerts by Utility</span>
          <p className="text-sm font-mono-tech text-[#F2F0E9] mt-2">
            {alertCounts.electricity} Elec · {alertCounts.water} Water
          </p>
        </div>
      </Panel>

      {/* Block Comparison & Top Rooms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="p-5 space-y-4">
          <SectionHeader title="Block Comparison" subtitle="Cumulative resource totals per residential block" />
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#2E332B] text-[#7F8376] uppercase text-[10px]">
                <th className="py-2.5">Block</th>
                <th className="py-2.5 text-right">Electricity (kWh)</th>
                <th className="py-2.5 text-right">Water (Liters)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E332B]">
              {(summary?.block_comparison || []).map((b) => (
                <tr key={b.block}>
                  <td className="py-3 font-medium text-[#F2F0E9]">{b.block}</td>
                  <td className="py-3 text-right font-mono-tech text-[#D7A75C]">
                    {Number(b.electricity_kwh).toFixed(2)}
                  </td>
                  <td className="py-3 text-right font-mono-tech text-[#A0AA87]">
                    {Number(b.water_liters).toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel className="p-5 space-y-4">
          <SectionHeader title="Highest Consuming Rooms" subtitle="Ranked by cumulative electricity draw" />
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#2E332B] text-[#7F8376] uppercase text-[10px]">
                <th className="py-2.5">Room</th>
                <th className="py-2.5 text-right">Electricity (kWh)</th>
                <th className="py-2.5 text-right">Water (Liters)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E332B]">
              {(summary?.top_rooms || []).map((r) => (
                <tr key={r.room_id}>
                  <td className="py-3 font-medium text-[#F2F0E9]">{formatRoomLabel(r.room_number)}</td>
                  <td className="py-3 text-right font-mono-tech text-[#D7A75C]">
                    {Number(r.electricity_kwh).toFixed(2)}
                  </td>
                  <td className="py-3 text-right font-mono-tech text-[#A0AA87]">
                    {Number(r.water_liters).toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      {/* Full Room Ledger Preview */}
      <Panel className="p-5 space-y-4 overflow-x-auto">
        <SectionHeader
          title="Room Ledger"
          subtitle="Complete room consumption snapshot included in CSV export"
        />
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#2E332B] text-[#7F8376] uppercase text-[10px]">
              <th className="py-2.5 pr-3">Room</th>
              <th className="py-2.5 pr-3">Status</th>
              <th className="py-2.5 pr-3 text-right">Total Elec</th>
              <th className="py-2.5 pr-3 text-right">Total Water</th>
              <th className="py-2.5 pr-3 text-right">Readings</th>
              <th className="py-2.5 text-right">Last Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2E332B]">
            {roomsOverview.slice(0, 12).map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 pr-3 font-medium text-[#F2F0E9]">{formatRoomLabel(r.room_number)}</td>
                <td className="py-2.5 pr-3">
                  <StatusBadge status={r.status} />
                </td>
                <td className="py-2.5 pr-3 text-right font-mono-tech text-[#D7A75C]">
                  {r.total_electricity_kwh.toFixed(2)} kWh
                </td>
                <td className="py-2.5 pr-3 text-right font-mono-tech text-[#A0AA87]">
                  {r.total_water_liters.toFixed(1)} L
                </td>
                <td className="py-2.5 pr-3 text-right font-mono-tech text-[#A4A69A]">{r.reading_count}</td>
                <td className="py-2.5 text-right font-mono-tech text-[#7F8376]">
                  {formatDateTime(r.last_recorded_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
};

export default AdminReports;
