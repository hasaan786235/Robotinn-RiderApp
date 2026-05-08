import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';

const MOCK_EARNINGS = [
  { id: '1', date: 'Today', orders: 8, amount: 'Rs. 2,450' },
  { id: '2', date: 'Yesterday', orders: 10, amount: 'Rs. 3,120' },
  { id: '3', date: 'Mon, 25 Mar', orders: 6, amount: 'Rs. 1,870' },
];

const EarningHistoryScreen = () => {
  const totalThisWeek = MOCK_EARNINGS.reduce(
    (sum, e) => sum + parseInt(e.amount.replace(/\D/g, ''), 10),
    0,
  );
  const maxAmount = Math.max(
    ...MOCK_EARNINGS.map(e => parseInt(e.amount.replace(/\D/g, ''), 10)),
  );

  return (
    <View style={styles.container}>
      <CustomHeader title="Earning History" showBack showAvatar />
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total (last {MOCK_EARNINGS.length} days)</Text>
        <Text style={styles.summaryValue}>Rs. {totalThisWeek.toLocaleString()}</Text>
        <View style={styles.barRow}>
          {MOCK_EARNINGS.map(item => {
            const amount = parseInt(item.amount.replace(/\D/g, ''), 10);
            const height = (amount / maxAmount) * 60 || 10;
            return (
              <View key={item.id} style={styles.barItem}>
                <View style={[styles.bar, { height }]} />
                <Text style={styles.barLabel}>{item.date}</Text>
              </View>
            );
          })}
        </View>
      </View>
      <FlatList
        data={MOCK_EARNINGS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <CustomCard style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.date}>{item.date}</Text>
              <Text style={styles.amount}>{item.amount}</Text>
            </View>
            <Text style={styles.orders}>{item.orders} orders</Text>
          </CustomCard>
        )}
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
  },
  summaryCard: {
    marginHorizontal: SPACING.padding,
    marginTop: SPACING.padding,
    marginBottom: 8,
    borderRadius: 16,
    padding: 16,
    backgroundColor: COLORS.white,
  },
  summaryLabel: {
    fontSize: 12,
    color: COLORS.text.secondary,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginTop: 4,
    marginBottom: 8,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  barItem: {
    flex: 1,
    alignItems: 'center',
  },
  bar: {
    width: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary + '70',
  },
  barLabel: {
    marginTop: 4,
    fontSize: 10,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  card: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  date: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  amount: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  orders: {
    fontSize: 13,
    color: COLORS.text.secondary,
  },
});

export default EarningHistoryScreen;
