import React, { useContext, useMemo } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import { Panel, SectionHeader } from '../../components/ui/DesignSystem';
import { formatRoomLabel, resolveRoomMeta } from '../../utils/formatters';

const StudentProfile = () => {
  const { user } = useContext(AuthContext);
  const { blocks, studentReadings } = useContext(FacilityDataContext);
  const roomMeta = useMemo(() => resolveRoomMeta(blocks, user?.room_id), [blocks, user?.room_id]);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
          Account
        </p>
        <h2 className="text-xl font-semibold text-[#F2F0E9]">My Profile &amp; Assigned Room</h2>
      </div>

      <Panel className="p-5 space-y-4">
        <SectionHeader
          title="Resident Information"
          subtitle="Your account is scoped exclusively to your assigned hostel room"
        />

        <div className="divide-y divide-[#2E332B] border border-[#2E332B] rounded-md bg-[#171916] text-xs">
          <div className="px-4 py-3 flex justify-between">
            <span className="text-[#A4A69A]">Email</span>
            <span className="text-[#F2F0E9] font-medium">{user?.email}</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-[#A4A69A]">Role</span>
            <span className="text-[#F2F0E9] capitalize">Hostel Resident</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-[#A4A69A]">Assigned Room</span>
            <span className="text-[#A0AA87] font-mono-tech font-medium">
              {formatRoomLabel(roomMeta.roomNumber)}
            </span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-[#A4A69A]">Block &amp; Floor</span>
            <span className="text-[#F2F0E9]">
              Block {roomMeta.blockName} · Floor {roomMeta.floor}
            </span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-[#A4A69A]">Room Capacity</span>
            <span className="text-[#F2F0E9] font-mono-tech">{roomMeta.capacity} Residents</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-[#A4A69A]">Recent Logged Intervals</span>
            <span className="text-[#F2F0E9] font-mono-tech">{studentReadings.length} intervals</span>
          </div>
        </div>
      </Panel>
    </div>
  );
};

export default StudentProfile;
