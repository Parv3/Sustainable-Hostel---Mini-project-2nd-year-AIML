import React, { useContext } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import Hostel3DView from '../../components/Hostel3DView';
import { LoadingState } from '../../components/ui/DesignSystem';

const HostelExplorer = () => {
  const { roomsOverview, loading } = useContext(FacilityDataContext);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const roomId = searchParams.get('roomId');

  if (loading && roomsOverview.length === 0) {
    return <LoadingState message="Loading 3D hostel facility twin..." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
            Spatial Inspection
          </p>
          <h2 className="text-xl font-semibold text-[#F2F0E9]">Hostel Digital Twin Explorer</h2>
        </div>
        <p className="text-xs text-[#A4A69A]">
          Drag to orbit · Hold Shift + Drag to pan · Select any room across Blocks A, B and C
        </p>
      </div>

      <Hostel3DView
        roomsOverview={roomsOverview}
        initialRoomId={roomId}
        onOpenRoomDetail={(room) => navigate(`/admin/rooms?selected=${room.id}`)}
      />
    </div>
  );
};

export default HostelExplorer;
