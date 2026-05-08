import React, { createContext, useContext, useEffect, useState } from 'react';
import { getData, storeData, removeData, STORAGE_KEYS } from '../storage/asyncStorage';
import { authAPI } from '../services/api';

export type RiderInfo = {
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
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  isShiftActive: boolean;
  toggleShift: () => Promise<void>;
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
  const [isShiftActive, setIsShiftActive] = useState(false);
  const [shiftHistory, setShiftHistory] = useState<ShiftRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | undefined>(undefined);

  useEffect(() => {
    (async () => {
      // Check auth status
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

      const savedNotifications = await getData(STORAGE_KEYS.NOTIFICATIONS);
      if (Array.isArray(savedNotifications) && savedNotifications.length > 0) {
        setNotifications(savedNotifications);
      } else {
        const initial: AppNotification[] = [
          {
            id: '1',
            title: 'Welcome to RobotInn Rider',
            body: 'Start your first shift to receive delivery orders.',
            time: 'Just now',
            read: false,
          },
        ];
        setNotifications(initial);
        await storeData(STORAGE_KEYS.NOTIFICATIONS, initial);
      }
    })();
  }, []);

  const setRider = async (info: RiderInfo) => {
    setRiderState(info);
    await storeData(STORAGE_KEYS.USER_INFO, info);
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await authAPI.login(email, password);
      
      if (response.success && response.user) {
        const userData = response.user;
        const riderInfo: RiderInfo = {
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
    await storeData(STORAGE_KEYS.IS_AUTHENTICATED, false);
    await removeData(STORAGE_KEYS.AUTH_TOKEN);
    await removeData(STORAGE_KEYS.USER_INFO);
  };

  const toggleShift = async () => {
    const now = new Date();
    const date = now.toDateString();
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let updatedHistory = [...shiftHistory];
    let active = !isShiftActive;

    if (active) {
      updatedHistory = [
        {
          id: now.getTime().toString(),
          date,
          startTime: time,
          status: 'active',
        },
        ...updatedHistory,
      ];
    } else {
      updatedHistory = updatedHistory.map((record, index) =>
        index === 0 && record.status === 'active'
          ? { ...record, status: 'ended', endTime: time }
          : record
      );
    }

    setIsShiftActive(active);
    setShiftHistory(updatedHistory);
    await storeData(STORAGE_KEYS.SHIFT_STATUS, { active, history: updatedHistory });
  };

  const markAllNotificationsRead = async () => {
    const updated = notifications.map(n => ({ ...n, read: true }));
    setNotifications(updated);
    await storeData(STORAGE_KEYS.NOTIFICATIONS, updated);
  };

  const markNotificationRead = async (id: string) => {
    const updated = notifications.map(n =>
      n.id === id ? { ...n, read: true } : n
    );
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
        login,
        logout,
        isShiftActive,
        toggleShift,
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
