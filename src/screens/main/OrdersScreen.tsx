import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';
import Icon from 'react-native-vector-icons/Feather';
import { useUser } from '../../context/UserContext';
import { Order } from '../../services/mockData';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { ordersAPI } from '../../services/api';

type TabKey = 'available' | 'mine';

function formatOrderTime(createdAt?: string): string {
  if (!createdAt) return '';
  try {
    const d = new Date(createdAt);
    return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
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

function mapApiOrder(o: any): Order {
  const mongoId = String(o.id ?? o._id ?? '');
  const displayId = o.orderId != null ? String(o.orderId) : mongoId;
  const cust = o.customerId;
  const customerId =
    cust && typeof cust === 'object' && cust.id != null
      ? String(cust.id)
      : cust && typeof cust === 'string'
        ? cust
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
    bill: o.bill,
  };
}

const OrdersScreen = () => {
  const navigation = useNavigation<any>();
  const { isShiftActive } = useUser();
  const [tab, setTab] = useState<TabKey>('available');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'available') {
        if (!isShiftActive) {
          setOrders([]);
          return;
        }
        const res = await ordersAPI.getAvailable({ limit: 50 });
        if (res.success && Array.isArray(res.data)) {
          setOrders(res.data.map(mapApiOrder));
        } else {
          setOrders([]);
        }
      } else {
        const res = await ordersAPI.getMyOrders({ limit: 50, status: 'all' });
        if (res.success && Array.isArray(res.data)) {
          setOrders(res.data.map(mapApiOrder));
        } else {
          setOrders([]);
        }
      }
    } catch (err: any) {
      console.log('Error fetching orders:', err?.message || err);
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tab, isShiftActive]);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  const handleOrderPress = (order: Order) => {
    navigation.navigate('OrderDetails', { order });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return COLORS.warning;
      case 'accepted':
        return COLORS.primary;
      case 'processing':
        return COLORS.info;
      case 'picked':
        return COLORS.secondary;
      case 'delivered':
        return COLORS.success;
      case 'cancelled':
        return COLORS.error;
      default:
        return COLORS.gray;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return tab === 'available' ? 'New' : 'Pending';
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
  };

  const renderOrderItem = ({ item }: { item: Order }) => (
    <TouchableOpacity onPress={() => handleOrderPress(item)} activeOpacity={0.8}>
      <CustomCard style={styles.orderCard}>
        <View style={styles.orderHeader}>
          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>{item.customer}</Text>
            <Text style={styles.orderType}>Order #{item.id}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
              {getStatusText(item.status)}
            </Text>
          </View>
        </View>

        <View style={styles.locationContainer}>
          <View style={styles.locationRow}>
            <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
            <Text style={styles.locationText} numberOfLines={1}>
              Pickup: {item.pickup}
            </Text>
          </View>
          <View style={styles.verticalLine} />
          <View style={styles.locationRow}>
            <View style={[styles.dot, { backgroundColor: COLORS.secondary }]} />
            <Text style={styles.locationText} numberOfLines={1}>
              Dropoff: {item.dropoff}
            </Text>
          </View>
        </View>

        {item.area ? (
          <Text style={styles.areaText}>
            <Icon name="map" size={12} color={COLORS.gray} /> {item.area}
          </Text>
        ) : null}

        {item.items && item.items.length > 0 ? (
          <View style={styles.itemsContainer}>
            <Text style={styles.itemsLabel}>Items:</Text>
            <Text style={styles.itemsText}>{item.items.join(', ')}</Text>
          </View>
        ) : null}

        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Icon name="clock" size={14} color={COLORS.gray} />
            <Text style={styles.detailText}>{item.time}</Text>
          </View>
          <Text style={styles.totalText}>Rs. {item.price}</Text>
        </View>

        <TouchableOpacity style={styles.viewDetailsButton} onPress={() => handleOrderPress(item)} activeOpacity={0.8}>
          <Icon name="eye" size={16} color={COLORS.primary} />
          <Text style={styles.viewDetailsText}>View Details</Text>
        </TouchableOpacity>
      </CustomCard>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <CustomHeader showProfile showLogo rightIcon="bell" showAvatar />

      {!isShiftActive && tab === 'available' && (
        <View style={styles.shiftBanner}>
          <Icon name="alert-circle" size={16} color={COLORS.warning} />
          <Text style={styles.shiftBannerText}>
            Turn on your shift from the Dashboard to see new orders in your assigned area.
          </Text>
        </View>
      )}

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'available' && styles.tabActive]}
          onPress={() => setTab('available')}
        >
          <Text style={[styles.tabText, tab === 'available' && styles.tabTextActive]}>New in area</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'mine' && styles.tabActive]} onPress={() => setTab('mine')}>
          <Text style={[styles.tabText, tab === 'mine' && styles.tabTextActive]}>My deliveries</Text>
        </TouchableOpacity>
      </View>

      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={item => item._id + item.id}
          renderItem={renderOrderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
          contentContainerStyle={[styles.listContent, orders.length === 0 && styles.emptyList]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.noOrdersContainer}>
              <Icon name="inbox" size={48} color={COLORS.gray} />
              <Text style={styles.noOrdersText}>No orders found</Text>
              <Text style={styles.noOrdersSubtext}>
                {tab === 'available'
                  ? isShiftActive
                    ? 'No open orders in your area right now.'
                    : 'Start your shift on the Dashboard.'
                  : 'You have no assigned orders yet.'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: SPACING.padding,
    marginBottom: SPACING.s,
    backgroundColor: '#EEF1F6',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: COLORS.white,
    ...{
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 2,
      elevation: 2,
    },
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text.secondary,
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  listContent: {
    padding: SPACING.padding,
    flexGrow: 1,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noOrdersContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  noOrdersText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginTop: 16,
  },
  noOrdersSubtext: {
    fontSize: 14,
    color: COLORS.text.secondary,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  shiftBanner: {
    marginHorizontal: SPACING.padding,
    marginTop: SPACING.s,
    marginBottom: SPACING.s,
    padding: 10,
    borderRadius: 12,
    backgroundColor: COLORS.warning + '15',
    flexDirection: 'row',
    alignItems: 'center',
  },
  shiftBannerText: {
    marginLeft: 8,
    fontSize: 12,
    color: COLORS.text.secondary,
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: COLORS.text.secondary,
  },
  orderCard: {
    marginBottom: 20,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  orderType: {
    fontSize: 12,
    color: COLORS.text.secondary,
    marginTop: 2,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  locationContainer: {
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  locationText: {
    fontSize: 14,
    color: COLORS.text.primary,
    fontWeight: '500',
    flex: 1,
  },
  verticalLine: {
    width: 1,
    height: 15,
    backgroundColor: COLORS.lightGray,
    marginLeft: 4.5,
    marginVertical: 4,
  },
  areaText: {
    fontSize: 12,
    color: COLORS.text.secondary,
    marginBottom: 12,
  },
  detailsRow: {
    flexDirection: 'row',
    marginBottom: 16,
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 13,
    color: COLORS.text.secondary,
    fontWeight: '600',
    marginLeft: 6,
  },
  totalText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },
  itemsContainer: {
    marginBottom: 12,
    padding: 10,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  itemsLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text.secondary,
    marginBottom: 4,
  },
  itemsText: {
    fontSize: 13,
    color: COLORS.text.primary,
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 12,
    gap: 8,
    marginTop: 4,
  },
  viewDetailsText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

export default OrdersScreen;
