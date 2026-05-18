import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { COLORS, SPACING } from '../../theme';
import Icon from 'react-native-vector-icons/Feather';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { OrdersStackParamList } from '../../navigation/MainTabNavigator';
import { Order } from '../../services/mockData';
import { ordersAPI, openCustomerChat } from '../../services/api';
import EtaModal from '../../components/order/EtaModal';
import {
  startLocationTracking,
  stopLocationTracking,
  shouldTrackOrderStatus,
} from '../../services/locationTracker';

type OrderDetailsRouteProp = RouteProp<OrdersStackParamList, 'OrderDetails'>;

function mapLineItems(items: unknown[] | undefined): string[] {
  if (!items || !Array.isArray(items)) return [];
  return items.map((it: any) => {
    if (typeof it === 'string') return it;
    const name = it?.name || 'Item';
    const qty = it?.quantity ?? 1;
    return `${name} x${qty}`;
  });
}

function mapDetailFromApi(d: any): Order {
  const mongoId = String(d.id ?? d._id ?? '');
  const displayId = d.orderId != null ? String(d.orderId) : mongoId;
  const customerId = d.customerId != null ? String(d.customerId) : '';

  let timeStr = '';
  if (d.createdAt) {
    try {
      timeStr = new Date(d.createdAt).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      timeStr = '';
    }
  }

  return {
    _id: mongoId,
    id: displayId,
    customer: d.customerName || 'Customer',
    customerId,
    pickup: d.pickup || '',
    dropoff: d.dropoff || '',
    price: d.total != null ? String(d.total) : '0',
    time: timeStr,
    status: (d.status || 'pending') as Order['status'],
    area: d.area || '',
    items: mapLineItems(d.items),
    total: typeof d.total === 'number' ? d.total : undefined,
    bill: d.bill,
  };
}

const OrderDetailsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<OrderDetailsRouteProp>();
  const initial = route.params.order;
  const [currentOrder, setCurrentOrder] = useState<Order>(initial);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [etaModalVisible, setEtaModalVisible] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!initial._id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await ordersAPI.getById(initial._id);
      if (res.success && res.data) {
        setCurrentOrder(mapDetailFromApi(res.data));
      }
    } catch (e) {
      console.log('load order', e);
    } finally {
      setLoading(false);
    }
  }, [initial._id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (shouldTrackOrderStatus(currentOrder.status)) {
      startLocationTracking(currentOrder._id);
    } else if (['delivered', 'cancelled'].includes(currentOrder.status)) {
      stopLocationTracking(true);
    }

    return () => {
      // Keep tracking if rider navigates away while order is still active
    };
  }, [currentOrder._id, currentOrder.status]);

  const runAction = async (fn: () => Promise<void>) => {
    setActionLoading(true);
    try {
      await fn();
      await loadOrder();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Something went wrong';
      Alert.alert('Error', msg);
    } finally {
      setActionLoading(false);
    }
  };

  const buildAcceptanceMessage = (order: Order) =>
    `Hello ${order.customer}! I've accepted your order #${order.id}.\n\nCould you please confirm:\n1. Is your delivery location correct: ${order.dropoff}?\n2. Is the shop correct: ${order.pickup}?\n\nPlease reply to confirm so I can proceed with your order.`;

  const navigateToCustomerChat = (extra?: { autoMessage?: string }) => {
    if (!currentOrder.customerId) {
      Alert.alert('Chat', 'Customer details are not available for this order yet.');
      return;
    }
    const tabNav = navigation.getParent();
    tabNav?.navigate('MessagesTab', {
      screen: 'Inbox',
      params: {
        customerId: currentOrder.customerId,
        customerName: currentOrder.customer,
        orderCode: currentOrder.id,
        ...extra,
      },
    });
  };

  const handleAcceptPress = () => {
    setEtaModalVisible(true);
  };

  const handleEtaSubmit = (estimatedMinutes: number) => {
    runAction(async () => {
      await ordersAPI.accept(currentOrder._id);
      await ordersAPI.updateStatus(currentOrder._id, 'processing', undefined, estimatedMinutes);
      await startLocationTracking(currentOrder._id);

      const autoMessage = buildAcceptanceMessage(currentOrder);
      if (currentOrder.customerId) {
        try {
          await openCustomerChat({
            customerId: currentOrder.customerId,
            orderCode: currentOrder.id,
            autoMessage,
          });
        } catch (e) {
          console.log('auto chat message', e);
        }
      }

      setEtaModalVisible(false);
      Alert.alert(
        'Order started',
        `Customer can see your live location. Estimated arrival: ${estimatedMinutes} minutes.`,
        [
          {
            text: 'Open chat',
            onPress: () => navigateToCustomerChat(),
          },
          { text: 'OK', style: 'cancel' },
        ]
      );
    });
  };

  const handleStatus = (next: Order['status']) => {
    const labels: Record<string, string> = {
      processing: 'Start processing?',
      picked: 'Mark as picked up?',
      delivered: 'Mark as delivered? You will enter the bill on the next screen.',
      cancelled: 'Cancel this order?',
    };
    Alert.alert('Confirm', labels[next] || 'Continue?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes',
        onPress: async () => {
          if (next === 'delivered') {
            setActionLoading(true);
            try {
              await ordersAPI.updateStatus(currentOrder._id, 'delivered');
              navigation.replace('SubmitBill', {
                orderId: currentOrder._id,
                orderCode: currentOrder.id,
                suggestedProductTotal: Number(currentOrder.price) || 0,
              });
            } catch (e: unknown) {
              const msg = e instanceof Error ? e.message : 'Failed to update order';
              Alert.alert('Error', msg);
            } finally {
              setActionLoading(false);
            }
            return;
          }
          await runAction(async () => {
            await ordersAPI.updateStatus(currentOrder._id, next);
            if (next === 'delivered' || next === 'cancelled') {
              await stopLocationTracking(true);
            } else if (shouldTrackOrderStatus(next)) {
              await startLocationTracking(currentOrder._id);
            }
          });
        },
      },
    ]);
  };

  const goSubmitBill = () => {
    navigation.navigate('SubmitBill', {
      orderId: currentOrder._id,
      orderCode: currentOrder.id,
      suggestedProductTotal: Number(currentOrder.price) || 0,
    });
  };

  const handleChatWithCustomer = () => {
    navigateToCustomerChat();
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
        return 'Pending pickup';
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

  const renderActions = () => {
    const s = currentOrder.status;
    if (actionLoading) {
      return (
        <View style={styles.actionLoading}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      );
    }

    if (s === 'pending') {
      return (
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.acceptButton} onPress={handleAcceptPress}>
            <Icon name="check" size={20} color={COLORS.white} />
            <Text style={styles.acceptButtonText}>Accept order</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (s === 'accepted') {
      return (
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.contactButton} onPress={handleChatWithCustomer}>
            <Icon name="message-circle" size={20} color={COLORS.white} />
            <Text style={styles.contactButtonText}>Contact customer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.processingButton} onPress={() => handleStatus('processing')}>
            <Icon name="play" size={20} color={COLORS.white} />
            <Text style={styles.processingButtonText}>Start processing</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={() => handleStatus('cancelled')}>
            <Icon name="x" size={20} color={COLORS.error} />
            <Text style={styles.cancelButtonText}>Cancel order</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (s === 'processing') {
      return (
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.contactButton} onPress={handleChatWithCustomer}>
            <Icon name="message-circle" size={20} color={COLORS.white} />
            <Text style={styles.contactButtonText}>Contact customer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pickupButton} onPress={() => handleStatus('picked')}>
            <Icon name="map-pin" size={20} color={COLORS.white} />
            <Text style={styles.pickupButtonText}>Picked up</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (s === 'picked') {
      return (
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.contactButton} onPress={handleChatWithCustomer}>
            <Icon name="message-circle" size={20} color={COLORS.white} />
            <Text style={styles.contactButtonText}>Contact customer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deliveredButton} onPress={() => handleStatus('delivered')}>
            <Icon name="package" size={20} color={COLORS.white} />
            <Text style={styles.deliveredButtonText}>Mark delivered</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (s === 'delivered') {
      const hasBill =
        currentOrder.bill &&
        typeof currentOrder.bill.productPrice === 'number' &&
        typeof currentOrder.bill.shippingFee === 'number';
      return (
        <View style={styles.completedContainer}>
          <Icon name="check-circle" size={48} color={COLORS.success} />
          <Text style={styles.completedText}>Delivered</Text>
          {hasBill ? (
            <View style={styles.billSummary}>
              <Text style={styles.billLabel}>Bill on file</Text>
              <Text style={styles.billValue}>Product: Rs. {currentOrder.bill?.productPrice}</Text>
              <Text style={styles.billValue}>Delivery fee: Rs. {currentOrder.bill?.shippingFee}</Text>
              <Text style={styles.billValue}>Time: {currentOrder.bill?.deliveryTime} min</Text>
              <Text style={styles.billValue}>Total: Rs. {currentOrder.bill?.total}</Text>
            </View>
          ) : (
            <TouchableOpacity style={styles.billCta} onPress={goSubmitBill}>
              <Text style={styles.billCtaText}>Submit delivery bill</Text>
              <Icon name="chevron-right" size={18} color={COLORS.white} />
            </TouchableOpacity>
          )}
        </View>
      );
    }

    if (s === 'cancelled') {
      return (
        <View style={styles.completedContainer}>
          <Icon name="slash" size={48} color={COLORS.error} />
          <Text style={styles.completedText}>Order cancelled</Text>
        </View>
      );
    }

    return null;
  };

  const itemLines = currentOrder.items?.length ? currentOrder.items : [];

  return (
    <View style={styles.container}>
      <EtaModal
        visible={etaModalVisible}
        loading={actionLoading}
        onClose={() => {
          if (!actionLoading) setEtaModalVisible(false);
        }}
        onSubmit={handleEtaSubmit}
      />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order details</Text>
        <View style={styles.placeholder} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={[styles.statusCard, { backgroundColor: getStatusColor(currentOrder.status) + '15' }]}>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(currentOrder.status) }]}>
              <Text style={styles.statusBadgeText}>{getStatusText(currentOrder.status)}</Text>
            </View>
            <Text style={styles.orderId}>Order #{currentOrder.id}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Customer</Text>
            <View style={styles.infoCard}>
              <View style={styles.customerAvatar}>
                <Text style={styles.customerInitial}>{currentOrder.customer.charAt(0)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.customerName}>{currentOrder.customer}</Text>
                {currentOrder.customerId ? (
                  <Text style={styles.customerId}>ID: {currentOrder.customerId}</Text>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Delivery</Text>
            <View style={styles.infoCard}>
              <View style={styles.locationItem}>
                <View style={[styles.locationDot, { backgroundColor: COLORS.primary }]} />
                <View style={styles.locationInfo}>
                  <Text style={styles.locationLabel}>Pickup</Text>
                  <Text style={styles.locationValue}>{currentOrder.pickup}</Text>
                </View>
              </View>
              <View style={styles.locationLine} />
              <View style={styles.locationItem}>
                <View style={[styles.locationDot, { backgroundColor: COLORS.success }]} />
                <View style={styles.locationInfo}>
                  <Text style={styles.locationLabel}>Dropoff</Text>
                  <Text style={styles.locationValue}>{currentOrder.dropoff}</Text>
                </View>
              </View>
              {currentOrder.area ? (
                <Text style={styles.areaLine}>Area: {currentOrder.area}</Text>
              ) : null}
            </View>
          </View>

          {itemLines && itemLines.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Items</Text>
              <View style={styles.infoCard}>
                {itemLines.map((line, idx) => (
                  <View key={idx} style={styles.itemRow}>
                    <Icon name="package" size={16} color={COLORS.primary} />
                    <Text style={styles.itemText}>{line}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Summary</Text>
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Icon name="clock" size={18} color={COLORS.gray} />
                <Text style={styles.summaryLabel}>Placed</Text>
                <Text style={styles.summaryValue}>{currentOrder.time}</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <Icon name="credit-card" size={18} color={COLORS.gray} />
                <Text style={styles.summaryLabel}>Order total</Text>
                <Text style={styles.summaryValue}>Rs. {currentOrder.price}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Actions</Text>
            {renderActions()}
          </View>

          <View style={styles.bottomPadding} />
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.padding,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 16,
    backgroundColor: COLORS.primary,
  },
  backButton: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.white },
  placeholder: { width: 40 },
  content: { flex: 1, padding: SPACING.padding },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 12,
  },
  statusBadgeText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  orderId: { fontSize: 16, fontWeight: '700', color: COLORS.text.primary },
  section: { marginBottom: 20 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text.secondary,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  customerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  customerInitial: { fontSize: 20, fontWeight: '700', color: COLORS.white },
  customerName: { fontSize: 16, fontWeight: '700', color: COLORS.text.primary },
  customerId: { fontSize: 12, color: COLORS.text.secondary, marginTop: 2 },
  locationItem: { flexDirection: 'row', alignItems: 'flex-start', width: '100%' },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
    marginTop: 4,
  },
  locationLine: {
    width: 1,
    height: 20,
    backgroundColor: '#E1E4E8',
    marginLeft: 5.5,
    marginVertical: 4,
  },
  locationInfo: { flex: 1, marginBottom: 12 },
  locationLabel: { fontSize: 12, color: COLORS.text.secondary, marginBottom: 2 },
  locationValue: { fontSize: 14, fontWeight: '600', color: COLORS.text.primary },
  areaLine: { fontSize: 13, color: COLORS.text.secondary, marginTop: 8, width: '100%' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
    width: '100%',
  },
  itemText: { fontSize: 14, color: COLORS.text.primary, marginLeft: 12 },
  summaryCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  summaryLabel: { flex: 1, fontSize: 14, color: COLORS.text.secondary, marginLeft: 12 },
  summaryValue: { fontSize: 14, fontWeight: '700', color: COLORS.text.primary },
  summaryDivider: { height: 1, backgroundColor: '#F0F2F5', marginVertical: 8 },
  actionButtonsContainer: { gap: 12 },
  actionLoading: { padding: 24, alignItems: 'center' },
  acceptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.success,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  acceptButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFE5E5',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  cancelButtonText: { color: COLORS.error, fontSize: 16, fontWeight: '700' },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 10,
  },
  contactButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  processingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.info,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  processingButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  pickupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.secondary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  pickupButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  deliveredButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.success,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  deliveredButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  completedContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  completedText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.success,
    marginTop: 12,
    marginBottom: 16,
  },
  billSummary: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    width: '100%',
  },
  billLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text.primary, marginBottom: 8 },
  billValue: { fontSize: 13, color: COLORS.text.secondary, marginBottom: 4 },
  billCta: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  billCtaText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  bottomPadding: { height: 40 },
});

export default OrderDetailsScreen;
