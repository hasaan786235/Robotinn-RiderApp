import { getData, storeData, removeData } from '../storage/asyncStorage';
import { LOCATION_SHARING_KEY, ACTIVE_TRACKING_ORDER_KEY } from '../utils/constants';
import { clearWatch, requestLocationPermission, watchRiderPosition } from '../utils/location';
import { locationAPI, ordersAPI } from './api';

let watchId: number | null = null;
let activeOrderId: string | null = null;
let lastSentAt = 0;

const SEND_INTERVAL_MS = 10000;

async function isSharingEnabled(): Promise<boolean> {
  const value = await getData(LOCATION_SHARING_KEY);
  return value !== false;
}

async function pushLocation(lat: number, lng: number) {
  const now = Date.now();
  if (now - lastSentAt < SEND_INTERVAL_MS) {
    return;
  }
  lastSentAt = now;

  try {
    await locationAPI.updateLocation(lat, lng);
    if (activeOrderId) {
      await ordersAPI.updateOrderLocation(activeOrderId, lat, lng);
    }
  } catch (error) {
    console.log('location push failed', error);
  }
}

export async function startLocationTracking(orderId?: string | null) {
  const enabled = await isSharingEnabled();
  if (!enabled) {
    return;
  }

  const granted = await requestLocationPermission();
  if (!granted) {
    return;
  }

  if (orderId) {
    activeOrderId = orderId;
    await storeData(ACTIVE_TRACKING_ORDER_KEY, orderId);
  } else {
    const stored = await getData(ACTIVE_TRACKING_ORDER_KEY);
    activeOrderId = stored ? String(stored) : null;
  }

  if (watchId != null) {
    return;
  }

  watchId = watchRiderPosition(
    ({ lat, lng }) => {
      pushLocation(lat, lng);
    },
    (error) => {
      console.log('location watch error', error);
    }
  );
}

export async function stopLocationTracking(clearOrder = true) {
  if (watchId != null) {
    clearWatch(watchId);
    watchId = null;
  }
  lastSentAt = 0;
  if (clearOrder) {
    activeOrderId = null;
    await removeData(ACTIVE_TRACKING_ORDER_KEY);
  }
}

export async function setLocationSharingEnabled(enabled: boolean) {
  await storeData(LOCATION_SHARING_KEY, enabled);
  if (!enabled) {
    await stopLocationTracking(true);
    return;
  }
  const granted = await requestLocationPermission();
  if (!granted) {
    await storeData(LOCATION_SHARING_KEY, false);
    return false;
  }
  await startLocationTracking(activeOrderId);
  return true;
}

export async function getLocationSharingEnabled(): Promise<boolean> {
  const value = await getData(LOCATION_SHARING_KEY);
  return value !== false;
}

export function shouldTrackOrderStatus(status: string): boolean {
  return ['accepted', 'processing', 'picked'].includes(status);
}
