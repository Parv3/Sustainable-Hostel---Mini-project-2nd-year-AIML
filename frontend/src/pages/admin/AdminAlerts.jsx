import React, { useContext, useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Search, ArrowUpRight } from 'lucide-react';
import api from '../../api/axios';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import {
  Panel,
  StatusBadge,
  EmptyState,
  LoadingState,
  ConfirmDialog,
} from '../../components/ui/DesignSystem';
import {
  formatDateTime,
  formatRoomLabel,
  getRoomFloor,
  humanizeAlertMessage,
} from '../../utils/formatters';

const AdminAlerts = () => {
  const { allAlerts, loading, refreshData } = useContext(FacilityDataContext);
  const [statusFilter, setStatusFilter] = useState('active'); // 'active' | 'resolved' | 'all'
  const [resourceFilter, setResourceFilter] = useState('all'); // 'all' | 'electricity' | 'water'
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [roomHistory, setRoomHistory] = useState([]);
  const [confirmResolveId, setConfirmResolveId] = useState(null);
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    return allAlerts.filter((al) => {
      if (statusFilter === 'active' && al.is_resolved) return false;
      if (statusFilter === 'resolved' && !al.is_resolved) return false;
      if (resourceFilter !== 'all' && al.resource_type !== resourceFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchRoom = (al.room_number || '').toLowerCase().includes(q);
        const matchMsg = humanizeAlertMessage(al).toLowerCase().includes(q);
        if (!matchRoom && !matchMsg) return false;
      }
      return true;
    });
  }, [allAlerts, statusFilter, resourceFilter, search]);

  const activeAlert = useMemo(() => {
    if (filtered.length === 0) return null;
    return filtered.find((a) => a.id === selectedId) || filtered[0];
  }, [filtered, selectedId]);

  useEffect(() => {
    if (!activeAlert?.room_id) return undefined;
    let cancelled = false;
    api
      .get(`/rooms/${activeAlert.room_id}/readings?limit=6`)
      .then((res) => {
        if (!cancelled) setRoomHistory(res.data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeAlert?.room_id]);

  const handleConfirmResolve = async () => {
    if (!confirmResolveId) return;
    try {
      await api.post(`/alerts/${confirmResolveId}/resolve`);
      setConfirmResolveId(null);
      await refreshData();
    } catch (err) {
      console.error('Failed to resolve alert', err);
    }
  };

  if (loading && allAlerts.length === 0) {
    return <LoadingState message="Loading facility alerts..." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
            Attention &amp; Triage
          </p>
          <h2 className="text-xl font-semibold text-[#F2F0E9]">Facility Alerts</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#7F8376] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by room..."
              className="pl-8 pr-3 py-1.5 rounded-md bg-[#20231E] border border-[#2E332B] focus:border-[#A0AA87] outline-none text-xs text-[#F2F0E9]"
            />
          </div>

          <div className="bg-[#20231E] border border-[#2E332B] p-0.5 rounded-md flex text-xs">
            {['active', 'resolved', 'all'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded capitalize cursor-pointer ${
                  statusFilter === st ? 'bg-[#292D27] text-[#F2F0E9] font-medium' : 'text-[#A4A69A]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="bg-[#20231E] border border-[#2E332B] p-0.5 rounded-md flex text-xs">
            {['all', 'electricity', 'water'].map((res) => (
              <button
                key={res}
                type="button"
                onClick={() => setResourceFilter(res)}
                className={`px-2.5 py-1 rounded capitalize cursor-pointer ${
                  resourceFilter === res ? 'bg-[#292D27] text-[#F2F0E9] font-medium' : 'text-[#A4A69A]'
                }`}
              >
                {res}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sentry-style Split Issue List + Contextual Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Panel className="lg:col-span-7 overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No matching alerts"
              description="Adjust your status or resource filter, or check back as new readings arrive."
            />
          ) : (
            <div className="divide-y divide-[#2E332B]">
              {filtered.map((al) => {
                const isSelected = activeAlert?.id === al.id;
                return (
                  <button
                    key={al.id}
                    type="button"
                    onClick={() => setSelectedId(al.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-4 cursor-pointer ${
                      isSelected ? 'bg-[#292D27]' : 'hover:bg-[#292D27]/50'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#F2F0E9]">
                          {formatRoomLabel(al.room_number)}
                        </span>
                        <span className="text-[11px] font-mono-tech text-[#7F8376]">
                          Block {al.room_number?.charAt(0)} · Floor {getRoomFloor(al.room_number)}
                        </span>
                        <StatusBadge status={al.is_resolved ? 'resolved' : al.severity} />
                      </div>
                      <p className="text-xs text-[#A4A69A] leading-snug">{humanizeAlertMessage(al)}</p>
                    </div>

                    <div className="shrink-0 text-right space-y-1">
                      <p className="text-[11px] font-mono-tech text-[#F2F0E9]">
                        {al.resource_type === 'electricity'
                          ? `${Number(al.electricity_kwh || 0).toFixed(2)} kWh`
                          : `${Number(al.water_liters || 0).toFixed(1)} L`}
                      </p>
                      <p className="text-[10px] font-mono-tech text-[#7F8376]">{formatDateTime(al.created_at)}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel className="lg:col-span-5 p-5 space-y-5 h-fit">
          {activeAlert ? (
            <>
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#2E332B]">
                <div>
                  <p className="text-[11px] font-mono-tech uppercase tracking-wider text-[#A0AA87]">
                    Block {activeAlert.room_number?.charAt(0)} • Floor {getRoomFloor(activeAlert.room_number)}
                  </p>
                  <h3 className="text-lg font-semibold text-[#F2F0E9] mt-0.5">
                    {formatRoomLabel(activeAlert.room_number)}
                  </h3>
                </div>
                <StatusBadge status={activeAlert.is_resolved ? 'resolved' : activeAlert.severity} />
              </div>

              <div className="space-y-3 text-xs">
                <p className="text-[#F2F0E9] leading-relaxed">{humanizeAlertMessage(activeAlert)}</p>

                <div className="grid grid-cols-2 gap-3 bg-[#171916] border border-[#2E332B] rounded-md p-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#7F8376]">Resource Affected</span>
                    <p className="text-[#F2F0E9] font-medium capitalize mt-0.5">{activeAlert.resource_type}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#7F8376]">Time Detected</span>
                    <p className="text-[#F2F0E9] font-mono-tech mt-0.5">{formatDateTime(activeAlert.created_at)}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#7F8376]">Measured Electricity</span>
                    <p className="text-[#D7A75C] font-mono-tech mt-0.5">
                      {Number(activeAlert.electricity_kwh || 0).toFixed(2)} kWh
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#7F8376]">Measured Water</span>
                    <p className="text-[#A0AA87] font-mono-tech mt-0.5">
                      {Number(activeAlert.water_liters || 0).toFixed(1)} L
                    </p>
                  </div>
                </div>
              </div>

              {/* Relevant Room Context */}
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#7F8376] mb-2">
                  Recent Readings Context ({formatRoomLabel(activeAlert.room_number)})
                </p>
                <div className="border border-[#2E332B] rounded-md bg-[#171916] divide-y divide-[#2E332B] text-xs">
                  {roomHistory.map((r) => (
                    <div key={r.id} className="px-3 py-1.5 flex justify-between text-[#A4A69A]">
                      <span className="font-mono-tech">{formatDateTime(r.recorded_at)}</span>
                      <span className="font-mono-tech text-[#F2F0E9]">
                        {r.electricity_kwh.toFixed(2)} kWh · {r.water_liters.toFixed(1)} L
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#2E332B] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/admin/explorer?roomId=${activeAlert.room_id}`)}
                  className="px-3 py-1.5 rounded-md bg-[#292D27] hover:bg-[#343931] border border-[#3E4439] text-xs text-[#F2F0E9] flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Locate in 3D Twin</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#A0AA87]" />
                </button>

                {!activeAlert.is_resolved && (
                  <button
                    type="button"
                    onClick={() => setConfirmResolveId(activeAlert.id)}
                    className="px-3.5 py-1.5 rounded-md bg-[#A0AA87] hover:bg-[#858E6C] text-[#171916] text-xs font-semibold cursor-pointer"
                  >
                    Mark as Resolved
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-[#A4A69A]">Select an alert from the list to review details.</p>
          )}
        </Panel>
      </div>

      <ConfirmDialog
        open={Boolean(confirmResolveId)}
        title="Resolve facility alert?"
        description="This marks the notice as resolved in the hostel operational log."
        confirmLabel="Mark Resolved"
        onConfirm={handleConfirmResolve}
        onCancel={() => setConfirmResolveId(null)}
      />
    </div>
  );
};

export default AdminAlerts;
