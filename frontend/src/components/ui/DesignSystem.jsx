import React from 'react';
import { CheckCircle2, AlertTriangle, AlertOctagon, MinusCircle, X } from 'lucide-react';

export const StatusBadge = ({ status, label }) => {
  const map = {
    anomaly: {
      bg: 'bg-[#C96B60]/15 text-[#E5978E] border-[#C96B60]/40',
      dot: 'bg-[#C96B60]',
      icon: AlertOctagon,
      defaultLabel: 'Critical',
    },
    HIGH: {
      bg: 'bg-[#C96B60]/15 text-[#E5978E] border-[#C96B60]/40',
      dot: 'bg-[#C96B60]',
      icon: AlertOctagon,
      defaultLabel: 'High',
    },
    high: {
      bg: 'bg-[#D7A75C]/15 text-[#E6BF80] border-[#D7A75C]/40',
      dot: 'bg-[#D7A75C]',
      icon: AlertTriangle,
      defaultLabel: 'High Usage',
    },
    MEDIUM: {
      bg: 'bg-[#D7A75C]/15 text-[#E6BF80] border-[#D7A75C]/40',
      dot: 'bg-[#D7A75C]',
      icon: AlertTriangle,
      defaultLabel: 'Elevated',
    },
    active: {
      bg: 'bg-[#829D78]/15 text-[#B4CCA9] border-[#829D78]/40',
      dot: 'bg-[#829D78]',
      icon: CheckCircle2,
      defaultLabel: 'Normal',
    },
    LOW: {
      bg: 'bg-[#829D78]/15 text-[#B4CCA9] border-[#829D78]/40',
      dot: 'bg-[#829D78]',
      icon: CheckCircle2,
      defaultLabel: 'Normal',
    },
    resolved: {
      bg: 'bg-[#A0AA87]/12 text-[#A4A69A] border-[#3E4439]',
      dot: 'bg-[#858E6C]',
      icon: CheckCircle2,
      defaultLabel: 'Resolved',
    },
    idle: {
      bg: 'bg-[#6C7066]/15 text-[#A4A69A] border-[#3E4439]',
      dot: 'bg-[#6C7066]',
      icon: MinusCircle,
      defaultLabel: 'No Readings',
    },
  };

  const cfg = map[status] || map.idle;
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-medium tracking-wide ${cfg.bg}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{label || cfg.defaultLabel}</span>
    </span>
  );
};

export const Panel = ({ children, className = '' }) => (
  <section className={`bg-[#20231E] border border-[#2E332B] rounded-lg ${className}`}>{children}</section>
);

export const SectionHeader = ({ title, subtitle, action, className = '' }) => (
  <div className={`flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 ${className}`}>
    <div>
      <h2 className="text-base font-semibold text-[#F2F0E9] tracking-tight">{title}</h2>
      {subtitle && <p className="text-xs text-[#A4A69A] mt-0.5">{subtitle}</p>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const MetricStripItem = ({ label, value, unit, hint, statusColor }) => (
  <div className="py-3.5 px-4 flex flex-col justify-between border-b border-[#2E332B] last:border-b-0">
    <span className="text-[11px] uppercase tracking-wider text-[#A4A69A] font-medium">{label}</span>
    <div className="mt-1.5 flex items-baseline gap-1.5">
      <span
        className="text-2xl font-semibold font-mono-tech tracking-tight"
        style={{ color: statusColor || '#F2F0E9' }}
      >
        {value}
      </span>
      {unit && <span className="text-xs text-[#A4A69A] font-mono-tech">{unit}</span>}
    </div>
    {hint && <span className="text-[11px] text-[#7F8376] mt-1">{hint}</span>}
  </div>
);

export const LoadingState = ({ message = 'Loading facility telemetry...' }) => (
  <div className="min-h-[260px] flex flex-col items-center justify-center gap-3 text-[#A4A69A]">
    <div className="w-6 h-6 border-2 border-[#3E4439] border-t-[#A0AA87] rounded-full animate-spin" />
    <span className="text-xs tracking-wide">{message}</span>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description }) => (
  <div className="py-12 px-6 text-center flex flex-col items-center justify-center gap-2 text-[#A4A69A]">
    {Icon && <Icon className="w-7 h-7 text-[#858E6C] mb-1" />}
    <p className="text-sm font-medium text-[#F2F0E9]">{title}</p>
    {description && <p className="text-xs text-[#A4A69A] max-w-md">{description}</p>}
  </div>
);

export const ConfirmDialog = ({ open, title, description, confirmLabel = 'Confirm', onConfirm, onCancel, danger = false }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-[#20231E] border border-[#3E4439] rounded-lg p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#F2F0E9]">{title}</h3>
            <p className="text-xs text-[#A4A69A] mt-1 leading-relaxed">{description}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#A4A69A] hover:text-[#F2F0E9] cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-[#2E332B]">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#292D27] text-[#F2F0E9] hover:bg-[#343931] border border-[#3E4439] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              danger
                ? 'bg-[#C96B60] hover:bg-[#b85b50] text-[#171916]'
                : 'bg-[#A0AA87] hover:bg-[#858E6C] text-[#171916]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
