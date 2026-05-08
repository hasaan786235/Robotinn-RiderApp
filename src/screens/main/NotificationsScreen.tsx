import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, StatusBar } from 'react-native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';
import Icon from 'react-native-vector-icons/Feather';
import { useUser } from '../../context/UserContext';

const NotificationsScreen = () => {
  const { notifications, markAllNotificationsRead, markNotificationRead } = useUser();

  const staticNotifications = [
    {
      id: 'static1',
      title: 'New Order Received',
      body: 'You have a new delivery order from Restaurant ABC. Pickup at G-10 Markaz.',
      time: '2 min ago',
      icon: 'shopping-bag',
      color: '#25A29F', // Your Teal color
      read: false,
    },
    {
      id: 'static2',
      title: 'Order Delivered Successfully',
      body: 'Order #12345 has been delivered. Customer rated you 5 stars!',
      time: '15 min ago',
      icon: 'check-circle',
      color: '#25A29F',
      read: false,
    },
    {
      id: 'static3',
      title: 'Earnings Updated',
      body: 'Your earnings have been updated. Total today: Rs. 1,250',
      time: '1 hour ago',
      icon: 'dollar-sign',
      color: '#FFB917', // Your Yellow color
      read: true,
    },
    {
      id: 'static4',
      title: 'Shift Reminder',
      body: "Don't forget to start your shift to start receiving orders!",
      time: '2 hours ago',
      icon: 'clock',
      color: '#3498db',
      read: true,
    },
  ];

  const allNotifications = [...notifications, ...staticNotifications];

  const renderItem = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => !item.read && markNotificationRead(item.id)}
      style={[styles.notificationWrapper, !item.read && styles.unreadWrapper]}
    >
      <View style={[styles.iconContainer, { backgroundColor: item.color + '15' }]}>
        <Icon name={item.icon || 'bell'} size={20} color={item.color} />
      </View>

      <View style={styles.contentContainer}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, !item.read && styles.boldText]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.timeText}>{item.time}</Text>
        </View>
        
        <Text style={styles.bodyText} numberOfLines={2}>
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
        <TouchableOpacity onPress={markAllNotificationsRead}>
          <Text style={styles.markAllAction}>Mark all as read</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={allNotifications}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listPadding}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA', // Slightly off-white for better contrast
  },
  topSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  mainHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  markAllAction: {
    fontSize: 13,
    fontWeight: '600',
    color: '#25A29F',
  },
  listPadding: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  notificationWrapper: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    // Subtle Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  unreadWrapper: {
    borderLeftWidth: 4,
    borderLeftColor: '#25A29F',
    backgroundColor: '#FFFFFF',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    color: '#1A1A1A',
    flex: 1,
    marginRight: 8,
  },
  boldText: {
    fontWeight: '800',
  },
  timeText: {
    fontSize: 11,
    color: '#999',
  },
  bodyText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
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
    backgroundColor: '#25A29F',
    marginRight: 6,
  },
  unreadText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#25A29F',
    textTransform: 'uppercase',
  },
});

export default NotificationsScreen;