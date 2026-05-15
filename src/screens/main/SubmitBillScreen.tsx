import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS, SPACING } from '../../theme';
import { OrdersStackParamList } from '../../navigation/MainTabNavigator';
import { ordersAPI } from '../../services/api';

type RouteProps = RouteProp<OrdersStackParamList, 'SubmitBill'>;

const SubmitBillScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProps>();
  const { orderId, orderCode, suggestedProductTotal } = route.params;

  const [productPrice, setProductPrice] = useState(
    suggestedProductTotal > 0 ? String(Math.round(suggestedProductTotal)) : ''
  );
  const [shippingFee, setShippingFee] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const computedTotal = () => {
    const p = parseFloat(productPrice) || 0;
    const s = parseFloat(shippingFee) || 0;
    return p + s;
  };

  const handleSubmit = async () => {
    const pp = parseFloat(productPrice);
    const sf = parseFloat(shippingFee);
    const dt = parseInt(deliveryTime, 10);
    const tot = computedTotal();

    if (Number.isNaN(pp) || pp < 0) {
      setError('Enter a valid product price');
      return;
    }
    if (Number.isNaN(sf) || sf < 0) {
      setError('Enter a valid delivery fee');
      return;
    }
    if (Number.isNaN(dt) || dt < 0) {
      setError('Enter delivery time in minutes');
      return;
    }
    if (Number.isNaN(tot) || tot < 0) {
      setError('Invalid total');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await ordersAPI.submitBill(orderId, {
        productPrice: pp,
        shippingFee: sf,
        deliveryTime: dt,
        total: tot,
      });
      Alert.alert('Success', 'Bill submitted successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to submit bill';
      Alert.alert('Bill', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="arrow-left" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Delivery bill</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.subtitle}>Order #{orderCode}</Text>
        <Text style={styles.hint}>
          Enter the amounts for this delivery. Total is product price plus delivery fee.
        </Text>

        <Text style={styles.label}>Product price (Rs.)</Text>
        <TextInput
          style={styles.input}
          keyboardType="decimal-pad"
          value={productPrice}
          onChangeText={setProductPrice}
          placeholder="0"
        />

        <Text style={styles.label}>Delivery fee (Rs.)</Text>
        <TextInput
          style={styles.input}
          keyboardType="decimal-pad"
          value={shippingFee}
          onChangeText={setShippingFee}
          placeholder="0"
        />

        <Text style={styles.label}>Actual delivery time (minutes)</Text>
        <TextInput
          style={styles.input}
          keyboardType="number-pad"
          value={deliveryTime}
          onChangeText={setDeliveryTime}
          placeholder="e.g. 25"
        />

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total (Rs.)</Text>
          <Text style={styles.totalValue}>{computedTotal().toFixed(0)}</Text>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.submitBtn, submitting && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.submitText}>Submit bill</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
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
    paddingTop: Platform.OS === 'ios' ? 52 : 24,
    paddingBottom: 16,
    paddingHorizontal: SPACING.padding,
    backgroundColor: COLORS.primary,
  },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.white },
  scroll: {
    padding: SPACING.padding,
    paddingBottom: 40,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginBottom: 8,
  },
  hint: {
    fontSize: 14,
    color: COLORS.text.secondary,
    marginBottom: 24,
    lineHeight: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    paddingHorizontal: 14,
    height: 50,
    fontSize: 16,
    marginBottom: 18,
    color: COLORS.text.primary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: '#E8F8F6',
    borderRadius: 12,
  },
  totalLabel: { fontSize: 16, fontWeight: '700', color: COLORS.text.primary },
  totalValue: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  error: { color: COLORS.error, marginBottom: 12, fontSize: 13 },
  submitBtn: {
    backgroundColor: COLORS.success,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitDisabled: { opacity: 0.7 },
  submitText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});

export default SubmitBillScreen;
