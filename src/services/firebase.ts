import app from '@react-native-firebase/app';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { Alert, PermissionsAndroid, Platform } from 'react-native';
import { notificationsAPI } from './api';
import { storeData, STORAGE_KEYS } from '../storage/asyncStorage';
import { navigationRef } from '../navigation/RootNavigation';

let isFirebaseInitialized = false;
let foregroundMessageListener: (() => void) | null = null;
let notificationOpenedListener: (() => void) | null = null;
let tokenRefreshUnsubscribe: (() => void) | null = null;

const debugAlert = (title: string, message: string) => {
  console.log(`[Firebase Debug] ${title}:`, message);
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    Alert.alert(title, typeof message === 'string' ? message : JSON.stringify(message));
  }
};

// Helper to support different import shapes for messaging module
const getMessaging = (): any => {
  try {
    if (typeof messaging === 'function') return messaging();
    if (messaging && typeof (messaging as any).default === 'function') return (messaging as any).default();
    if (messaging && typeof (messaging as any).messaging === 'function') return (messaging as any).messaging();
    return messaging;
  } catch (err) {
    console.error('Error resolving messaging instance:', err);
    return messaging;
  }
};

// Create Android notification channel using Notifee
const ensureNotificationChannel = async () => {
  try {
    const channelId = await notifee.createChannel({
      id: 'default',
      name: 'Default Channel',
      importance: AndroidImportance.HIGH,
    });
    console.log('Notification channel ensured:', channelId);
  } catch (err: any) {
    console.warn('Notifee failed to create channel:', err?.message || err);
  }
};

const registerFCMToken = async (token: string) => {
  try {
    // persist token locally for debugging and manual testing
    await storeData(STORAGE_KEYS.FCM_TOKEN || '@fcm_token', token);
    const response = await notificationsAPI.registerToken(token, 'android');
    console.log('FCM token registered:', response);
    return response?.success === true;
  } catch (error) {
    console.error('Failed to register FCM token:', error);
    debugAlert('FCM token registration failed', error?.message || String(error));
    return false;
  }
};

export const initializeFirebaseMessaging = async () => {
  try {
    if (isFirebaseInitialized) {
      console.log('Firebase Messaging already initialized');
      return;
    }

    // Support different module interop shapes for @react-native-firebase/app
    let firebaseApp: any = null;
    try {
      if (typeof app === 'function') {
        firebaseApp = app();
      } else if (app && typeof (app as any).default === 'function') {
        firebaseApp = (app as any).default();
      } else if (app && typeof (app as any).app === 'function') {
        firebaseApp = (app as any).app();
      } else {
        // If import already resolved to the app instance/object, use it directly
        firebaseApp = app as any;
      }
    } catch (err) {
      console.error('Error calling firebase app initializer:', err);
      debugAlert('Firebase init error', String(err));
      throw err;
    }

    console.log('Firebase app instance:', firebaseApp?.name || 'no app');
    console.log('Firebase app options:', firebaseApp?.options || 'no options');
    if (!firebaseApp || firebaseApp.name !== '[DEFAULT]') {
      const msg = 'Firebase default app is not initialized. Check native Firebase configuration and google-services files.';
      debugAlert('Firebase init error', msg);
      throw new Error(msg);
    }

    // Ensure notification channel exists (Android 8+). This uses Notifee if installed.
    await ensureNotificationChannel();

    // On Android 13+ explicitly request POST_NOTIFICATIONS permission
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      try {
        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          console.log('POST_NOTIFICATIONS permission not granted');
          debugAlert('Notifications disabled', 'Notification permission not granted on Android.');
          return;
        }
      } catch (permErr) {
        console.error('Error requesting POST_NOTIFICATIONS permission:', permErr);
      }
    }

    const authStatus = await getMessaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    console.log('Notification permission status:', authStatus, 'Enabled:', enabled);

    if (!enabled) {
      console.log('Notification permissions not granted');
      debugAlert('Notifications disabled', 'Notification permissions not granted. Please enable notifications in the device settings.');
      return;
    }

    const token = await getMessaging().getToken();
    console.log('FCM Token obtained:', token || 'null');
    if (token) {
      await registerFCMToken(token);
    }

    tokenRefreshUnsubscribe = getMessaging().onTokenRefresh(async (newToken) => {
      console.log('FCM Token refreshed:', newToken?.substring(0, 20) + '...');
      await registerFCMToken(newToken);
    });

    setupForegroundMessageHandler();
    setupNotificationOpenedHandler();

    isFirebaseInitialized = true;
  } catch (error) {
    console.error('Failed to initialize Firebase Messaging:', error?.message || error, error?.code);
    debugAlert('Firebase initialization failed', error?.message || String(error));
  }
};

