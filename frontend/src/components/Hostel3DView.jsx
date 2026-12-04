import React, { useState, useEffect, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Zap,
  Droplets,
  RotateCcw,
  Box,
  Grid,
  ZoomIn,
  ZoomOut,
  Move,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import api from '../api/axios';
import { StatusBadge } from './ui/DesignSystem';
import { CHART_TOOLTIP_STYLE } from '../styles/tokens';
import {
  formatRoomLabel,
  getRoomFloor,
  humanizeAlertMessage,
  formatShortTime,
} from '../utils/formatters';

/**
 * Architectural 3D Hostel Digital Twin (with 2D Floor Plan fallback).
 * Reuses the lightweight CSS 3D isometric model enhanced with pan, zoom,
 * block filtering, architectural lighting/materials, and live backend room telemetry.
 */
const Hostel3DView = ({
  roomsOverview = [],
  initialRoomId = null,
  onInjectForRoom = null,
  showDemoControls = false,
  onOpenRoomDetail = null,
  compact = false,
}) => {
  const [viewMode, setViewMode] = useState('3d');
  const [blockFilter, setBlockFilter] = useState('ALL');
  const [rotX, setRotX] = useState(48);
  const [rotZ, setRotZ] = useState(-24);
  const [zoom, setZoom] = useState(0.74);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomReadings, setRoomReadings] = useState([]);
  const [roomAnomalies, setRoomAnomalies] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (initialRoomId && roomsOverview.length > 0) {
      const match = roomsOverview.find((r) => r.id === Number(initialRoomId));
      if (match) {
        setSelectedRoom(match);
        setBlockFilter(match.block);
      }
    }
  }, [initialRoomId, roomsOverview]);

  const blocks = useMemo(() => {
    const grouped = {};
    for (const r of roomsOverview) {
      if (blockFilter !== 'ALL' && r.block !== blockFilter) continue;
      if (!grouped[r.block]) grouped[r.block] = [];
      grouped[r.block].push(r);
    }
    return Object.entries(grouped).map(([name, rooms]) => ({ name, rooms }));
  }, [roomsOverview, blockFilter]);

  const activeSelected = useMemo(() => {
    if (!selectedRoom) {
      const flagged = roomsOverview.find((r) => r.status === 'anomaly');
      return flagged || roomsOverview[0] || null;
    }
    return roomsOverview.find((r) => r.id === selectedRoom.id) || selectedRoom;
  }, [selectedRoom, roomsOverview]);

  useEffect(() => {
    setRoomReadings([]);
    setRoomAnomalies([]);
  }, [activeSelected?.id]);

  useEffect(() => {
    if (!activeSelected?.id) return undefined;
    let cancelled = false;

    const loadRoomHistory = async () => {
      setLoadingDetail(true);
      try {
        const [readRes, alertRes] = await Promise.all([
          api.get(`/rooms/${activeSelected.id}/readings?limit=12`),
          api.get(`/alerts?room_id=${activeSelected.id}&include_resolved=true`),
        ]);
        if (!cancelled) {
          setRoomReadings(
            [...readRes.data].reverse().map((r) => ({
              ...r,
              time: formatShortTime(r.recorded_at),
            }))
          );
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

  const resetCamera = () => {
    setRotX(48);
    setRotZ(-24);
    setZoom(blockFilter === 'ALL' ? 0.74 : 0.96);
    setPan({ x: 0, y: 0 });
  };

  const handleSelectBlock = (blk) => {
    setBlockFilter(blk);
    setPan({ x: 0, y: 0 });
    setZoom(blk === 'ALL' ? 0.74 : 0.96);
  };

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

    if (panMode || e.shiftKey) {
      setPan((p) => ({
        x: Math.max(-180, Math.min(180, p.x + dx)),
        y: Math.max(-120, Math.min(120, p.y + dy)),
      }));
    } else {
      setRotZ((prev) => Math.max(-85, Math.min(85, prev + dx * 0.38)));
      setRotX((prev) => Math.max(24, Math.min(72, prev - dy * 0.32)));
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  const getRoomMaterial = (room) => {
    if (room.status === 'anomaly') {
      return {
        top: 'bg-[#7F3D36] border-[#C96B60] text-[#F2F0E9]',
        front: 'bg-[#5E2B26]',
        side: 'bg-[#461F1B]',
        flat: 'bg-[#C96B60]/18 border-[#C96B60]/60 text-[#F2F0E9]',
        marker: '!',
        markerClass: 'bg-[#C96B60] text-[#171916]',
      };
    }
    if (room.status === 'high') {
      return {
        top: 'bg-[#7A5E31] border-[#D7A75C] text-[#F2F0E9]',
        front: 'bg-[#5A4422]',
        side: 'bg-[#443319]',
        flat: 'bg-[#D7A75C]/18 border-[#D7A75C]/60 text-[#F2F0E9]',
        marker: '▲',
        markerClass: 'bg-[#D7A75C] text-[#171916]',
      };
    }
    if (room.status === 'active') {
      return {
        top: 'bg-[#3C4A36] border-[#829D78] text-[#F2F0E9] hover:bg-[#46563F]',
        front: 'bg-[#2B3527]',
        side: 'bg-[#20281D]',
        flat: 'bg-[#829D78]/14 border-[#829D78]/45 text-[#F2F0E9]',
        marker: '●',
        markerClass: 'bg-[#829D78] text-[#171916]',
      };
    }
    return {
      top: 'bg-[#2D312B] border-[#4A5046] text-[#A4A69A] hover:bg-[#363B34]',
      front: 'bg-[#222520]',
      side: 'bg-[#1A1C18]',
      flat: 'bg-[#292D27] border-[#3E4439] text-[#A4A69A]',
      marker: '—',
      markerClass: 'bg-[#6C7066] text-[#171916]',
    };
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left: Architectural 3D Digital Twin / 2D Blueprint */}
      <div className="xl:col-span-8 bg-[#20231E] border border-[#2E332B] rounded-lg p-5 flex flex-col">
        {/* Top Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2E332B]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
                Digital Twin
              </span>
              <span className="text-[#3E4439]">•</span>
              <span className="text-[11px] font-mono-tech text-[#A4A69A]">30 Rooms / 2 Floors</span>
            </div>
            <h2 className="text-lg font-semibold text-[#F2F0E9] mt-0.5">
              Hostel Facility Spatial Monitor
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Block Switcher */}
            <div className="bg-[#171916] border border-[#2E332B] p-0.5 rounded-md flex text-[11px]">
              {['ALL', 'A', 'B', 'C'].map((blk) => (
                <button
                  key={blk}
                  type="button"
                  onClick={() => handleSelectBlock(blk)}
                  className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                    blockFilter === blk
                      ? 'bg-[#292D27] text-[#F2F0E9] font-medium'
                      : 'text-[#A4A69A] hover:text-[#F2F0E9]'
                  }`}
                >
                  {blk === 'ALL' ? 'All Blocks' : `Block ${blk}`}
                </button>
              ))}
            </div>

            {/* 3D / 2D Toggle */}
            <div className="bg-[#171916] border border-[#2E332B] p-0.5 rounded-md flex text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-[#858E6C] text-[#171916] font-semibold'
                    : 'text-[#A4A69A] hover:text-[#F2F0E9]'
                }`}
              >
                <Box className="w-3.5 h-3.5" /> 3D View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 cursor-pointer ${
                  viewMode === '2d'
                    ? 'bg-[#858E6C] text-[#171916] font-semibold'
                    : 'text-[#A4A69A] hover:text-[#F2F0E9]'
                }`}
              >
                <Grid className="w-3.5 h-3.5" /> 2D Plan
              </button>
            </div>
          </div>
        </div>

        {/* Accessible Status Legend & Camera Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3 text-[11px] text-[#A4A69A]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#829D78] text-[#171916] text-[9px] font-bold inline-flex items-center justify-center">
                ●
              </span>
              Normal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#D7A75C] text-[#171916] text-[9px] font-bold inline-flex items-center justify-center">
                ▲
              </span>
              High Usage
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#C96B60] text-[#171916] text-[9px] font-bold inline-flex items-center justify-center">
                !
              </span>
              Critical Attention
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#6C7066] text-[#171916] text-[9px] font-bold inline-flex items-center justify-center">
                —
              </span>
              No Recent Readings
            </span>
          </div>

          {viewMode === '3d' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                className="p-1.5 rounded bg-[#171916] border border-[#2E332B] hover:border-[#3E4439] text-[#A4A69A] hover:text-[#F2F0E9] cursor-pointer"
                aria-label="Zoom out"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
                className="p-1.5 rounded bg-[#171916] border border-[#2E332B] hover:border-[#3E4439] text-[#A4A69A] hover:text-[#F2F0E9] cursor-pointer"
                aria-label="Zoom in"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPanMode((p) => !p)}
                className={`px-2 py-1 rounded border text-[11px] flex items-center gap-1 cursor-pointer ${
                  panMode
                    ? 'bg-[#A0AA87] text-[#171916] border-[#A0AA87] font-semibold'
                    : 'bg-[#171916] border-[#2E332B] text-[#A4A69A] hover:text-[#F2F0E9]'
                }`}
                title="Toggle drag-to-pan (or hold Shift + drag)"
              >
                <Move className="w-3 h-3" /> Pan
              </button>
              <button
                type="button"
                onClick={resetCamera}
                className="px-2 py-1 rounded bg-[#171916] border border-[#2E332B] hover:border-[#3E4439] text-[#A4A69A] hover:text-[#F2F0E9] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>
          )}
        </div>

        {/* Interactive Stage */}
        {viewMode === '3d' ? (
          <>
            <div
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className={`relative flex-1 ${
                compact ? 'min-h-[390px]' : 'min-h-[450px]'
              } rounded-md bg-[#141613] border border-[#2E332B] overflow-hidden flex items-center justify-center select-none ${
                panMode ? 'cursor-move' : 'cursor-grab active:cursor-grabbing'
              }`}
              style={{
                perspective: '1250px',
                backgroundImage:
                  'radial-gradient(circle at 50% 45%, rgba(160, 170, 135, 0.06) 0%, rgba(20, 22, 19, 0) 68%)',
              }}
            >
              <div
                className="transition-transform duration-100"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`,
                }}
              >
                {/* Architectural Ground Plinth */}
                <div
                  className="p-5 rounded-lg bg-[#1C1F1A] border border-[#353A31] shadow-[0_28px_60px_rgba(0,0,0,0.65)] flex gap-5 items-end"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {blocks.map((block) => {
                    const floor1 = block.rooms.slice(0, 5);
                    const floor2 = block.rooms.slice(5, 10);

                    return (
                      <div
                        key={block.name}
                        className="flex flex-col items-center gap-6 p-3.5 rounded-md bg-[#232721] border border-[#363C32]"
                        style={{ transformStyle: 'preserve-3d' }}
                      >
                        <div className="w-full flex items-center justify-between border-b border-[#32372E] pb-1.5">
                          <span className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
                            Block {block.name}
                          </span>
                          <span className="text-[10px] font-mono-tech text-[#7F8376]">2 Floors</span>
                        </div>

                        {[
                          { label: 'F2', rooms: floor2, z: 18 },
                          { label: 'F1', rooms: floor1, z: 4 },
                        ].map((floor) => (
                          <div
                            key={floor.label}
                            className="flex items-center gap-1.5"
                            style={{
                              transformStyle: 'preserve-3d',
                              transform: `translateZ(${floor.z}px)`,
                            }}
                          >
                            <span className="text-[9px] font-mono-tech text-[#7F8376] w-4">{floor.label}</span>
                            {floor.rooms.map((room) => {
                              const mat = getRoomMaterial(room);
                              const isSelected = activeSelected?.id === room.id;
                              const depth = Math.min(
                                20,
                                Math.max(11, Math.round(11 + room.total_electricity_kwh * 0.35))
                              );

                              return (
                                <button
                                  key={room.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedRoom(room);
                                  }}
                                  aria-label={`${formatRoomLabel(room.room_number)}, ${room.status}`}
                                  title={`${formatRoomLabel(room.room_number)}: ${room.latest_electricity_kwh.toFixed(
                                    2
                                  )} kWh • ${room.latest_water_liters.toFixed(1)} L`}
                                  className={`relative w-11 h-11 rounded-[4px] border text-[10px] flex flex-col items-center justify-center transition-all cursor-pointer ${
                                    mat.top
                                  } ${isSelected ? 'ring-2 ring-[#F0EFE8] scale-110 z-10' : ''}`}
                                  style={{
                                    transformStyle: 'preserve-3d',
                                    transform: `translateZ(${depth}px)`,
                                  }}
                                >
                                  <span className="font-mono-tech font-semibold leading-none">
                                    {room.room_number}
                                  </span>
                                  <span className="text-[9px] font-mono-tech opacity-80 mt-0.5">
                                    {room.latest_electricity_kwh.toFixed(1)}
                                  </span>
                                  {room.status !== 'active' && (
                                    <span
                                      className={`absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-sm text-[8px] font-bold flex items-center justify-center ${mat.markerClass}`}
                                    >
                                      {mat.marker}
                                    </span>
                                  )}

                                  {/* 3D Architectural Side Faces */}
                                  <span
                                    className={`pointer-events-none absolute left-0 right-0 top-full origin-top ${mat.front}`}
                                    style={{ height: `${depth}px`, transform: 'rotateX(-90deg)' }}
                                  />
                                  <span
                                    className={`pointer-events-none absolute top-0 bottom-0 left-full origin-left ${mat.side}`}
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

            {/* Camera Sliders */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4 text-[11px] text-[#A4A69A]">
              <label className="flex items-center gap-2.5">
                <span className="w-16 font-mono-tech">Tilt {Math.round(rotX)}°</span>
                <input
                  type="range"
                  min="24"
                  max="72"
                  value={rotX}
                  onChange={(e) => setRotX(Number(e.target.value))}
                  className="flex-1 accent-[#A0AA87] cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-2.5">
                <span className="w-16 font-mono-tech">Yaw {Math.round(rotZ)}°</span>
                <input
                  type="range"
                  min="-85"
                  max="85"
                  value={rotZ}
                  onChange={(e) => setRotZ(Number(e.target.value))}
                  className="flex-1 accent-[#A0AA87] cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-2.5">
                <span className="w-16 font-mono-tech">Zoom {Math.round(zoom * 100)}%</span>
                <input
                  type="range"
                  min="50"
                  max="125"
                  value={Math.round(zoom * 100)}
                  onChange={(e) => setZoom(Number(e.target.value) / 100)}
                  className="flex-1 accent-[#A0AA87] cursor-pointer"
                />
              </label>
            </div>
          </>
        ) : (
          /* Clean 2D Architectural Floor Plan Fallback */
          <div className="space-y-4 flex-1 bg-[#141613] rounded-md p-4 border border-[#2E332B]">
            {blocks.map((block) => {
              const floor1 = block.rooms.slice(0, 5);
              const floor2 = block.rooms.slice(5, 10);
              return (
                <div key={block.name} className="bg-[#20231E] rounded-md p-4 border border-[#2E332B] space-y-3">
                  <div className="flex justify-between items-center border-b border-[#2E332B] pb-2">
                    <h3 className="text-xs font-mono-tech uppercase tracking-widest text-[#A0AA87]">
                      Block {block.name} — Floor Plan
                    </h3>
                    <span className="text-[11px] text-[#7F8376]">{block.rooms.length} Rooms</span>
                  </div>
                  {[
                    { label: 'Floor 2', rooms: floor2 },
                    { label: 'Floor 1', rooms: floor1 },
                  ].map((fl) => (
                    <div key={fl.label} className="space-y-1.5">
                      <span className="text-[10px] font-mono-tech uppercase tracking-wider text-[#7F8376]">
                        {fl.label}
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {fl.rooms.map((room) => {
                          const mat = getRoomMaterial(room);
                          const isSelected = activeSelected?.id === room.id;
                          return (
                            <button
                              key={room.id}
                              type="button"
                              onClick={() => setSelectedRoom(room)}
                              className={`p-2.5 rounded-md border text-left transition-all cursor-pointer ${
                                mat.flat
                              } ${isSelected ? 'ring-2 ring-[#F0EFE8]' : ''}`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono-tech font-semibold text-xs">{room.room_number}</span>
                                <span className="text-[10px] font-bold">{mat.marker}</span>
                              </div>
                              <div className="text-[11px] font-mono-tech mt-1 text-[#A4A69A]">
                                {room.latest_electricity_kwh.toFixed(2)} kWh
                              </div>
                              <div className="text-[11px] font-mono-tech text-[#7F8376]">
                                {room.latest_water_liters.toFixed(1)} L
                              </div>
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

      {/* Right: Contextual Room Inspector */}
      <div className="xl:col-span-4 bg-[#20231E] border border-[#2E332B] rounded-lg p-5 flex flex-col justify-between space-y-5">
        {activeSelected ? (
          <>
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#2E332B]">
                <div>
                  <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A4A69A]">
                    Block {activeSelected.block} • Floor {getRoomFloor(activeSelected.room_number)}
                  </p>
                  <h3 className="text-xl font-semibold text-[#F2F0E9] mt-0.5">
                    {formatRoomLabel(activeSelected.room_number)}
                  </h3>
                </div>
                <StatusBadge status={activeSelected.status} />
              </div>

              {/* Electricity & Water Telemetry */}
              <div className="grid grid-cols-2 divide-x divide-[#2E332B] bg-[#171916] border border-[#2E332B] rounded-md">
                <div className="p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A4A69A]">
                    <Zap className="w-3.5 h-3.5 text-[#D7A75C]" /> Electricity
                  </div>
                  <p className="text-lg font-semibold font-mono-tech text-[#F2F0E9] mt-1">
                    {activeSelected.latest_electricity_kwh.toFixed(2)}{' '}
                    <span className="text-[11px] text-[#7F8376]">kWh</span>
                  </p>
                  <p className="text-[10px] font-mono-tech text-[#7F8376] mt-0.5">
                    Cumulative: {activeSelected.total_electricity_kwh.toFixed(1)} kWh
                  </p>
                </div>

                <div className="p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A4A69A]">
                    <Droplets className="w-3.5 h-3.5 text-[#A0AA87]" /> Water
                  </div>
                  <p className="text-lg font-semibold font-mono-tech text-[#F2F0E9] mt-1">
                    {activeSelected.latest_water_liters.toFixed(1)}{' '}
                    <span className="text-[11px] text-[#7F8376]">L</span>
                  </p>
                  <p className="text-[10px] font-mono-tech text-[#7F8376] mt-0.5">
                    Cumulative: {activeSelected.total_water_liters.toFixed(1)} L
                  </p>
                </div>
              </div>

              {/* Recent Usage Sparkline */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] uppercase tracking-wider text-[#A4A69A] font-medium">
                    Recent Electricity Trend
                  </span>
                  <span className="text-[10px] font-mono-tech text-[#7F8376]">
                    {activeSelected.reading_count} readings logged
                  </span>
                </div>
                <div className="h-28 bg-[#171916] border border-[#2E332B] rounded-md p-2">
                  {loadingDetail && roomReadings.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-[11px] text-[#7F8376]">
                      Loading readings...
                    </div>
                  ) : roomReadings.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-[11px] text-[#7F8376]">
                      No recent readings recorded
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={roomReadings}>
                        <XAxis dataKey="time" hide />
                        <YAxis hide domain={[0, 'auto']} />
                        <Tooltip {...CHART_TOOLTIP_STYLE} />
                        <Area
                          type="monotone"
                          dataKey="electricity_kwh"
                          name="Electricity (kWh)"
                          stroke="#D7A75C"
                          fill="#D7A75C"
                          fillOpacity={0.14}
                          strokeWidth={1.75}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Recent Readings & Alert History */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] uppercase tracking-wider text-[#A4A69A] font-medium flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Room Activity &amp; Alerts
                  </span>
                  <span className="text-[10px] font-mono-tech text-[#7F8376]">
                    {roomAnomalies.length} notice(s)
                  </span>
                </div>
                {roomAnomalies.length === 0 ? (
                  <p className="text-xs text-[#A4A69A] bg-[#171916] border border-[#2E332B] rounded-md p-3">
                    No unusual consumption notices recorded for {formatRoomLabel(activeSelected.room_number)}.
                  </p>
                ) : (
                  <div className="max-h-36 overflow-y-auto space-y-2">
                    {roomAnomalies.slice(0, 4).map((an) => (
                      <div
                        key={an.id}
                        className={`p-2.5 rounded-md border text-xs ${
                          an.is_resolved
                            ? 'bg-[#171916] border-[#2E332B] text-[#A4A69A]'
                            : 'bg-[#C96B60]/10 border-[#C96B60]/40 text-[#F2F0E9]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-mono-tech uppercase text-[#A4A69A]">
                            {an.resource_type} • {formatShortTime(an.created_at)}
                          </span>
                          <StatusBadge status={an.is_resolved ? 'resolved' : 'anomaly'} />
                        </div>
                        <p className="text-[11px] leading-snug">
                          {showDemoControls ? an.message : humanizeAlertMessage(an)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Action */}
            <div className="pt-3 border-t border-[#2E332B] space-y-2">
              {onOpenRoomDetail && (
                <button
                  type="button"
                  onClick={() => onOpenRoomDetail(activeSelected)}
                  className="w-full px-3 py-2 rounded-md bg-[#292D27] hover:bg-[#343931] border border-[#3E4439] text-xs font-medium text-[#F2F0E9] flex items-center justify-between cursor-pointer"
                >
                  <span>Inspect in Room Directory</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#A0AA87]" />
                </button>
              )}

              {showDemoControls && onInjectForRoom && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onInjectForRoom('electricity', activeSelected.id)}
                    className="px-3 py-1.5 bg-[#D7A75C] hover:bg-[#c9984c] text-[#171916] text-xs font-semibold rounded-md cursor-pointer"
                  >
                    Inject Elec Spike
                  </button>
                  <button
                    type="button"
                    onClick={() => onInjectForRoom('water', activeSelected.id)}
                    className="px-3 py-1.5 bg-[#858E6C] hover:bg-[#77805f] text-[#171916] text-xs font-semibold rounded-md cursor-pointer"
                  >
                    Inject Water Leak
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <p className="text-xs text-[#A4A69A]">Select a room from the facility model to inspect its telemetry.</p>
        )}
      </div>
    </div>
  );
};

export default Hostel3DView;
