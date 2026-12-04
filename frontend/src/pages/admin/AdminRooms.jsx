import React, { useContext, useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Search, Box, X } from 'lucide-react';
import api from '../../api/axios';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import { Panel, StatusBadge, LoadingState } from '../../components/ui/DesignSystem';
import { CHART_AXIS_STYLE, CHART_TOOLTIP_STYLE } from '../../styles/tokens';
import { formatDateTime, formatRoomLabel, formatShortTime, getRoomFloor } from '../../utils/formatters';

const AdminRooms = () => {
  const { roomsOverview, loading } = useContext(FacilityDataContext);
  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchParams] = useSearchParams();
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomReadings, setRoomReadings] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const preselect = searchParams.get('selected');
    if (preselect && roomsOverview.length > 0) {
      const match = roomsOverview.find((r) => String(r.id) === String(preselect));
      if (match) setSelectedRoom(match);
    }
  }, [searchParams, roomsOverview]);

  useEffect(() => {
    if (!selectedRoom?.id) return undefined;
    let cancelled = false;
    api
      .get(`/rooms/${selectedRoom.id}/readings?limit=24`)
      .then((res) => {
        if (!cancelled) {
          setRoomReadings(
            [...res.data].reverse().map((r) => ({
              ...r,
              label: formatShortTime(r.recorded_at),
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedRoom?.id]);

  const filteredRooms = useMemo(() => {
    return roomsOverview.filter((r) => {
      if (blockFilter !== 'ALL' && r.block !== blockFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (!r.room_number.toLowerCase().includes(q) && !formatRoomLabel(r.room_number).toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [roomsOverview, blockFilter, statusFilter, search]);

  if (loading && roomsOverview.length === 0) {
    return <LoadingState message="Loading room directory..." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
            Room Directory
          </p>
          <h2 className="text-xl font-semibold text-[#F2F0E9]">All Hostel Rooms ({filteredRooms.length})</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#7F8376] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search room (e.g. A001)"
              className="pl-8 pr-3 py-1.5 rounded-md bg-[#20231E] border border-[#2E332B] focus:border-[#A0AA87] outline-none text-xs text-[#F2F0E9]"
            />
          </div>

          <select
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value)}
            aria-label="Filter by block"
            className="px-3 py-1.5 rounded-md bg-[#20231E] border border-[#2E332B] text-xs text-[#F2F0E9] outline-none cursor-pointer"
          >
            <option value="ALL">All Blocks</option>
            <option value="A">Block A</option>
            <option value="B">Block B</option>
            <option value="C">Block C</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-1.5 rounded-md bg-[#20231E] border border-[#2E332B] text-xs text-[#F2F0E9] outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="anomaly">Critical Attention</option>
            <option value="high">High Usage</option>
            <option value="active">Normal</option>
            <option value="idle">No Recent Readings</option>
          </select>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${selectedRoom ? 'xl:grid-cols-12' : ''} gap-5`}>
        <Panel className={`${selectedRoom ? 'xl:col-span-7' : ''} overflow-x-auto`}>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#2E332B] text-[#7F8376] uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Room</th>
                <th className="py-3 px-3">Block</th>
                <th className="py-3 px-3">Floor</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Electricity</th>
                <th className="py-3 px-3">Water</th>
                <th className="py-3 px-4">Last Reading</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E332B]">
              {filteredRooms.map((room) => {
                const isSelected = selectedRoom?.id === room.id;
                return (
                  <tr
                    key={room.id}
                    onClick={() => setSelectedRoom(room)}
                    className={`transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#292D27]' : 'hover:bg-[#292D27]/50'
                    }`}
                  >
                    <td className="py-3 px-4 font-semibold text-[#F2F0E9]">{formatRoomLabel(room.room_number)}</td>
                    <td className="py-3 px-3 text-[#A4A69A]">Block {room.block}</td>
                    <td className="py-3 px-3 font-mono-tech text-[#A4A69A]">
                      Floor {getRoomFloor(room.room_number)}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={room.status} />
                    </td>
                    <td className="py-3 px-3 font-mono-tech text-[#D7A75C]">
                      {room.latest_electricity_kwh.toFixed(2)} kWh
                    </td>
                    <td className="py-3 px-3 font-mono-tech text-[#A0AA87]">
                      {room.latest_water_liters.toFixed(1)} L
                    </td>
                    <td className="py-3 px-4 font-mono-tech text-[#7F8376]">
                      {formatDateTime(room.last_recorded_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>

        {selectedRoom && (
          <Panel className="xl:col-span-5 p-5 space-y-5 h-fit">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#2E332B]">
              <div>
                <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
                  Block {selectedRoom.block} · Floor {getRoomFloor(selectedRoom.room_number)}
                </p>
                <h3 className="text-lg font-semibold text-[#F2F0E9] mt-0.5">
                  {formatRoomLabel(selectedRoom.room_number)}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedRoom.status} />
                <button
                  type="button"
                  onClick={() => setSelectedRoom(null)}
                  className="text-[#7F8376] hover:text-[#F2F0E9] cursor-pointer"
                  aria-label="Close room detail"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-[#171916] border border-[#2E332B] rounded-md p-3.5 text-xs">
              <div>
                <span className="text-[#7F8376] text-[10px] uppercase">Cumulative Electricity</span>
                <p className="text-base font-mono-tech font-semibold text-[#D7A75C] mt-0.5">
                  {selectedRoom.total_electricity_kwh.toFixed(2)} kWh
                </p>
              </div>
              <div>
                <span className="text-[#7F8376] text-[10px] uppercase">Cumulative Water</span>
                <p className="text-base font-mono-tech font-semibold text-[#A0AA87] mt-0.5">
                  {selectedRoom.total_water_liters.toFixed(1)} L
                </p>
              </div>
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#7F8376] mb-2">
                Recent Consumption History
              </p>
              <div className="h-52 bg-[#171916] border border-[#2E332B] rounded-md p-2">
                {roomReadings.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#7F8376]">
                    No readings recorded for this room yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={roomReadings}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#292D27" />
                      <XAxis dataKey="label" {...CHART_AXIS_STYLE} />
                      <YAxis {...CHART_AXIS_STYLE} width={34} />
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
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/admin/explorer?roomId=${selectedRoom.id}`)}
              className="w-full py-2 px-3 rounded-md bg-[#A0AA87] hover:bg-[#858E6C] text-[#171916] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Box className="w-4 h-4" />
              Locate Room in 3D Hostel Model
            </button>
          </Panel>
        )}
      </div>
    </div>
  );
};

export default AdminRooms;
