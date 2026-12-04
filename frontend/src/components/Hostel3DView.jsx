import React, { useState, useEffect, useMemo } from 'react';
import api from '../api/axios';
import { Zap, Droplets, AlertTriangle, RotateCcw, Box, Grid, Clock } from 'lucide-react';

/**
 * Interactive 3D Hostel Digital Twin (with 2D Floor Plan fallback).
 * Every room status, consumption value, reading list, and anomaly history comes from the backend API.
 */
const Hostel3DView = ({ roomsOverview = [], onInjectForRoom }) => {
  const [viewMode, setViewMode] = useState('3d'); // '3d' | '2d'
  const [rotX, setRotX] = useState(46);
  const [rotZ, setRotZ] = useState(-22);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomReadings, setRoomReadings] = useState([]);
  const [roomAnomalies, setRoomAnomalies] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const blocks = useMemo(() => {
    const grouped = {};
    for (const r of roomsOverview) {
      if (!grouped[r.block]) grouped[r.block] = [];
      grouped[r.block].push(r);
    }
    return Object.entries(grouped).map(([name, rooms]) => ({ name, rooms }));
  }, [roomsOverview]);

  const activeSelected = useMemo(() => {
    if (!selectedRoom) return roomsOverview[0] || null;
    return roomsOverview.find((r) => r.id === selectedRoom.id) || selectedRoom;
  }, [selectedRoom, roomsOverview]);

  // Fetch real readings & anomaly history whenever selected room or overview refreshes
  useEffect(() => {
    if (!activeSelected?.id) return;
    let cancelled = false;

    const loadRoomHistory = async () => {
      setLoadingDetail(true);
      try {
        const [readRes, alertRes] = await Promise.all([
          api.get(`/rooms/${activeSelected.id}/readings?limit=6`),
          api.get(`/alerts?room_id=${activeSelected.id}&include_resolved=true`),
        ]);
        if (!cancelled) {
          setRoomReadings(readRes.data);
          setRoomAnomalies(alertRes.data);
        }
      } catch (err) {
        console.error('Failed to load room details', err);
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }
    };

    loadRoomHistory();
    return () => {
      cancelled = true;
    };
  }, [activeSelected?.id, activeSelected?.reading_count, activeSelected?.active_anomalies]);

  const handleMouseDown = (e) => {
    if (viewMode !== '3d') return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e) => {
    if (!isDragging || viewMode !== '3d') return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setDragStart({ x: e.clientX, y: e.clientY });
    setRotZ((prev) => Math.max(-85, Math.min(85, prev + dx * 0.4)));
    setRotX((prev) => Math.max(25, Math.min(75, prev - dy * 0.35)));
  };

  const handleMouseUp = () => setIsDragging(false);

  const getRoomColors = (room) => {
    if (room.status === 'anomaly') {
      return {
        top: 'bg-red-500 border-red-200 text-white shadow-[0_0_18px_rgba(239,68,68,0.8)] animate-pulse',
        front: 'bg-red-700',
        side: 'bg-red-800',
        card2d: 'bg-red-50 border-red-400 text-red-900',
        badge: 'bg-red-100 text-red-700',
      };
    }
    if (room.status === 'high') {
      return {
        top: 'bg-orange-500 border-orange-200 text-white hover:bg-orange-400',
        front: 'bg-orange-700',
        side: 'bg-orange-800',
        card2d: 'bg-orange-50 border-orange-300 text-orange-900',
        badge: 'bg-orange-100 text-orange-700',
      };
    }
    if (room.status === 'active') {
      return {
        top: 'bg-emerald-500 border-emerald-200 text-white hover:bg-emerald-400',
        front: 'bg-emerald-700',
        side: 'bg-emerald-800',
        card2d: 'bg-emerald-50 border-emerald-300 text-emerald-900',
        badge: 'bg-emerald-100 text-emerald-700',
      };
    }
    return {
      top: 'bg-slate-200 border-slate-300 text-slate-700 hover:bg-slate-300',
      front: 'bg-slate-400',
      side: 'bg-slate-500',
      card2d: 'bg-slate-50 border-slate-200 text-slate-600',
      badge: 'bg-slate-100 text-slate-600',
    };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: 3D Digital Twin OR 2D Floor Plan Fallback */}
      <div className="lg:col-span-2 bg-slate-900 rounded-2xl p-6 text-white shadow-lg border border-slate-800 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Box className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-lg font-bold">Interactive Hostel Digital Twin (Blocks A, B, C)</h2>
              <p className="text-xs text-slate-400">
                Live SQLite telemetry • Click any room for actual readings &amp; anomaly history
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-800 p-1 rounded-lg flex text-xs">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer ${
                  viewMode === '3d' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5" /> 3D View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer ${
                  viewMode === '2d' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Grid className="w-3.5 h-3.5" /> 2D Fallback
              </button>
            </div>
            {viewMode === '3d' && (
              <button
                type="button"
                onClick={() => { setRotX(46); setRotZ(-22); }}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 mb-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Normal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-orange-500 inline-block" /> High Usage
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" /> ML Anomaly
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 inline-block" /> Idle (No readings)
          </span>
        </div>

        {viewMode === '3d' ? (
          <>
            <div
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="relative flex-1 min-h-[380px] rounded-xl bg-gradient-to-b from-slate-950 to-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
              style={{ perspective: '1100px' }}
            >
              <div
                className="transition-transform duration-75"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `scale(0.64) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`,
                }}
              >
                <div
                  className="p-4 rounded-2xl bg-slate-800/70 border border-slate-700 shadow-2xl flex gap-4 items-end"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {blocks.map((block) => {
                    const floor1 = block.rooms.slice(0, 5);
                    const floor2 = block.rooms.slice(5, 10);
                    return (
                      <div
                        key={block.name}
                        className="flex flex-col items-center gap-6 p-3 rounded-xl bg-slate-900/80 border border-slate-700"
                        style={{ transformStyle: 'preserve-3d' }}
                      >
                        <div className="text-xs font-bold tracking-wider text-emerald-300 uppercase">
                          Block {block.name}
                        </div>

                        {[floor2, floor1].map((floorRooms, fIdx) => (
                          <div
                            key={fIdx}
                            className="flex gap-1.5"
                            style={{
                              transformStyle: 'preserve-3d',
                              transform: `translateZ(${(1 - fIdx) * 14 + 4}px)`,
                            }}
                          >
                            {floorRooms.map((room) => {
                              const c = getRoomColors(room);
                              const isSelected = activeSelected?.id === room.id;
                              const depth = Math.min(20, Math.max(10, Math.round(10 + room.total_electricity_kwh * 0.4)));

                              return (
                                <button
                                  key={room.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedRoom(room);
                                  }}
                                  title={`${room.room_number}: ${room.latest_electricity_kwh} kWh | ${room.latest_water_liters} L`}
                                  className={`relative w-11 h-11 rounded-md border text-[10px] font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${c.top} ${
                                    isSelected ? 'ring-2 ring-yellow-300 scale-110' : ''
                                  }`}
                                  style={{
                                    transformStyle: 'preserve-3d',
                                    transform: `translateZ(${depth}px)`,
                                  }}
                                >
                                  <span>{room.room_number}</span>
                                  <span className="text-[9px] opacity-90">{room.latest_electricity_kwh.toFixed(1)}kW</span>
                                  <span
                                    className={`pointer-events-none absolute left-0 right-0 top-full origin-top ${c.front}`}
                                    style={{ height: `${depth}px`, transform: 'rotateX(-90deg)' }}
                                  />
                                  <span
                                    className={`pointer-events-none absolute top-0 bottom-0 left-full origin-left ${c.side}`}
                                    style={{ width: `${depth}px`, transform: 'rotateY(90deg)' }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-xs text-slate-300">
              <label className="flex items-center gap-3">
                <span className="w-20">Tilt ({Math.round(rotX)}°)</span>
                <input
                  type="range"
                  min="25"
                  max="75"
                  value={rotX}
                  onChange={(e) => setRotX(Number(e.target.value))}
                  className="flex-1 accent-emerald-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-3">
                <span className="w-20">Rotate ({Math.round(rotZ)}°)</span>
                <input
                  type="range"
                  min="-85"
                  max="85"
                  value={rotZ}
                  onChange={(e) => setRotZ(Number(e.target.value))}
                  className="flex-1 accent-emerald-500 cursor-pointer"
                />
              </label>
            </div>
          </>
        ) : (
          /* 2D Floor Plan Fallback */
          <div className="space-y-4 flex-1 bg-slate-950 rounded-xl p-4 border border-slate-800">
            {blocks.map((block) => {
              const floor1 = block.rooms.slice(0, 5);
              const floor2 = block.rooms.slice(5, 10);
              return (
                <div key={block.name} className="bg-slate-900 rounded-xl p-4 border border-slate-800 space-y-3">
                  <h3 className="text-sm font-bold text-emerald-300">Block {block.name} — Floor Plan</h3>
                  {[
                    { label: 'Floor 2', rooms: floor2 },
                    { label: 'Floor 1', rooms: floor1 },
                  ].map((fl) => (
                    <div key={fl.label} className="space-y-1.5">
                      <span className="text-[11px] uppercase tracking-wider text-slate-400">{fl.label}</span>
                      <div className="grid grid-cols-5 gap-2">
                        {fl.rooms.map((room) => {
                          const c = getRoomColors(room);
                          const isSelected = activeSelected?.id === room.id;
                          return (
                            <button
                              key={room.id}
                              type="button"
                              onClick={() => setSelectedRoom(room)}
                              className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${c.card2d} ${
                                isSelected ? 'ring-2 ring-yellow-400' : ''
                              }`}
                            >
                              <div className="font-bold text-xs">{room.room_number}</div>
                              <div className="text-[10px]">{room.latest_electricity_kwh.toFixed(2)} kWh</div>
                              <div className="text-[10px]">{room.latest_water_liters.toFixed(1)} L</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Selected Room Telemetry + Actual Reading & Anomaly History */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between space-y-4">
        {activeSelected ? (
          <>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Block {activeSelected.block} Room Telemetry
                  </p>
                  <h3 className="text-2xl font-bold text-slate-800">{activeSelected.room_number}</h3>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getRoomColors(activeSelected).badge}`}>
                  {activeSelected.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                  <div className="flex items-center gap-1.5 text-amber-700 text-xs font-semibold">
                    <Zap className="w-4 h-4" /> Latest Elec
                  </div>
                  <p className="text-xl font-bold text-slate-800 mt-1">
                    {activeSelected.latest_electricity_kwh.toFixed(2)} <span className="text-xs font-normal">kWh</span>
                  </p>
                  <p className="text-[11px] text-slate-500">Total: {activeSelected.total_electricity_kwh.toFixed(2)} kWh</p>
                </div>

                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                  <div className="flex items-center gap-1.5 text-blue-700 text-xs font-semibold">
                    <Droplets className="w-4 h-4" /> Latest Water
                  </div>
                  <p className="text-xl font-bold text-slate-800 mt-1">
                    {activeSelected.latest_water_liters.toFixed(1)} <span className="text-xs font-normal">L</span>
                  </p>
                  <p className="text-[11px] text-slate-500">Total: {activeSelected.total_water_liters.toFixed(1)} L</p>
                </div>
              </div>

              {/* Recent Readings from DB */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Recent Readings ({activeSelected.reading_count} total)
                </h4>
                {loadingDetail && roomReadings.length === 0 ? (
                  <p className="text-xs text-slate-400">Loading readings...</p>
                ) : roomReadings.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-slate-50 p-2.5 rounded-lg">No readings logged yet for this room.</p>
                ) : (
                  <div className="max-h-28 overflow-y-auto border border-slate-100 rounded-lg divide-y divide-slate-100 text-xs">
                    {roomReadings.map((r) => (
                      <div key={r.id} className="px-2.5 py-1.5 flex justify-between text-slate-600">
                        <span>{new Date(r.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                        <span className="font-mono">
                          {r.electricity_kwh.toFixed(2)} kWh • {r.water_liters.toFixed(1)} L
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Anomaly History from DB */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> Anomaly History ({roomAnomalies.length})
                </h4>
                {roomAnomalies.length === 0 ? (
                  <p className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg border border-emerald-100">
                    No anomalies recorded for {activeSelected.room_number}.
                  </p>
                ) : (
                  <div className="max-h-36 overflow-y-auto space-y-2">
                    {roomAnomalies.map((an) => (
                      <div
                        key={an.id}
                        className={`p-2.5 rounded-lg border text-xs ${
                          an.is_resolved ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-red-50 border-red-200 text-red-800'
                        }`}
                      >
                        <div className="flex justify-between font-semibold mb-0.5">
                          <span className="capitalize">{an.resource_type} ({an.severity})</span>
                          <span>{an.is_resolved ? 'Resolved' : 'Active'}</span>
                        </div>
                        <p className="text-[11px]">{an.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {onInjectForRoom && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-500">Test ML Detection on {activeSelected.room_number}:</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onInjectForRoom('electricity', activeSelected.id)}
                    className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Inject Elec Spike
                  </button>
                  <button
                    type="button"
                    onClick={() => onInjectForRoom('water', activeSelected.id)}
                    className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Inject Water Leak
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="text-slate-500 text-sm">Select a room from the 3D or 2D campus view to inspect telemetry.</p>
        )}
      </div>
    </div>
  );
};

export default Hostel3DView;
