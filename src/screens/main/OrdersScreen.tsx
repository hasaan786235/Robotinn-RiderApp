import React, { useMemo, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';
import Icon from 'react-native-vector-icons/Feather';
import { useUser } from '../../context/UserContext';
import { Order, MOCK_ORDERS } from '../../services/mockData';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

const OrdersScreen = () => {
  const navigation = useNavigation<any>();
  const { rider, isShiftActive } = useUser();
  const ordersRef = useRef<Order[]>(MOCK_ORDERS);
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const isFirstRender = useRef(true);

  // Sync ref with state
  const updateOrders = (newOrders: Order[]) => {
    ordersRef.current = newOrders;
    setOrders(newOrders);
  };

  useFocusEffect(
    React.useCallback(() => {
      // Skip first render
      if (isFirstRender.current) {
        isFirstRender.current = false;
        setOrders([...ordersRef.current]);
        return;
      }

      // Check if we're coming from OrderDetails (not a fresh navigation)
      const state = navigation.getState();
      const parentState = state?.routes?.find((r: any) => r.name === 'Main');
      const ordersState = parentState?.state;
      
      // If OrdersStack has more than just Orders screen, reset to Orders
      if (ordersState?.index > 0) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Orders' }],
        });
      }
      
      // Reset orders from ref when screen comes into focus
      setOrders([...ordersRef.current]);
    }, [navigation])
  );

  const filteredOrders = useMemo(() => {
    if (rider?.area) {
      // Check if order area matches or is contained in rider's area
      return orders.filter(o => 
        rider.area?.includes(o.area) || o.area === rider.area
      );
    }
    return orders;
  }, [orders, rider?.area]);

  const handleOrderPress = (order: Order) => {
    navigation.navigate('OrderDetails', { order, orders: ordersRef.current, setOrders: updateOrders });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return COLORS.warning;
      case 'pending': return COLORS.info;
      case 'accepted': return COLORS.primary;
      case 'processing': return COLORS.primary;
      case 'completed': return COLORS.success;
      default: return COLORS.gray;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'new': return 'New Request';
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'processing': return 'Processing';
      case 'completed': return 'Completed';
      default: return status;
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
          <View style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) + '20' }
          ]}>
            <Text style={[
              styles.statusText,
              { color: getStatusColor(item.status) }
            ]}>
              {getStatusText(item.status)}
            </Text>
          </View>
        </View>

        <View style={styles.locationContainer}>
          <View style={styles.locationRow}>
            <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
            <Text style={styles.locationText} numberOfLines={1}>Pickup: {item.pickup}</Text>
          </View>
          <View style={styles.verticalLine} />
          <View style={styles.locationRow}>
            <View style={[styles.dot, { backgroundColor: COLORS.secondary }]} />
            <Text style={styles.locationText} numberOfLines={1}>Dropoff: {item.dropoff}</Text>
          </View>
        </View>

        {item.items && (
          <View style={styles.itemsContainer}>
            <Text style={styles.itemsLabel}>Items:</Text>
            <Text style={styles.itemsText}>{item.items.join(', ')}</Text>
          </View>
        )}

        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Icon name="clock" size={14} color={COLORS.gray} />
            <Text style={styles.detailText}>{item.time}</Text>
          </View>
        </View>

        {/* View Details Button */}
        <TouchableOpacity 
          style={styles.viewDetailsButton}
          onPress={() => handleOrderPress(item)}
          activeOpacity={0.8}
        >
          <Icon name="eye" size={16} color={COLORS.primary} />
          <Text style={styles.viewDetailsText}>View Details</Text>
        </TouchableOpacity>
      </CustomCard>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <CustomHeader showProfile showLogo rightIcon="bell" showAvatar />

      {!isShiftActive && (
        <View style={styles.shiftBanner}>
          <Icon name="alert-circle" size={16} color={COLORS.warning} />
          <Text style={styles.shiftBannerText}>
            Turn on your shift from Dashboard to receive new orders.
          </Text>
        </View>
      )}

      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        renderItem={renderOrderItem}
        contentContainerStyle={[
          styles.listContent,
          filteredOrders.length === 0 && styles.emptyList
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.noOrdersContainer}>
            <Icon name="inbox" size={48} color={COLORS.gray} />
            <Text style={styles.noOrdersText}>No orders found</Text>
            <Text style={styles.noOrdersSubtext}>
              {rider?.area 
                ? `No orders available in ${rider.area}` 
                : 'No orders available'}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    paddingTop: 100,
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
    marginBottom: 20,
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
  detailsRow: {
    flexDirection: 'row',
    marginBottom: 20,
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 25,
  },
  detailText: {
    fontSize: 13,
    color: COLORS.text.secondary,
    fontWeight: '600',
    marginLeft: 6,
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
