import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import Icon from 'react-native-vector-icons/Feather';
import { notificationsAPI } from '../../services/api';
import { useUser } from '../../context/UserContext';

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  time: string;
  icon: string;
  color: string;
  read: boolean;
  type: string;
};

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
    return '';
  }
}

function iconForType(type: string): string {
  switch (type) {
    case 'order':
      return 'shopping-bag';
    case 'bill':
      return 'file-text';
    case 'chat':
      return 'message-circle';
    case 'rider':
    case 'customer':
    case 'system':
      return 'bell';
    default:
      return 'bell';
  }
}

function colorForType(type: string): string {
  switch (type) {
    case 'order':
      return COLORS.primary;
    case 'bill':
      return COLORS.warning;
    case 'chat':
      return '#3498db';
    default:
      return COLORS.primary;
  }
}

const NotificationsScreen = () => {
  const { markNotificationRead, markAllNotificationsRead, refreshNotifications } = useUser();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await notificationsAPI.getAll({ limit: 100 });
      if (res.success && Array.isArray(res.data)) {
        setNotifications(
          res.data.map((n: any) => ({
            id: String(n._id || n.id),
            title: n.title || 'Notification',
            body: n.message || '',
            time: formatTimeAgo(n.createdAt),
            icon: iconForType(n.type),
            color: colorForType(n.type),
            read: !!n.read,
            type: n.type || 'system',
          }))
        );
      }
    } catch (e) {
      console.log('notifications', e);
      setNotifications([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadNotifications().finally(() => setLoading(false));
    }, [loadNotifications])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    await refreshNotifications();
    setRefreshing(false);
  };

  const markAsRead = async (id: string) => {
    try {
      await notificationsAPI.markAsRead(id);
      await markNotificationRead(id);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (e) {
      console.log('mark read', e);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      await markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) {
      console.log('mark all read', e);
    }
  };

  const renderItem = ({ item }: { item: NotificationItem }) => (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => !item.read && markAsRead(item.id)}
      style={[styles.notificationWrapper, !item.read && styles.unreadWrapper]}
    >
      <View style={[styles.iconContainer, { backgroundColor: item.color + '15' }]}>
        <Icon name={item.icon} size={20} color={item.color} />
      </View>

      <View style={styles.contentContainer}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, !item.read && styles.boldText]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.timeText}>{item.time}</Text>
        </View>

        <Text style={styles.bodyText} numberOfLines={3}>
          {item.body}
        </Text>

        {!item.read && (
          <View style={styles.unreadTag}>
            <View style={styles.dot} />
            <Text style={styles.unreadText}>New</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <CustomHeader title="Notifications" showBack showAvatar />

      <View style={styles.topSection}>
        <Text style={styles.mainHeading}>Recent Activity</Text>
        <TouchableOpacity onPress={markAllAsRead} disabled={notifications.every(n => n.read)}>
          <Text style={[styles.markAllAction, notifications.every(n => n.read) && styles.markAllDisabled]}>
            Mark all as read
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          contentContainerStyle={[
            styles.listPadding,
            notifications.length === 0 && styles.emptyList,
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Icon name="bell-off" size={48} color={COLORS.gray} />
              <Text style={styles.emptyText}>No notifications yet</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  mainHeading: { fontSize: 18, fontWeight: '700', color: '#333' },
  markAllAction: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  markAllDisabled: { color: COLORS.gray },
  listPadding: { paddingHorizontal: 16, paddingBottom: 20 },
  emptyList: { flexGrow: 1 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { marginTop: 12, fontSize: 14, color: COLORS.text.secondary },
  notificationWrapper: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  unreadWrapper: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contentContainer: { flex: 1, justifyContent: 'center' },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: { fontSize: 15, color: '#1A1A1A', flex: 1, marginRight: 8 },
  boldText: { fontWeight: '800' },
  timeText: { fontSize: 11, color: '#999' },
  bodyText: { fontSize: 13, color: '#666', lineHeight: 18 },
  unreadTag: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: '#E8F6F6',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginRight: 6,
  },
  unreadText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
  },
});

export default NotificationsScreen;
