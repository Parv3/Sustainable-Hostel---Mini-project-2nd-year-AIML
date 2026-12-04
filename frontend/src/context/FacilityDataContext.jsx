import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { AuthContext } from './AuthContext';

export const FacilityDataContext = createContext();

export const FacilityDataProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [summary, setSummary] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [allAlerts, setAllAlerts] = useState([]);
  const [roomsOverview, setRoomsOverview] = useState([]);
  const [devices, setDevices] = useState([]);
  const [blocks, setBlocks] = useState([]);

  // Student-scoped state
  const [studentReadings, setStudentReadings] = useState([]);
  const [studentExtendedReadings, setStudentExtendedReadings] = useState([]);
  const [studentForecast, setStudentForecast] = useState([]);
  const [studentRecommendations, setStudentRecommendations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const refreshData = useCallback(async () => {
    if (!user) return;
    try {
      setError('');
      if (user.role === 'admin') {
        const [sumRes, activeAlertsRes, allAlertsRes, devRes, roomsRes, blocksRes] = await Promise.all([
          api.get('/analytics/summary'),
          api.get('/alerts'),
          api.get('/alerts?include_resolved=true'),
          api.get('/iot/devices'),
          api.get('/rooms/overview'),
          api.get('/blocks'),
        ]);
        setSummary(sumRes.data);
        setAlerts(activeAlertsRes.data);
        setAllAlerts(allAlertsRes.data);
        setDevices(devRes.data);
        setRoomsOverview(roomsRes.data);
        setBlocks(blocksRes.data);
      } else if (user.room_id) {
        const [read24Res, readExtRes, predRes, activeAlertsRes, allAlertsRes, recRes, blocksRes] =
          await Promise.all([
            api.get(`/rooms/${user.room_id}/readings?limit=24`),
            api.get(`/rooms/${user.room_id}/readings?limit=240`),
            api.get(`/predictions/${user.room_id}`),
            api.get('/alerts'),
            api.get('/alerts?include_resolved=true'),
            api.get(`/recommendations/${user.room_id}`),
            api.get('/blocks'),
          ]);
        setStudentReadings([...read24Res.data].reverse());
        setStudentExtendedReadings([...readExtRes.data].reverse());
        setStudentForecast(Array.isArray(predRes.data) ? predRes.data : []);
        setAlerts(activeAlertsRes.data);
        setAllAlerts(allAlertsRes.data);
        setStudentRecommendations(Array.isArray(recRes.data) ? recRes.data : []);
        setBlocks(blocksRes.data);
      }
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      console.error('Failed to sync facility telemetry', err);
      setError('Unable to reach facility telemetry service. Retrying automatically.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (!user || !autoRefresh) return undefined;
    const id = setInterval(refreshData, 10000);
    return () => clearInterval(id);
  }, [user, autoRefresh, refreshData]);

  return (
    <FacilityDataContext.Provider
      value={{
        summary,
        alerts,
        allAlerts,
        roomsOverview,
        devices,
        blocks,
        studentReadings,
        studentExtendedReadings,
        studentForecast,
        studentRecommendations,
        loading,
        error,
        lastSyncedAt,
        autoRefresh,
        setAutoRefresh,
        refreshData,
      }}
    >
      {children}
    </FacilityDataContext.Provider>
  );
};
