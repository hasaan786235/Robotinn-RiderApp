import React, { useEffect, useState } from 'react';
import { View, Text, Button, StyleSheet, Platform, Alert } from 'react-native';
import { getData, STORAGE_KEYS } from '../../storage/asyncStorage';

const FcmDebugScreen: React.FC = () => {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const t = await getData(STORAGE_KEYS.FCM_TOKEN);
      setToken(t || null);
    })();
  }, []);

  const refresh = async () => {
    const t = await getData(STORAGE_KEYS.FCM_TOKEN);
    setToken(t || null);
    Alert.alert('Refreshed', 'Token refreshed from storage');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>FCM Debug</Text>
      <Text style={styles.label}>Stored FCM Token:</Text>
      <Text selectable style={styles.token}>{token || 'No token stored'}</Text>
      <View style={styles.buttons}>
        <Button title="Refresh token" onPress={refresh} />
      </View>
      <Text style={styles.note}>If token is missing, check logs for initialization errors.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: '600', marginBottom: 12 },
  label: { fontSize: 14, marginTop: 8 },
  token: { marginTop: 8, color: '#333' },
  buttons: { marginTop: 16 },
  note: { marginTop: 20, color: '#666' }
});

export default FcmDebugScreen;
