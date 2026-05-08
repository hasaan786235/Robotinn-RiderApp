import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';
import { useUser } from '../../context/UserContext';

const ShiftHistoryScreen = () => {
  const { shiftHistory } = useUser();

  return (
    <View style={styles.container}>
      <CustomHeader title="Shift History" showBack showAvatar />
      {shiftHistory.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No shifts recorded yet. Start a shift from Dashboard.</Text>
        </View>
      ) : (
        <FlatList
          data={shiftHistory}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <CustomCard style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.date}>{item.date}</Text>
                <Text style={[
                  styles.status,
                  item.status === 'ended' ? styles.completed : styles.ended,
                ]}>
                  {item.status === 'ended' ? 'Completed' : 'Active'}
                </Text>
              </View>
              <Text style={styles.duration}>
                {item.startTime}
                {item.endTime ? ` - ${item.endTime}` : ' (in progress)'}
              </Text>
            </CustomCard>
          )}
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
  listContent: {
    padding: SPACING.padding,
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
  status: {
    fontSize: 13,
    fontWeight: '700',
  },
  completed: {
    color: COLORS.success,
  },
  ended: {
    color: COLORS.warning,
  },
  duration: {
    fontSize: 13,
    color: COLORS.text.secondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.padding,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
});

export default ShiftHistoryScreen;
