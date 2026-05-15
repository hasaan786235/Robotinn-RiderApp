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
import { shiftsAPI } from '../../services/api';

type ShiftRow = {
  id: string;
  shiftId: string;
  date: string;
  startedAt: string;
  endedAt?: string;
  duration: number;
  durationFormatted: string;
  ordersCompleted: number;
  earnings: number;
};

const ShiftHistoryScreen = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [summary, setSummary] = useState({
    totalShifts: 0,
    totalDuration: 0,
    totalOrders: 0,
    totalEarnings: 0,
  });

  const loadShifts = useCallback(async () => {
    try {
      const res = await shiftsAPI.getMyShifts({ limit: 50 });
      if (res.success) {
        setShifts(res.data || []);
        if (res.summary) {
          setSummary({
            totalShifts: res.summary.totalShifts ?? 0,
            totalDuration: res.summary.totalDuration ?? 0,
            totalOrders: res.summary.totalOrders ?? 0,
            totalEarnings: res.summary.totalEarnings ?? 0,
          });
        }
      }
    } catch (e) {
      console.log('shift history', e);
      setShifts([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadShifts().finally(() => setLoading(false));
    }, [loadShifts])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadShifts();
    setRefreshing(false);
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString([], {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const formatDuration = (mins: number, formatted?: string) => {
    if (formatted) return formatted;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <CustomHeader title="Shift History" showBack showAvatar />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CustomHeader title="Shift History" showBack showAvatar />
      {shifts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No completed shifts yet. Start and end a shift from the Dashboard.
          </Text>
        </View>
      ) : (
        <FlatList
          data={shifts}
          keyExtractor={item => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListHeaderComponent={
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>All-time summary</Text>
              <View style={styles.summaryGrid}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>{summary.totalShifts}</Text>
                  <Text style={styles.summaryLabel}>Shifts</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>{summary.totalOrders}</Text>
                  <Text style={styles.summaryLabel}>Orders</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>
                    Rs. {Math.round(summary.totalEarnings).toLocaleString()}
                  </Text>
                  <Text style={styles.summaryLabel}>Earned</Text>
                </View>
              </View>
            </View>
          }
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <CustomCard style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.date}>{formatDate(item.date || item.startedAt)}</Text>
                <Text style={styles.shiftId}>{item.shiftId}</Text>
              </View>
              <Text style={styles.duration}>
                {formatTime(item.startedAt)}
                {item.endedAt ? ` – ${formatTime(item.endedAt)}` : ''}
                {' · '}
                {formatDuration(item.duration, item.durationFormatted)}
              </Text>
              <View style={styles.statsRow}>
                <Text style={styles.stat}>{item.ordersCompleted} orders</Text>
                <Text style={styles.earn}>Rs. {Math.round(item.earnings).toLocaleString()}</Text>
              </View>
            </CustomCard>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: SPACING.padding, paddingBottom: 24 },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 12,
  },
  summaryGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryValue: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  summaryLabel: { fontSize: 11, color: COLORS.text.secondary, marginTop: 4 },
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  date: { fontSize: 15, fontWeight: '700', color: COLORS.text.primary },
  shiftId: { fontSize: 12, color: COLORS.text.secondary, fontWeight: '600' },
  duration: { fontSize: 13, color: COLORS.text.secondary, marginBottom: 8 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { fontSize: 13, color: COLORS.text.secondary },
  earn: { fontSize: 14, fontWeight: '700', color: COLORS.success },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.padding,
  },
  emptyText: { fontSize: 14, color: COLORS.text.secondary, textAlign: 'center' },
});

export default ShiftHistoryScreen;