const setupForegroundMessageHandler = () => {
  if (foregroundMessageListener) {
    foregroundMessageListener();
    foregroundMessageListener = null;
  }

  foregroundMessageListener = getMessaging().onMessage(async (remoteMessage) => {
    console.log('Foreground message received:', remoteMessage?.notification?.title);

    const title = remoteMessage?.notification?.title || remoteMessage?.data?.title || 'New Notification';
    const body = remoteMessage?.notification?.body || remoteMessage?.data?.body || 'You have a new message';

    try {
      await notifee.displayNotification({
        title,
        body,
        android: {
          channelId: 'default',
          smallIcon: 'ic_launcher',
          pressAction: { id: 'default' },
        },
        data: remoteMessage?.data || {},
      });
    } catch (err) {
      console.warn('Failed to display notification via Notifee:', err);
      // Fallback to alert in dev
      Alert.alert(title, body, [
        { text: 'Open', onPress: () => handleNotificationPress(remoteMessage?.data) },
        { text: 'OK', style: 'cancel' },
      ]);
    }
  });
};

const setupNotificationOpenedHandler = () => {
  if (notificationOpenedListener) {
    notificationOpenedListener();
    notificationOpenedListener = null;
  }

  getMessaging()
    .getInitialNotification()
    .then((remoteMessage) => {
      if (remoteMessage) {
        console.log('App opened from notification:', remoteMessage?.notification?.title);
        handleNotificationPress(remoteMessage.data);
      }
    })
    .catch((error) => {
      console.error('Error getting initial notification:', error);
    });

  notificationOpenedListener = getMessaging().onNotificationOpenedApp((remoteMessage) => {
    console.log('Notification opened app:', remoteMessage?.notification?.title);
    if (remoteMessage) {
      handleNotificationPress(remoteMessage.data);
    }
  });
};

export const handleNotificationPress = (data?: { [key: string]: any }) => {
  if (!data) return;
  console.log('Handling notification press with data:', data);

  if (navigationRef.isReady()) {
    if (data.type === 'order' && data.orderId) {
      navigationRef.navigate('Main', {
        screen: 'OrdersTab',
        params: { screen: 'Orders' },
      });
      return;
    }

    if (data.type === 'chat' && data.conversationId) {
      navigationRef.navigate('Main', {
        screen: 'MessagesTab',
        params: { screen: 'Inbox', params: { conversationId: data.conversationId } },
      });
      return;
    }

    navigationRef.navigate('Main', {
      screen: 'ProfileTab',
      params: { screen: 'Notifications' },
    });
  }
};

export const cleanupFirebaseMessaging = () => {
  if (foregroundMessageListener) {
    foregroundMessageListener();
    foregroundMessageListener = null;
  }

  if (notificationOpenedListener) {
    notificationOpenedListener();
    notificationOpenedListener = null;
  }

  if (tokenRefreshUnsubscribe) {
    tokenRefreshUnsubscribe();
    tokenRefreshUnsubscribe = null;
  }
};

const setupBackgroundMessageHandler = () => {
  try {
    getMessaging().setBackgroundMessageHandler(async (remoteMessage) => {
      console.log('Background message handled:', remoteMessage?.notification?.title || remoteMessage?.data?.title);
      return Promise.resolve();
    });
  } catch (error) {
    console.error('Error setting background message handler:', error);
  }
};

setupBackgroundMessageHandler();
