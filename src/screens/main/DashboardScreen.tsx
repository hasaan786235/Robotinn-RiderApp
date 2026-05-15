import React, { useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  RefreshControl,
  Platform,
} from 'react-native';
import { COLORS, SPACING, GRADIENTS, SHADOWS } from '../../theme';
import CustomHeader from '../../components/common/Header';
import Icon from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { useUser } from '../../context/UserContext';
import { useNavigation } from '@react-navigation/native';
import { ordersAPI, shiftsAPI } from '../../services/api';
import type { Order } from '../../services/mockData';

function formatOrderTime(createdAt?: string): string {
  if (!createdAt) return '';
  try {
    return new Date(createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function mapLineItems(items: unknown[] | undefined): string[] {
  if (!items || !Array.isArray(items)) return [];
  return items.map((it: any) => {
    if (typeof it === 'string') return it;
    const name = it?.name || 'Item';
    const qty = it?.quantity ?? 1;
    return `${name} x${qty}`;
  });
}

function mapApiToOrder(o: any): Order {
  const mongoId = String(o.id ?? o._id ?? '');
  const displayId = o.orderId != null ? String(o.orderId) : mongoId;
  const cust = o.customerId;
  const customerId =
    cust && typeof cust === 'object' && cust.id != null
      ? String(cust.id)
      : cust != null
        ? String(cust)
        : '';
  return {
    _id: mongoId,
    id: displayId,
    customer: o.customerName || 'Customer',
    customerId,
    pickup: o.pickup || '',
    dropoff: o.dropoff || '',
    price: o.total != null ? String(o.total) : '0',
    time: formatOrderTime(o.createdAt),
    status: (o.status || 'pending') as Order['status'],
    area: o.area || '',
    items: mapLineItems(o.items),
    total: typeof o.total === 'number' ? o.total : undefined,
  };
}

function statusDisplay(status: string): string {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'accepted':
      return 'Accepted';
    case 'processing':
      return 'Processing';
    case 'picked':
      return 'Picked up';
    case 'delivered':
      return 'Delivered';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

function statusColor(status: string): string {
  switch (status) {
    case 'delivered':
      return '#76a16aff';
    case 'accepted':
    case 'processing':
    case 'picked':
      return '#FFA500';
    case 'pending':
      return '#FF6B6B';
    default:
      return COLORS.gray;
  }
}

function statusIcon(status: string): string {
  switch (status) {
    case 'delivered':
      return 'check-circle';
    case 'accepted':
    case 'processing':
    case 'picked':
      return 'clock';
    case 'pending':
      return 'loader';
    default:
      return 'circle';
  }
}

const DashboardScreen = () => {
  const navigation = useNavigation<any>();
  const { isShiftActive, toggleShift, lastUpdatedAt, setLastUpdatedAt, refreshShiftFromServer } = useUser();
  const [refreshing, setRefreshing] = React.useState(false);
  const [orderStats, setOrderStats] = React.useState({
    totalValue: '—',
    activeValue: '—',
    deliveredValue: '—',
  });
  const [recentOrders, setRecentOrders] = React.useState<Order[]>([]);
  const [shiftEarnings, setShiftEarnings] = React.useState<string>('—');
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  
  const statCards = [
    { label: 'Total (mine)', value: orderStats.totalValue, icon: 'package', color: COLORS.primary, gradient: GRADIENTS.primary },
    { label: 'Active', value: orderStats.activeValue, icon: 'truck', color: COLORS.warning, gradient: ['#FFB917', '#FFB917'] },
    { label: 'Delivered', value: orderStats.deliveredValue, icon: 'check-circle', color: '#1A2E35', gradient: ['#f5bc90ff', '#fcc9a2ff'] },
  ];

  const loadDashboard = useCallback(async () => {
    try {
      await refreshShiftFromServer();
      const shiftRes = await shiftsAPI.getCurrent();
      if (shiftRes?.data?.earnings != null) {
        setShiftEarnings(`Rs. ${Number(shiftRes.data.earnings).toFixed(0)}`);
      } else {
        setShiftEarnings('Rs. 0');
      }
    } catch {
      setShiftEarnings('—');
    }

    try {
      const res = await ordersAPI.getMyOrders({ limit: 50, status: 'all' });
      if (res.success && Array.isArray(res.data)) {
        const list = res.data;
        const active = list.filter((o: any) => ['accepted', 'processing', 'picked'].includes(o.status)).length;
        const delivered = list.filter((o: any) => o.status === 'delivered').length;
        setOrderStats({
          totalValue: String(list.length),
          activeValue: String(active),
          deliveredValue: String(delivered),
        });
        setRecentOrders(list.slice(0, 5).map(mapApiToOrder));
      }
    } catch {
      setOrderStats({ totalValue: '—', activeValue: '—', deliveredValue: '—' });
      setRecentOrders([]);
    }
  }, [refreshShiftFromServer]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    // Entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulsing animation for shift status
    startPulseAnimation();
  }, []);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const handleShiftToggle = async () => {
    Animated.sequence([
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(rotateAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    await toggleShift();
    await loadDashboard();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLastUpdatedAt(now);
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <CustomHeader 
        showProfile
        showLogo
        rightIcon="bell"
        showAvatar
      />

      <Animated.ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        }}
      >
        <Animated.View style={{
          transform: [{ scale: scaleAnim }],
          marginBottom: 25,
        }}>
          <LinearGradient
            colors={isShiftActive ? ['#1A2E35', '#2EC4B6'] : [COLORS.error, '#B71C1C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.shiftGradientCard}
          >
            <View style={styles.shiftHeader}>
              <View style={styles.shiftInfo}>
                <Animated.View style={{
                  transform: [{ scale: pulseAnim }],
                }}>
                  <View style={[styles.statusDot, { backgroundColor: isShiftActive ? '#4CD964' : '#FF3B30' }]} />
                </Animated.View>
                <View>
                  <Text style={styles.shiftTitle}>Shift Status</Text>
                  <Text style={styles.shiftStatus}>
                    {isShiftActive ? 'Online • Accepting Orders' : 'Offline • Not Accepting Orders'}
                  </Text>
                </View>
              </View>
              {/* Toggle Switch Style Button */}
              <TouchableOpacity
                onPress={handleShiftToggle}
                activeOpacity={0.8}
                style={styles.toggleContainer}
              >
                <View style={[
                  styles.toggleTrack,
                  { backgroundColor: isShiftActive ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.3)' }
                ]}>
                  <Animated.View style={[
                    styles.toggleThumb,
                    {
                      backgroundColor: '#FFF',
                      transform: [{ translateX: isShiftActive ? 44 : 0 }],
                    }
                  ]}>
                    <Icon 
                      name="power" 
                      size={16} 
                      color={isShiftActive ? '#2EC4B6' : COLORS.error} 
                    />
                  </Animated.View>
                </View>
                <Text style={styles.toggleText}>
                  {isShiftActive ? 'Shift On' : 'Shift Off'}
                </Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </Animated.View>

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Performance Overview</Text>
          {lastUpdatedAt && (
            <Text style={styles.lastUpdated}>Last updated {lastUpdatedAt}</Text>
          )}
        </View>
        <View style={styles.statsGrid}>
          {statCards.map((stat, index) => (
            <Animated.View
              key={index}
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
    
                width: '31%',
              }}
            >
              <LinearGradient
                colors={stat.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.statGradientCard}
              >
                <View style={[styles.statIconContainer, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                  <Icon name={stat.icon} size={24} color="#FFF" />
                </View>
                <Animated.Text style={[styles.statValue, { color: '#FFF' }]}>
                  {stat.value}
                </Animated.Text>
                <Text style={[styles.statLabel, { color: 'rgba(255,255,255,0.8)' }]}>
                  {stat.label}
                </Text>
              </LinearGradient>
            </Animated.View>
          ))}
        </View>

        {/* Earnings Preview with Animation */}
        <TouchableOpacity activeOpacity={0.95}>
          <LinearGradient
            colors={GRADIENTS.royal}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.earningCard}
          >
            <View>
              <Text style={styles.earningLabel}>This shift (earnings)</Text>
              <Text style={styles.earningValue}>{shiftEarnings}</Text>
              <View style={styles.earningTrend}>
                <Icon name="info" size={14} color="#4CD964" />
                <Text style={styles.earningTrendText}>From your active shift on the server</Text>
              </View>
            </View>
            <View style={styles.earningIconContainer}>
              <LinearGradient
                colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
                style={styles.earningCircle}
              >
                <Icon name="dollar-sign" size={32} color="#FFF" />
              </LinearGradient>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Recent Orders Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          <TouchableOpacity
            style={styles.seeAllButton}
            onPress={() => navigation.navigate('OrdersTab', { screen: 'Orders' })}
          >
            <Text style={styles.seeAll}>See All</Text>
            <Icon name="arrow-right" size={16} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
        
        {recentOrders.map((order, index) => (
          <Animated.View
            key={order._id}
            style={{
              opacity: fadeAnim,
              transform: [{ translateX: Animated.multiply(slideAnim, new Animated.Value(index % 2 === 0 ? 1 : -1)) }],
            }}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('OrdersTab', {
                  screen: 'OrderDetails',
                  params: { order },
                })
              }
            >
              <LinearGradient
                colors={GRADIENTS.card}
                style={styles.orderCard}
              >
                <View style={styles.orderHeader}>
                  <View style={styles.orderInfo}>
                    <Text style={styles.orderId}>Order #{order.id}</Text>
                    <Text style={styles.orderTime}>{order.time}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusColor(order.status) + '20' }]}>
                    <Icon name={statusIcon(order.status)} size={12} color={statusColor(order.status)} />
                    <Text style={[styles.statusText, { color: statusColor(order.status) }]}>
                      {statusDisplay(order.status)}
                    </Text>
                  </View>
                </View>
                <View style={styles.orderDetails}>
                  <View style={styles.detailRow}>
                    <Icon name="user" size={14} color={COLORS.text.secondary} />
                    <Text style={styles.detailText}>{order.customer}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Icon name="map-pin" size={14} color={COLORS.text.secondary} />
                    <Text style={styles.detailText} numberOfLines={1}>
                      {order.dropoff}
                    </Text>
                  </View>
                </View>
                <View style={styles.orderFooter}>
                  <Text style={styles.orderAmount}>Rs. {order.price}</Text>
                  <TouchableOpacity
                    style={styles.trackButton}
                    onPress={() =>
                      navigation.navigate('OrdersTab', {
                        screen: 'OrderDetails',
                        params: { order },
                      })
                    }
                  >
                    <Text style={styles.trackButtonText}>Track Order</Text>
                    <Icon name="chevron-right" size={14} color={COLORS.primary} />
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        ))}
      </Animated.ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FF',
  },
  scrollContent: {
    padding: SPACING.padding,
    paddingTop: 0,
    paddingBottom: 30,
  },
  shiftGradientCard: {
    borderRadius: 20,
    padding: 20,
    marginTop: 16,
    ...SHADOWS.medium,
  },
  shiftHeader: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  shiftInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  shiftTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 4,
  },
  shiftStatus: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  shiftButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
  },
  shiftButtonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
  },
  toggleTrack: {
    width: 80,
    height: 36,
    borderRadius: 18,
    padding: 4,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  toggleText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 15,
    letterSpacing: -0.5,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  statGradientCard: {
    borderRadius: 16,
    padding: 15,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  statIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  earningCard: {
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
    ...SHADOWS.large,
  },
  earningLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  earningValue: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
  },
  earningTrend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  earningTrendText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    fontWeight: '500',
  },
  earningIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  earningCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  lastUpdated: {
    fontSize: 11,
    color: COLORS.gray,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAll: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  orderCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    ...SHADOWS.small,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  orderTime: {
    fontSize: 12,
    color: '#6C6C7C',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  orderDetails: {
    marginBottom: 12,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    color: '#6C6C7C',
    flex: 1,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trackButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

export default DashboardScreen;
