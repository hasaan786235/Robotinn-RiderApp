import { Platform, PermissionsAndroid, Linking, Alert } from 'react-native';
import Geolocation from 'react-native-geolocation-service';

export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    const fine = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
    const coarse = PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION;

    const hasFine = await PermissionsAndroid.check(fine);
    const hasCoarse = await PermissionsAndroid.check(coarse);
    if (hasFine || hasCoarse) {
      return true;
    }

    const result = await PermissionsAndroid.requestMultiple([fine, coarse]);
    return (
      result[fine] === PermissionsAndroid.RESULTS.GRANTED ||
      result[coarse] === PermissionsAndroid.RESULTS.GRANTED
    );
  }

  if (Platform.OS === 'ios') {
    const status = await Geolocation.requestAuthorization('whenInUse');
    return status === 'granted' || status === 'authorized' || status === 'whenInUse';
  }

  return true;
}

export function watchRiderPosition(
  onPosition: (coords: { lat: number; lng: number }) => void,
  onError?: (error: unknown) => void
): number {
  return Geolocation.watchPosition(
    (position) => {
      onPosition({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
    },
    (error) => {
      onError?.(error);
    },
    {
      enableHighAccuracy: true,
      distanceFilter: 15,
      interval: 10000,
      fastestInterval: 5000,
      showsBackgroundLocationIndicator: true,
    }
  );
}

export function clearWatch(watchId: number) {
  Geolocation.clearWatch(watchId);
}

export function showLocationPermissionAlert() {
  Alert.alert(
    'Location required',
    'Turn on location access so customers can track your delivery in real time.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Open Settings', onPress: () => Linking.openSettings().catch(() => {}) },
    ]
  );
}
