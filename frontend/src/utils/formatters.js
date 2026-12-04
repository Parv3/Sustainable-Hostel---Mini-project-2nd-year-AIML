/**
 * Translates technical backend telemetry and alert records into calm,
 * operational language suitable for hostel administrators and residents.
 */

export function getRoomFloor(roomNumber = '') {
  const num = parseInt(String(roomNumber).replace(/[^0-9]/g, ''), 10);
  if (Number.isNaN(num)) return 1;
  return num > 5 ? 2 : 1;
}

export function formatRoomLabel(roomNumber = '') {
  if (!roomNumber) return 'Room';
  const block = roomNumber.charAt(0);
  const num = roomNumber.slice(1);
  return `Room ${block}-${num}`;
}

export function formatStatusLabel(status) {
  switch (status) {
    case 'anomaly':
      return 'Attention Required';
    case 'high':
      return 'High Usage';
    case 'active':
      return 'Normal';
    default:
      return 'No Recent Readings';
  }
}

export function humanizeAlertMessage(alert) {
  if (!alert) return '';
  const room = alert.room_number ? formatRoomLabel(alert.room_number) : `Room ${alert.room_id || ''}`;
  const isElec = alert.resource_type === 'electricity';

  if (isElec) {
    const val = typeof alert.electricity_kwh === 'number' ? `${alert.electricity_kwh.toFixed(2)} kWh/hr` : '';
    return val
      ? `Unusually high electricity consumption in ${room} (${val} recorded against typical hourly patterns).`
      : `Unusually high electricity consumption detected in ${room}.`;
  }

  const val = typeof alert.water_liters === 'number' ? `${alert.water_liters.toFixed(1)} L/hr` : '';
  return val
    ? `Water usage in ${room} is significantly above its usual pattern (${val} recorded).`
    : `Unusual water flow pattern detected in ${room}.`;
}

export function humanizeRecommendation(rec) {
  if (!rec) return { title: '', description: '', severity: 'LOW' };
  const rawTitle = rec.title || '';
  const rawDesc = rec.description || '';

  if (rawTitle.toLowerCase().includes('isolation forest')) {
    return {
      ...rec,
      title: rawTitle.replace(/Isolation Forest/gi, 'Unusual Usage').replace(/Alert\(s\)/i, 'Notice(s)'),
      description:
        'Recent activity in your room exceeded its usual hourly range. Please check if geysers, heaters, or taps were left running.',
    };
  }

  if (rawTitle.toLowerCase().includes('baseline')) {
    return {
      ...rec,
      title: 'Resource Usage Within Normal Range',
      description: rawDesc,
    };
  }

  return {
    ...rec,
    title: rawTitle,
    description: rawDesc.replace(/Isolation Forest/gi, 'usage analysis'),
  };
}

export function formatShortTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function resolveRoomMeta(blocks = [], roomId) {
  for (const b of blocks) {
    for (const r of b.rooms || []) {
      if (r.id === roomId) {
        return {
          blockName: b.name,
          roomNumber: r.room_number,
          capacity: r.capacity,
          floor: getRoomFloor(r.room_number),
        };
      }
    }
  }
  return {
    blockName: 'A',
    roomNumber: roomId ? `Room ${roomId}` : '—',
    capacity: 2,
    floor: 1,
  };
}
