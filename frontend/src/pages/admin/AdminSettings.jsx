import React, { useContext, useState } from 'react';
import { Power } from 'lucide-react';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import { Panel, SectionHeader, ConfirmDialog } from '../../components/ui/DesignSystem';
import { formatDateTime } from '../../utils/formatters';

const AdminSettings = () => {
  const { user } = useContext(AuthContext);
  const { devices, autoRefresh, setAutoRefresh, refreshData } = useContext(FacilityDataContext);
  const [confirmDevice, setConfirmDevice] = useState(null);
  const [feedback, setFeedback] = useState('');

  const handleConfirmRelay = async () => {
    if (!confirmDevice) return;
    try {
      const nextState = !confirmDevice.relay_state;
      await api.post(`/iot/devices/${confirmDevice.id}/relay?state=${nextState}`);
      setFeedback(
        `Room ${confirmDevice.room_id} supply status updated to ${nextState ? 'Active' : 'Isolated'}.`
      );
      setConfirmDevice(null);
      await refreshData();
    } catch (err) {
      console.error('Failed to update relay control', err);
      setConfirmDevice(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
          Configuration
        </p>
        <h2 className="text-xl font-semibold text-[#F2F0E9]">Facility Settings &amp; Supply Controls</h2>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-md bg-[#829D78]/15 border border-[#829D78]/40 text-xs text-[#B4CCA9]">
          {feedback}
        </div>
      )}

      {/* Workspace Preferences */}
      <Panel className="p-5 space-y-4">
        <SectionHeader
          title="Portal Preferences"
          subtitle="Control automatic telemetry updates and view your administrator profile"
        />

        <div className="divide-y divide-[#2E332B] border border-[#2E332B] rounded-md bg-[#171916]">
          <div className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#F2F0E9]">Automatic Telemetry Refresh</p>
              <p className="text-xs text-[#A4A69A] mt-0.5">
                Automatically poll new room readings and alerts every 10 seconds
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                autoRefresh
                  ? 'bg-[#829D78]/20 border-[#829D78]/50 text-[#B4CCA9]'
                  : 'bg-[#292D27] border-[#3E4439] text-[#A4A69A]'
              }`}
            >
              {autoRefresh ? 'Enabled (10s)' : 'Paused'}
            </button>
          </div>

          <div className="p-4 flex items-center justify-between gap-4 text-xs">
            <div>
              <p className="text-sm font-medium text-[#F2F0E9]">Signed-in Administrator</p>
              <p className="text-[#A4A69A] mt-0.5">{user?.email}</p>
            </div>
            <span className="font-mono-tech text-[#A0AA87] uppercase">Full Facility Access</span>
          </div>
        </div>
      </Panel>

      {/* Supply Monitoring & Cutoff Controls */}
      <Panel className="p-5 space-y-4">
        <SectionHeader
          title="Room Supply Controls"
          subtitle="Manage connected room monitoring controllers and emergency supply cutoffs"
        />

        <div className="divide-y divide-[#2E332B] border border-[#2E332B] rounded-md bg-[#171916]">
          {devices.map((dev) => (
            <div key={dev.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      dev.is_online ? 'bg-[#829D78]' : 'bg-[#C96B60]'
                    }`}
                  />
                  <p className="text-sm font-medium text-[#F2F0E9]">Room {dev.room_id} Utility Monitor</p>
                </div>
                <p className="text-xs text-[#7F8376] font-mono-tech mt-1">
                  Last check-in: {formatDateTime(dev.last_ping)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setConfirmDevice(dev)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border flex items-center gap-1.5 w-fit cursor-pointer ${
                  dev.relay_state
                    ? 'bg-[#829D78]/15 border-[#829D78]/40 text-[#B4CCA9] hover:bg-[#829D78]/25'
                    : 'bg-[#C96B60]/15 border-[#C96B60]/40 text-[#E5978E] hover:bg-[#C96B60]/25'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {dev.relay_state ? 'Supply Active' : 'Supply Isolated'}
              </button>
            </div>
          ))}
        </div>
      </Panel>

      <ConfirmDialog
        open={Boolean(confirmDevice)}
        title={confirmDevice?.relay_state ? 'Isolate room utility supply?' : 'Restore room utility supply?'}
        description={
          confirmDevice?.relay_state
            ? `This will switch Room ${confirmDevice.room_id}'s supply controller to an isolated cutoff state.`
            : `This will restore Room ${confirmDevice?.room_id}'s utility supply controller to active operation.`
        }
        confirmLabel={confirmDevice?.relay_state ? 'Isolate Supply' : 'Restore Supply'}
        danger={Boolean(confirmDevice?.relay_state)}
        onConfirm={handleConfirmRelay}
        onCancel={() => setConfirmDevice(null)}
      />
    </div>
  );
};

export default AdminSettings;
