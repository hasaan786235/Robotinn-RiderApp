import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { getData, storeData, removeData, STORAGE_KEYS } from '../storage/asyncStorage';
import { authAPI, shiftsAPI, notificationsAPI } from '../services/api';
import { initializeFirebaseMessaging, cleanupFirebaseMessaging } from '../services/firebase';

function formatTimeAgo(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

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
  type?: string;
  data?: { [key: string]: any };
};

type UserContextValue = {
  rider: RiderInfo | null;
  /** Merges with saved rider info and persists to device storage. */
  setRider: (info: Partial<RiderInfo>) => Promise<void>;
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
  refreshNotifications: () => Promise<void>;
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

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await notificationsAPI.getAll({ limit: 100 });
      if (res.success && Array.isArray(res.data)) {
        const converted: AppNotification[] = res.data.map((n: any) => ({
          id: String(n._id || n.id),
          title: n.title || 'Notification',
          body: n.message || '',
          time: formatTimeAgo(n.createdAt),
          read: !!n.read,
          type: n.type || 'system',
          data: n.data || {},
          type: n.type || 'system',
          data: n.data || {},
        }));
        setNotifications(converted);
        await storeData(STORAGE_KEYS.NOTIFICATIONS, converted);
      }
    } catch (e) {
      console.log('Failed to refresh notifications:', e);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const token = await getData(STORAGE_KEYS.AUTH_TOKEN);
      const authStatus = await getData(STORAGE_KEYS.IS_AUTHENTICATED);

      if (token) {
        try {
          const me = await authAPI.getMe();
          const userType = String(me?.data?.type || '').toLowerCase();
          if (userType !== 'rider') {
            await authAPI.logout();
            setIsAuthenticated(false);
            setRiderState(null);
            await storeData(STORAGE_KEYS.IS_AUTHENTICATED, false);
          } else {
            setIsAuthenticated(true);
            await storeData(STORAGE_KEYS.IS_AUTHENTICATED, true);
            const savedUser = await getData(STORAGE_KEYS.USER_INFO);
            if (savedUser) {
              setRiderState(savedUser);
            } else if (me.data) {
              const d = me.data;
              setRiderState({
                id: d.id != null ? String(d.id) : undefined,
                name: d.name || '',
                email: d.email || '',
                phone: d.phone,
                area: d.area,
                vehicle: d.vehicle,
                profilePic: d.avatar,
              });
              await storeData(STORAGE_KEYS.USER_INFO, {
                id: d.id != null ? String(d.id) : undefined,
                name: d.name || '',
                email: d.email || '',
                phone: d.phone,
                area: d.area,
                vehicle: d.vehicle,
                profilePic: d.avatar,
              });
            }
            await refreshShiftFromServer();
          }
        } catch {
          await authAPI.logout();
          setIsAuthenticated(false);
          setRiderState(null);
          await storeData(STORAGE_KEYS.IS_AUTHENTICATED, false);
        }
      } else {
        setIsAuthenticated(false);
        if (authStatus === true) {
          await storeData(STORAGE_KEYS.IS_AUTHENTICATED, false);
        }
        setRiderState(null);
      }

      const savedShift = await getData(STORAGE_KEYS.SHIFT_STATUS);
      if (savedShift && typeof savedShift.active === 'boolean') {
        setIsShiftActive(savedShift.active);
        if (Array.isArray(savedShift.history)) setShiftHistory(savedShift.history);
      }

      // Load saved notifications from storage
      const savedNotifications = await getData(STORAGE_KEYS.NOTIFICATIONS);
      if (Array.isArray(savedNotifications) && savedNotifications.length > 0) {
        setNotifications(savedNotifications);
      } else {
        setNotifications([]);
      }

      // Try to fetch fresh notifications from backend
      try {
        const res = await notificationsAPI.getAll({ limit: 100 });
        if (res.success && Array.isArray(res.data)) {
          const converted: AppNotification[] = res.data.map((n: any) => ({
            id: String(n._id || n.id),
            title: n.title || 'Notification',
            body: n.message || '',
            time: formatTimeAgo(n.createdAt),
            read: !!n.read,
          }));
          setNotifications(converted);
          await storeData(STORAGE_KEYS.NOTIFICATIONS, converted);
        }
      } catch (e) {
        console.log('Failed to load notifications on startup:', e);
      }

      setIsLoading(false);
    })();
  }, [refreshShiftFromServer]);

  useEffect(() => {
    if (!isAuthenticated) {
      cleanupFirebaseMessaging();
      return;
    }

    let cleanup: (() => void) | null = null;
    initializeFirebaseMessaging().then((dispose) => {
      if (typeof dispose === 'function') cleanup = dispose;
    });

    return () => {
      if (cleanup) {
        cleanup();
      }
    };
  }, [isAuthenticated]);

  const setRider = async (info: Partial<RiderInfo>) => {
    const stored = (await getData(STORAGE_KEYS.USER_INFO)) as RiderInfo | null;
    const merged: RiderInfo = {
      id: info.id ?? stored?.id,
      name: info.name ?? stored?.name ?? '',
      email: info.email ?? stored?.email ?? '',
      phone: info.phone !== undefined ? info.phone : stored?.phone,
      area: info.area !== undefined ? info.area : stored?.area,
      vehicle: info.vehicle !== undefined ? info.vehicle : stored?.vehicle,
      profilePic:
        'profilePic' in info ? (info.profilePic || stored?.profilePic) : stored?.profilePic,
    };
    setRiderState(merged);
    await storeData(STORAGE_KEYS.USER_INFO, merged);
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await authAPI.login(email, password);

      if (response.success && response.user) {
        const userType = String(response.user.type || '').toLowerCase();
        if (userType !== 'rider') {
          await authAPI.logout();
          throw new Error(
            userType === 'customer'
              ? 'This is a customer account. Please sign in using the RobotInn Customer app.'
              : 'This account cannot be used in the rider app.'
          );
        }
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
        await storeData(STORAGE_KEYS.IS_AUTHENTICATED, true);
        setIsAuthenticated(true);
        await initializeFirebaseMessaging();
        await refreshShiftFromServer();
        return true;
      }
      return false;
    } catch (error) {
      console.log('Login error:', error);
      throw error;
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
        refreshNotifications,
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
