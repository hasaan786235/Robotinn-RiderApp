import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';
import { earningsAPI } from '../../services/api';

type DailyRow = {
  date: string;
  dateLabel: string;
  orders: number;
  deliveryEarnings: number;
  billTotal: number;
};

type EarningOrder = {
  id: string;
  orderId: string;
  customerName: string;
  area: string;
  productPrice: number;
  shippingFee: number;
  billTotal: number;
  deliveryTime: number;
  deliveredAt: string;
};

const EarningHistoryScreen = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dailyBreakdown, setDailyBreakdown] = useState<DailyRow[]>([]);
  const [orders, setOrders] = useState<EarningOrder[]>([]);
  const [summary, setSummary] = useState({
    deliveryEarnings: 0,
    billTotal: 0,
    orders: 0,
  });

  const loadData = useCallback(async () => {
    try {
      const res = await earningsAPI.getHistory({ limit: 100 });
      if (res.success) {
        setOrders(res.data || []);
        setDailyBreakdown(res.dailyBreakdown || []);
        setSummary(
          res.summary || { deliveryEarnings: 0, billTotal: 0, orders: 0 }
        );
      }
    } catch (e) {
      console.log('earnings history', e);
      setOrders([]);
      setDailyBreakdown([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData().finally(() => setLoading(false));
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const maxEarnings = Math.max(
    ...dailyBreakdown.map(d => d.deliveryEarnings),
    1
  );

  const formatRs = (n: number) => `Rs. ${Math.round(n).toLocaleString()}`;

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <CustomHeader title="Earning History" showBack showAvatar />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CustomHeader title="Earning History" showBack showAvatar />
      <FlatList
        data={orders}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        ListHeaderComponent={
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Last 7 days — your delivery earnings</Text>
              <Text style={styles.summaryValue}>{formatRs(summary.deliveryEarnings)}</Text>
              <Text style={styles.summarySub}>
                {summary.orders} delivered orders · Bill total {formatRs(summary.billTotal)}
              </Text>
              <Text style={styles.summaryHint}>
                Delivery charges you added on bills are your earnings.
              </Text>
              {dailyBreakdown.length > 0 ? (
                <View style={styles.barRow}>
                  {dailyBreakdown.map(item => {
                    const height = (item.deliveryEarnings / maxEarnings) * 60 || 8;
                    return (
                      <View key={item.date} style={styles.barItem}>
                        <View style={[styles.bar, { height }]} />
                        <Text style={styles.barLabel} numberOfLines={1}>
                          {item.dateLabel}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </View>
            <Text style={styles.sectionTitle}>Delivered orders</Text>
          </>
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No delivered orders with bills yet.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <CustomCard style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.orderId}>#{item.orderId}</Text>
              <Text style={styles.earnAmount}>{formatRs(item.shippingFee)}</Text>
            </View>
            <Text style={styles.customer}>{item.customerName}</Text>
            <Text style={styles.meta}>{item.area} · {formatDate(item.deliveredAt)}</Text>
            <View style={styles.billRow}>
              <View style={styles.billCol}>
                <Text style={styles.billLabel}>Product bill</Text>
                <Text style={styles.billValue}>{formatRs(item.productPrice)}</Text>
              </View>
              <View style={styles.billCol}>
                <Text style={styles.billLabel}>Delivery fee</Text>
                <Text style={[styles.billValue, styles.earnHighlight]}>
                  {formatRs(item.shippingFee)}
                </Text>
              </View>
              <View style={styles.billCol}>
                <Text style={styles.billLabel}>Total bill</Text>
                <Text style={styles.billValue}>{formatRs(item.billTotal)}</Text>
              </View>
            </View>
            {item.deliveryTime > 0 ? (
              <Text style={styles.deliveryTime}>Delivery time: {item.deliveryTime} min</Text>
            ) :null}
          </CustomCard>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: SPACING.padding, paddingBottom: 24 },
  summaryCard: {
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
    backgroundColor: COLORS.white,
  },
  summaryLabel: { fontSize: 12, color: COLORS.text.secondary },
  summaryValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 4,
  },
  summarySub: { fontSize: 13, color: COLORS.text.primary, marginTop: 6 },
  summaryHint: { fontSize: 12, color: COLORS.text.secondary, marginTop: 4 },
  barRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  barItem: { flex: 1, alignItems: 'center' },
  bar: {
    width: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary + '70',
  },
  barLabel: {
    marginTop: 4,
    fontSize: 9,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 12,
  },
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  orderId: { fontSize: 15, fontWeight: '700', color: COLORS.text.primary },
  earnAmount: { fontSize: 16, fontWeight: '800', color: COLORS.success },
  customer: { fontSize: 14, color: COLORS.text.primary, marginBottom: 2 },
  meta: { fontSize: 12, color: COLORS.text.secondary, marginBottom: 10 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  billCol: { flex: 1 },
  billLabel: { fontSize: 11, color: COLORS.text.secondary },
  billValue: { fontSize: 13, fontWeight: '700', color: COLORS.text.primary, marginTop: 2 },
  earnHighlight: { color: COLORS.primary },
  deliveryTime: { fontSize: 11, color: COLORS.text.secondary, marginTop: 8 },
  empty: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { fontSize: 14, color: COLORS.text.secondary },
});

export default EarningHistoryScreen;
