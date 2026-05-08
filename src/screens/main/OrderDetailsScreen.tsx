import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { COLORS, SPACING } from '../../theme';
import Icon from 'react-native-vector-icons/Feather';
import { RouteProp, useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { OrdersStackParamList } from '../../navigation/MainTabNavigator';
import { Order } from '../../services/mockData';

type OrderDetailsRouteProp = RouteProp<OrdersStackParamList, 'OrderDetails'>;

interface OrderDetailsScreenProps {
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
}

const OrderDetailsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<OrderDetailsRouteProp>();
  const { order, orders, setOrders } = route.params as { order: Order; orders: Order[]; setOrders: React.Dispatch<React.SetStateAction<Order[]>> };
  const isFirstRender = useRef(true);
  const [currentOrder, setCurrentOrder] = useState<Order>(order);

  // Reset to Orders list when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (isFirstRender.current) {
        isFirstRender.current = false;
        return;
      }
      
      // This screen is now in focus - if we came from a different tab, reset to Orders list
      const state = navigation.getState();
      const currentRoute = state?.routes?.find((r: any) => r.state?.index > 0);
      
      if (currentRoute?.name === 'OrdersStack') {
        // Reset to show Orders list
        navigation.reset({
          index: 0,
          routes: [{ name: 'Orders' }],
        });
      }
    }, [navigation])
  );
  const [showBillModal, setShowBillModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [productPrice, setProductPrice] = useState('');
  const [shippingFee, setShippingFee] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [error, setError] = useState<string | null>(null);

  const updateOrderInList = (updatedOrder: Order) => {
    const updatedOrders = orders.map(o =>
      o.id === updatedOrder.id ? updatedOrder : o
    );
    setOrders(updatedOrders);
    setCurrentOrder(updatedOrder);
  };

  const handleAcceptOrder = () => {
    const updatedOrder = { ...currentOrder, status: 'pending' as const };
    updateOrderInList(updatedOrder);
    
    // Navigate to Messages with auto-generated confirmation message
    const confirmationMessage = `Hello ${currentOrder.customer}! I've accepted your order #${currentOrder.id}.\n\nCould you please confirm:\n1. Is your delivery location correct: ${currentOrder.dropoff}?\n2. Is the shop correct: ${currentOrder.pickup}?\n\nPlease reply to confirm so I can proceed with your order.`;
    
    navigation.navigate('Main', {
      screen: 'MessagesTab',
      params: {
        screen: 'Inbox',
        params: {
          customerId: currentOrder.customerId,
          customerName: currentOrder.customer,
          autoMessage: confirmationMessage
        }
      }
    });
    
    Alert.alert('Order Accepted', 'Confirmation message sent to customer.');
  };

  const handleCancelOrder = () => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => {
            const updatedOrders = orders.filter(o => o.id !== currentOrder.id);
            setOrders(updatedOrders);
            navigation.goBack();
          }
        }
      ]
    );
  };

  const handleStartProcessing = () => {
    const updatedOrder = { ...currentOrder, status: 'processing' as const };
    updateOrderInList(updatedOrder);
  };

  const handleStartPickup = () => {
    const updatedOrder = { ...currentOrder, status: 'pickup' as const };
    updateOrderInList(updatedOrder);
  };

  const handleMarkDelivered = () => {
    setShowBillModal(true);
  };

  const handleSubmitBill = () => {
    if (!productPrice || !shippingFee || !deliveryTime) {
      setError('Please fill all fields');
      return;
    }

    const updatedOrder = {
      ...currentOrder,
      status: 'completed' as const,
      price: productPrice,
      deliveryPrice: shippingFee,
      deliveryTime: deliveryTime
    };
    updateOrderInList(updatedOrder);
    setShowBillModal(false);
    setShowSuccessModal(true);
    setError(null);
    resetBillForm();

    setTimeout(() => {
      setShowSuccessModal(false);
    }, 2000);
  };

  const resetBillForm = () => {
    setProductPrice('');
    setShippingFee('');
    setDeliveryTime('');
    setError(null);
  };

  const handleChatWithCustomer = () => {
    navigation.navigate('MessagesTab', {
      customerId: currentOrder.customerId,
      customerName: currentOrder.customer
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return COLORS.warning;
      case 'pending': return COLORS.info;
      case 'processing': return COLORS.primary;
      case 'pickup': return COLORS.secondary;
      case 'completed': return COLORS.success;
      default: return COLORS.gray;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'new': return 'New Request';
      case 'pending': return 'Pending';
      case 'processing': return 'Processing';
      case 'pickup': return 'Pickup';
      case 'completed': return 'Completed';
      default: return status;
    }
  };

  const getNextStatusAction = () => {
    switch (currentOrder.status) {
      case 'new':
        return (
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelOrder}
            >
              <Icon name="x" size={20} color={COLORS.error} />
              <Text style={styles.cancelButtonText}>Cancel Order</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.acceptButton}
              onPress={handleAcceptOrder}
            >
              <Icon name="check" size={20} color={COLORS.white} />
              <Text style={styles.acceptButtonText}>Accept Order</Text>
            </TouchableOpacity>
          </View>
        );
      case 'pending':
        return (
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.contactButton}
              onPress={handleChatWithCustomer}
            >
              <Icon name="message-circle" size={20} color={COLORS.white} />
              <Text style={styles.contactButtonText}>Contact Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.processingButton}
              onPress={handleStartProcessing}
            >
              <Icon name="play" size={20} color={COLORS.white} />
              <Text style={styles.processingButtonText}>Processing</Text>
            </TouchableOpacity>
          </View>
        );
      case 'processing':
        return (
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.contactButton}
              onPress={handleChatWithCustomer}
            >
              <Icon name="message-circle" size={20} color={COLORS.white} />
              <Text style={styles.contactButtonText}>Contact Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.pickupButton}
              onPress={handleStartPickup}
            >
              <Icon name="map-pin" size={20} color={COLORS.white} />
              <Text style={styles.pickupButtonText}>Pickup</Text>
            </TouchableOpacity>
          </View>
        );
      case 'pickup':
        return (
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.contactButton}
              onPress={handleChatWithCustomer}
            >
              <Icon name="message-circle" size={20} color={COLORS.white} />
              <Text style={styles.contactButtonText}>Contact Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deliveredButton}
              onPress={handleMarkDelivered}
            >
              <Icon name="package" size={20} color={COLORS.white} />
              <Text style={styles.deliveredButtonText}>Mark Delivered</Text>
            </TouchableOpacity>
          </View>
        );
      case 'completed':
        return (
          <View style={styles.completedContainer}>
            <Icon name="check-circle" size={48} color={COLORS.success} />
            <Text style={styles.completedText}>Order Completed</Text>
            {(currentOrder.price || currentOrder.deliveryPrice) && (
              <View style={styles.billSummary}>
                <Text style={styles.billLabel}>Bill Details:</Text>
                <Text style={styles.billValue}>Product: Rs. {currentOrder.price}</Text>
                <Text style={styles.billValue}>Delivery: Rs. {currentOrder.deliveryPrice}</Text>
                <Text style={styles.billValue}>Time: {currentOrder.deliveryTime} mins</Text>
              </View>
            )}
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Card */}
        <View style={[styles.statusCard, { backgroundColor: getStatusColor(currentOrder.status) + '15' }]}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(currentOrder.status) }]}>
            <Text style={styles.statusBadgeText}>{getStatusText(currentOrder.status)}</Text>
          </View>
          <Text style={styles.orderId}>Order #{currentOrder.id}</Text>
        </View>

        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Information</Text>
          <View style={styles.infoCard}>
            <View style={styles.customerAvatar}>
              <Text style={styles.customerInitial}>{currentOrder.customer.charAt(0)}</Text>
            </View>
            <View style={styles.customerInfo}>
              <Text style={styles.customerName}>{currentOrder.customer}</Text>
              <Text style={styles.customerId}>ID: {currentOrder.customerId}</Text>
            </View>
          </View>
        </View>

        {/* Locations */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Details</Text>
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
          </View>
        </View>

        {/* Items */}
        {currentOrder.items && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Order Items</Text>
            <View style={styles.infoCard}>
              {currentOrder.items.map((item, idx) => (
                <View key={idx} style={styles.itemRow}>
                  <Icon name="package" size={16} color={COLORS.primary} />
                  <Text style={styles.itemText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Time and Price */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Icon name="clock" size={18} color={COLORS.gray} />
              <Text style={styles.summaryLabel}>Estimated Time</Text>
              <Text style={styles.summaryValue}>{currentOrder.time}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}>
              <Icon name="credit-card" size={18} color={COLORS.gray} />
              <Text style={styles.summaryLabel}>Order Value</Text>
              <Text style={styles.summaryValue}>Rs. {currentOrder.price || '0'}</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actions</Text>
          {getNextStatusAction()}
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Bill Modal */}
      <Modal
        visible={showBillModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBillModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Submit Delivery Bill</Text>
              <TouchableOpacity onPress={() => setShowBillModal(false)}>
                <Icon name="x" size={24} color={COLORS.text.primary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Enter bill details for {currentOrder.customer}
            </Text>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Product Price (Rs.)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 450"
                value={productPrice}
                onChangeText={setProductPrice}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Shipping/Delivery Fee (Rs.)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 150"
                value={shippingFee}
                onChangeText={setShippingFee}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Actual Delivery Time (mins)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 35"
                value={deliveryTime}
                onChangeText={setDeliveryTime}
                keyboardType="numeric"
              />
            </View>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmitBill}
            >
              <Text style={styles.submitButtonText}>Submit Bill & Complete</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.successOverlay}>
          <View style={styles.successContent}>
            <View style={styles.successIcon}>
              <Icon name="check" size={40} color={COLORS.white} />
            </View>
            <Text style={styles.successTitle}>Order Completed!</Text>
            <Text style={styles.successText}>
              Bill submitted successfully
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.padding,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 16,
    backgroundColor: COLORS.primary,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.white,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: SPACING.padding,
  },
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
  statusBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  orderId: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  section: {
    marginBottom: 20,
  },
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
  customerInitial: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customerName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  customerId: {
    fontSize: 12,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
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
  locationInfo: {
    flex: 1,
    marginBottom: 12,
  },
  locationLabel: {
    fontSize: 12,
    color: COLORS.text.secondary,
    marginBottom: 2,
  },
  locationValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  itemText: {
    fontSize: 14,
    color: COLORS.text.primary,
    marginLeft: 12,
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryLabel: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text.secondary,
    marginLeft: 12,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#F0F2F5',
    marginVertical: 8,
  },
  actionButtonsContainer: {
    gap: 12,
  },
  acceptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.success,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  acceptButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFE5E5',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  cancelButtonText: {
    color: COLORS.error,
    fontSize: 16,
    fontWeight: '700',
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 10,
    marginBottom: 12,
  },
  contactButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  processingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.info,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  processingButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  pickupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.secondary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
    flex: 1,
  },
  pickupButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  deliveredButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.success,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  deliveredButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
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
  billLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 8,
  },
  billValue: {
    fontSize: 13,
    color: COLORS.text.secondary,
    marginBottom: 4,
  },
  bottomPadding: {
    height: 40,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: SPACING.padding,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text.primary,
  },
  modalSubtitle: {
    fontSize: 14,
    color: COLORS.text.secondary,
    marginBottom: 25,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F4F7FA',
    borderRadius: 12,
    height: 50,
    paddingHorizontal: 15,
    fontSize: 16,
    color: COLORS.text.primary,
    borderWidth: 1,
    borderColor: '#E1E4E8',
  },
  errorText: {
    marginTop: 8,
    color: COLORS.error,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 10,
  },
  submitButton: {
    backgroundColor: COLORS.success,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 16,
  },
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successContent: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: 250,
  },
  successIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginBottom: 8,
  },
  successText: {
    fontSize: 14,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
});

export default OrderDetailsScreen;
