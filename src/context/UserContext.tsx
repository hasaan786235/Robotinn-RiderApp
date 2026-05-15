import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { getData, storeData, removeData, STORAGE_KEYS } from '../storage/asyncStorage';
import { authAPI, shiftsAPI } from '../services/api';

export type RiderInfo = {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  area?: string;
  vehicle?: string;
  profilePic?: string;
};

export type ShiftRecord = {
  id: string;
  date: string;
  startTime: string;
  endTime?: string;
  status: 'active' | 'ended';
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
};

type UserContextValue = {
  rider: RiderInfo | null;
  setRider: (info: RiderInfo) => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  isShiftActive: boolean;
  toggleShift: () => Promise<void>;
  refreshShiftFromServer: () => Promise<void>;
  shiftHistory: ShiftRecord[];
  notifications: AppNotification[];
  unreadCount: number;
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  lastUpdatedAt?: string;
  setLastUpdatedAt: (value: string) => void;
};

const UserContext = createContext<UserContextValue | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rider, setRiderState] = useState<RiderInfo | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isShiftActive, setIsShiftActive] = useState(false);
  const [shiftHistory, setShiftHistory] = useState<ShiftRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | undefined>(undefined);

  const refreshShiftFromServer = useCallback(async () => {
    try {
      const token = await getData(STORAGE_KEYS.AUTH_TOKEN);
      if (!token) return;
      const res = await shiftsAPI.getCurrent();
      const active = !!(res?.data?.isActive);
      setIsShiftActive(active);
      await storeData(STORAGE_KEYS.SHIFT_STATUS, { active });
    } catch {
      // Keep local state if offline or session expired
    }
  }, []);

  useEffect(() => {
    (async () => {
      const authStatus = await getData(STORAGE_KEYS.IS_AUTHENTICATED);
      if (authStatus === true) {
        setIsAuthenticated(true);
      }

      const savedUser = await getData(STORAGE_KEYS.USER_INFO);
      if (savedUser) setRiderState(savedUser);

      const savedShift = await getData(STORAGE_KEYS.SHIFT_STATUS);
      if (savedShift && typeof savedShift.active === 'boolean') {
        setIsShiftActive(savedShift.active);
        if (Array.isArray(savedShift.history)) setShiftHistory(savedShift.history);
      }

      if (authStatus === true) {
        await refreshShiftFromServer();
      }

      const savedNotifications = await getData(STORAGE_KEYS.NOTIFICATIONS);
      if (Array.isArray(savedNotifications) && savedNotifications.length > 0) {
        setNotifications(savedNotifications);
      } else {
        const initial: AppNotification[] = [
          {
            id: '1',
            title: 'Welcome to RobotInn Rider',
            body: 'Start your shift from the dashboard to receive orders in your area.',
            time: 'Just now',
            read: false,
          },
        ];
        setNotifications(initial);
        await storeData(STORAGE_KEYS.NOTIFICATIONS, initial);
      }

      setIsLoading(false);
    })();
  }, [refreshShiftFromServer]);

  const setRider = async (info: RiderInfo) => {
    setRiderState(info);
    await storeData(STORAGE_KEYS.USER_INFO, info);
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await authAPI.login(email, password);

      if (response.success && response.user) {
        const userData = response.user;
        const mongoId = userData.id != null ? String(userData.id) : undefined;
        const riderInfo: RiderInfo = {
          id: mongoId,
          name: userData.name || '',
          email: userData.email || email,
          phone: userData.phone,
          area: userData.area,
          vehicle: userData.vehicle,
          profilePic: userData.avatar,
        };

        await setRider(riderInfo);
        if (mongoId) {
          await storeData(STORAGE_KEYS.USER_INFO, { ...riderInfo, id: mongoId });
        }
        await storeData(STORAGE_KEYS.IS_AUTHENTICATED, true);
        setIsAuthenticated(true);
        await refreshShiftFromServer();
        return true;
      }
      return false;
    } catch (error) {
      console.log('Login error:', error);
      return false;
    }
  };

  const logout = async () => {
    setIsAuthenticated(false);
    setRiderState(null);
    setIsShiftActive(false);
    await storeData(STORAGE_KEYS.IS_AUTHENTICATED, false);
    await removeData(STORAGE_KEYS.AUTH_TOKEN);
    await removeData(STORAGE_KEYS.USER_INFO);
    await storeData(STORAGE_KEYS.SHIFT_STATUS, { active: false });
    await authAPI.logout();
  };

  const toggleShift = async () => {
    const targetActive = !isShiftActive;
    try {
      await shiftsAPI.toggle(targetActive, { lat: null, lng: null });
      setIsShiftActive(targetActive);
      await storeData(STORAGE_KEYS.SHIFT_STATUS, { active: targetActive });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Could not update shift';
      Alert.alert('Shift', msg);
    }
  };

  const markAllNotificationsRead = async () => {
    const updated = notifications.map(n => ({ ...n, read: true }));
    setNotifications(updated);
    await storeData(STORAGE_KEYS.NOTIFICATIONS, updated);
  };

  const markNotificationRead = async (id: string) => {
    const updated = notifications.map(n => (n.id === id ? { ...n, read: true } : n));
    setNotifications(updated);
    await storeData(STORAGE_KEYS.NOTIFICATIONS, updated);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <UserContext.Provider
      value={{
        rider,
        setRider,
        isAuthenticated,
        isLoading,
        login,
        logout,
        isShiftActive,
        toggleShift,
        refreshShiftFromServer,
        shiftHistory,
        notifications,
        unreadCount,
        markAllNotificationsRead,
        markNotificationRead,
        lastUpdatedAt,
        setLastUpdatedAt,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserProvider');
  return ctx;
};
