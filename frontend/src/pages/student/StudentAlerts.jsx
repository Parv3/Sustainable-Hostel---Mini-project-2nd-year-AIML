import React, { useContext, useMemo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import { Panel, StatusBadge, EmptyState, LoadingState } from '../../components/ui/DesignSystem';
import {
  formatDateTime,
  formatRoomLabel,
  humanizeAlertMessage,
  resolveRoomMeta,
} from '../../utils/formatters';

const StudentAlerts = () => {
  const { user } = useContext(AuthContext);
  const { blocks, allAlerts, loading } = useContext(FacilityDataContext);
  const roomMeta = useMemo(() => resolveRoomMeta(blocks, user?.room_id), [blocks, user?.room_id]);

  if (loading && allAlerts.length === 0) {
    return <LoadingState message="Loading room notices..." />;
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
          {formatRoomLabel(roomMeta.roomNumber)} · Block {roomMeta.blockName}
        </p>
        <h2 className="text-xl font-semibold text-[#F2F0E9]">Room Usage Notices</h2>
        <p className="text-xs text-[#A4A69A] mt-1">
          Only alerts for your assigned room are shown here.
        </p>
      </div>

      <Panel className="overflow-hidden">
        {allAlerts.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No alerts for your room"
            description="Your electricity and water readings have remained within expected levels."
          />
        ) : (
          <div className="divide-y divide-[#2E332B]">
            {allAlerts.map((al) => (
              <div key={al.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={al.is_resolved ? 'resolved' : al.severity} />
                    <span className="text-xs font-mono-tech text-[#7F8376] capitalize">
                      {al.resource_type}
                    </span>
                    <span className="text-xs font-mono-tech text-[#7F8376]">
                      · {formatDateTime(al.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-[#F2F0E9]">{humanizeAlertMessage(al)}</p>
                </div>
                <div className="text-xs font-mono-tech text-[#A4A69A] shrink-0">
                  {al.resource_type === 'electricity'
                    ? `${Number(al.electricity_kwh || 0).toFixed(2)} kWh/hr`
                    : `${Number(al.water_liters || 0).toFixed(1)} L/hr`}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};

export default StudentAlerts;
