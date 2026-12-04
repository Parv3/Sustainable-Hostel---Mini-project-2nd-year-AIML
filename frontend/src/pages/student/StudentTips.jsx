import React, { useContext, useMemo } from 'react';
import { Lightbulb, Zap, Droplets } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import { Panel, SectionHeader, StatusBadge } from '../../components/ui/DesignSystem';
import { formatRoomLabel, humanizeRecommendation, resolveRoomMeta } from '../../utils/formatters';

const PRACTICAL_HABITS = [
  {
    category: 'Electricity',
    icon: Zap,
    title: 'Switch off water heaters immediately after use',
    detail:
      'A 2 kW hostel geyser left running for an extra hour consumes roughly the same energy as running a room ceiling fan for an entire day.',
  },
  {
    category: 'Electricity',
    icon: Zap,
    title: 'Unplug chargers and desk equipment overnight',
    detail:
      'Turning off extension boards before leaving for morning lectures prevents unnecessary standby draw throughout the day.',
  },
  {
    category: 'Water',
    icon: Droplets,
    title: 'Report dripping taps or running flush valves early',
    detail:
      'Even a slow steady drip can waste dozens of liters overnight. Quick maintenance requests prevent extended wastage.',
  },
  {
    category: 'Water',
    icon: Droplets,
    title: 'Close shower and tap valves while lathering',
    detail:
      'Short pauses while brushing or washing significantly lower peak morning water demand across your floor.',
  },
];

const StudentTips = () => {
  const { user } = useContext(AuthContext);
  const { blocks, studentRecommendations } = useContext(FacilityDataContext);
  const roomMeta = useMemo(() => resolveRoomMeta(blocks, user?.room_id), [blocks, user?.room_id]);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
          {formatRoomLabel(roomMeta.roomNumber)} · Conservation Guide
        </p>
        <h2 className="text-xl font-semibold text-[#F2F0E9]">Saving Tips</h2>
        <p className="text-xs text-[#A4A69A] mt-1">
          Practical actions to lower unnecessary electricity and water usage in your room
        </p>
      </div>

      {/* Live Room-Specific Guidance */}
      <Panel className="p-5 space-y-4">
        <SectionHeader
          title="Based on Your Recent Room Usage"
          subtitle="Updated automatically from your room's latest readings"
        />
        <div className="space-y-3">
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

      {/* Everyday Electricity & Water Best Practices */}
      <Panel className="p-5 space-y-4">
        <SectionHeader
          title="Everyday Hostel Habits"
          subtitle="Simple practices across electricity and water fixtures"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PRACTICAL_HABITS.map((tip, idx) => {
            const Icon = tip.icon;
            return (
              <div key={idx} className="p-4 rounded-md bg-[#171916] border border-[#2E332B] space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#A0AA87]">
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tip.category}</span>
                </div>
                <h3 className="text-sm font-medium text-[#F2F0E9]">{tip.title}</h3>
                <p className="text-xs text-[#A4A69A] leading-relaxed">{tip.detail}</p>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
};

export default StudentTips;
