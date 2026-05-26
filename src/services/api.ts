import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import storage from '@react-native-firebase/storage';
import { getData, storeData, removeData, STORAGE_KEYS } from '../storage/asyncStorage';

// Native Firebase SDK drop-in replacement for Rider App custom API
// Written in TypeScript to support existing imports flawlessly!

// Auth APIs
export const authAPI = {
  register: async (userData: any, files?: any) => {
    const { email, password, name, phone, vehicleType, vehicleNumber, area, photoNumber, registrationNumber } = userData;
    const userCredential = await auth().createUserWithEmailAndPassword(email, password);
    const firebaseUser = userCredential.user;

    // Handle document image uploads if present
    let licenseUrl = '';
    let registrationUrl = '';
    let bikePhotoUrl = '';
    let selfieUrl = '';

    if (files) {
      try {
        if (files.drivingLicensePhoto?.uri) {
          const ref = storage().ref().child(`documents/${firebaseUser.uid}-license.jpg`);
          await ref.putFile(files.drivingLicensePhoto.uri);
          licenseUrl = await ref.getDownloadURL();
        }
        if (files.registrationPhoto?.uri) {
          const ref = storage().ref().child(`documents/${firebaseUser.uid}-registration.jpg`);
          await ref.putFile(files.registrationPhoto.uri);
          registrationUrl = await ref.getDownloadURL();
        }
        if (files.bikePhoto?.uri) {
          const ref = storage().ref().child(`documents/${firebaseUser.uid}-bike.jpg`);
          await ref.putFile(files.bikePhoto.uri);
          bikePhotoUrl = await ref.getDownloadURL();
        }
        if (files.selfie?.uri) {
          const ref = storage().ref().child(`documents/${firebaseUser.uid}-selfie.jpg`);
          await ref.putFile(files.selfie.uri);
          selfieUrl = await ref.getDownloadURL();
        }
      } catch (uploadError) {
        console.error('Error uploading rider files:', uploadError);
      }
    }

    const profile = {
      id: firebaseUser.uid,
      uid: firebaseUser.uid,
      email,
      name: name || 'Rider',
      phone: phone || '',
      vehicleType: vehicleType || '',
      vehicleNumber: vehicleNumber || '',
      licenseImage: licenseUrl,
      registrationImage: registrationUrl,
      bikePhoto: bikePhotoUrl,
      selfie: selfieUrl,
      photoNumber: photoNumber || '',
      registrationNumber: registrationNumber || '',
      area: area || '',
      type: 'rider',
      status: 'pending', // Pending Admin approval
      createdAt: new Date().toISOString()
    };

    await firestore().collection('users').doc(firebaseUser.uid).set(profile);

    // Create an admin notification for the new rider signup
    await firestore().collection('notifications').add({
      recipient: 'admin',
      title: 'New Rider Registered',
      message: `${name || 'A new rider'} has registered and is pending approval.`,
      type: 'rider',
      read: false,
      createdAt: new Date().toISOString(),
      data: { riderId: firebaseUser.uid }
    });

    await Promise.all([
      storeData(STORAGE_KEYS.AUTH_TOKEN, firebaseUser.uid),
      storeData(STORAGE_KEYS.USER_INFO, profile)
    ]);

    return { success: true, user: profile, token: firebaseUser.uid };
  },

  login: async (email: string, password: string) => {
    const userCredential = await auth().signInWithEmailAndPassword(email, password);
    const firebaseUser = userCredential.user;

    const userSnap = await firestore().collection('users').doc(firebaseUser.uid).get();

    if (!userSnap.exists) {
      const defaultProfile = {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        email: firebaseUser.email || email,
        name: 'Rider',
        phone: '',
        vehicleType: '',
        vehicleNumber: '',
        type: 'rider',
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      await firestore().collection('users').doc(firebaseUser.uid).set(defaultProfile);
      
      await Promise.all([
        storeData(STORAGE_KEYS.AUTH_TOKEN, firebaseUser.uid),
        storeData(STORAGE_KEYS.USER_INFO, defaultProfile)
      ]);
      return { success: true, token: firebaseUser.uid, user: defaultProfile };
    }

    const profile = userSnap.data();
    if (profile?.type !== 'rider') {
      await auth().signOut();
      throw new Error('Access Denied: Only riders can log into this app.');
    }

    await Promise.all([
      storeData(STORAGE_KEYS.AUTH_TOKEN, firebaseUser.uid),
      storeData(STORAGE_KEYS.USER_INFO, profile)
    ]);

    return { success: true, token: firebaseUser.uid, user: profile };
  },

  logout: async () => {
    await auth().signOut();
    await Promise.all([
      removeData(STORAGE_KEYS.AUTH_TOKEN),
      removeData(STORAGE_KEYS.USER_INFO)
    ]);
  },

  getMe: async () => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Not logged in');

    const userSnap = await firestore().collection('users').doc(firebaseUser.uid).get();
    return { success: true, user: userSnap.data() };
  },
};

// Orders APIs
export const ordersAPI = {
  getAvailable: async (params: any = {}) => {
    const ordersSnap = await firestore()
      .collection('orders')
      .where('status', '==', 'pending')
      .get();

    const data: any[] = [];
    ordersSnap.forEach(doc => {
      data.push({ id: doc.id, ...doc.data() });
    });
    return { success: true, data };
  },

  getMyOrders: async (params: any = {}) => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const ordersSnap = await firestore()
      .collection('orders')
      .where('rider.id', '==', firebaseUser.uid)
      .get();

    const data: any[] = [];
    ordersSnap.forEach(doc => {
      data.push({ id: doc.id, ...doc.data() });
    });
    
    // Filter active vs historical order based on status parameter if passed
    if (params.status === 'active') {
      const activeData = data.filter(o => ['accepted', 'preparing', 'picked'].includes(o.status));
      return { success: true, data: activeData };
    }
    
    return { success: true, data };
  },

  getById: async (id: string) => {
    const orderSnap = await firestore().collection('orders').doc(id).get();
    if (!orderSnap.exists) throw new Error('Order not found');
    return { success: true, data: { id: orderSnap.id, ...orderSnap.data() } };
  },

  accept: async (id: string) => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const riderSnap = await firestore().collection('users').doc(firebaseUser.uid).get();
    const riderData = riderSnap.data();

    const riderInfo = {
      id: firebaseUser.uid,
      name: riderData?.name || 'Rider',
      phone: riderData?.phone || ''
    };

    await firestore().collection('orders').doc(id).update({
      status: 'accepted',
      rider: riderInfo,
      updatedAt: new Date().toISOString()
    });

    try {
      // Create a customer notification for order acceptance
      const orderSnap = await firestore().collection('orders').doc(id).get();
      const order = orderSnap.data();
      if (order && order.customer?.id) {
        await firestore().collection('notifications').add({
          userId: order.customer.id,
          title: 'Order Accepted',
          message: `Rider ${riderInfo.name} has accepted your order ${order.orderId}.`,
          type: 'order',
          read: false,
          createdAt: new Date().toISOString(),
          data: { orderId: id }
        });
      }
    } catch (notifErr) {
      console.error('Error writing accept notification:', notifErr);
    }

    const updatedSnap = await firestore().collection('orders').doc(id).get();
    return { success: true, data: { id: updatedSnap.id, ...updatedSnap.data() } };
  },

  updateStatus: async (
    id: string,
    status: string,
    notes?: string,
    estimatedDuration?: number
  ) => {
    await firestore().collection('orders').doc(id).update({
      status,
      notes: notes || '',
      estimatedDuration: estimatedDuration || null,
      updatedAt: new Date().toISOString()
    });

    try {
      // Create a customer notification for order status updates
      const orderSnap = await firestore().collection('orders').doc(id).get();
      const order = orderSnap.data();
      if (order && order.customer?.id) {
        await firestore().collection('notifications').add({
          userId: order.customer.id,
          title: `Order Update: ${status}`,
          message: `Your order ${order.orderId} status has changed to: ${status}.`,
          type: 'order',
          read: false,
          createdAt: new Date().toISOString(),
          data: { orderId: id }
        });
      }
    } catch (notifErr) {
      console.error('Error writing updateStatus notification:', notifErr);
    }

    const updatedSnap = await firestore().collection('orders').doc(id).get();
    return { success: true, data: { id: updatedSnap.id, ...updatedSnap.data() } };
  },

  updateOrderLocation: async (id: string, lat: number, lng: number) => {
    await firestore().collection('orders').doc(id).update({
      riderLocation: new firestore.GeoPoint(lat, lng),
      updatedAt: new Date().toISOString()
    });
    return { success: true };
  },

  submitBill: async (id: string, billData: any) => {
    const bill = {
      ...billData,
      status: 'submitted',
      submittedAt: new Date().toISOString()
    };
    await firestore().collection('orders').doc(id).update({
      bill,
      updatedAt: new Date().toISOString()
    });

    try {
      // Create an admin notification for the submitted bill
      const orderSnap = await firestore().collection('orders').doc(id).get();
      const orderData = orderSnap.data();
      const orderId = orderData?.orderId || id;
      const riderName = orderData?.rider?.name || 'Rider';

      await firestore().collection('notifications').add({
        recipient: 'admin',
        title: 'New Bill Submitted',
        message: `Rider ${riderName} submitted a bill for Order ${orderId}.`,
        type: 'bill',
        read: false,
        createdAt: new Date().toISOString(),
        data: { orderId: id }
      });
    } catch (notifErr) {
      console.error('Error writing bill notification to Firestore:', notifErr);
    }

    return { success: true };
  },
};

// Shifts APIs
export const shiftsAPI = {
  toggle: async (isActive: boolean, location?: { lat: number | null; lng: number | null }) => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const shiftId = `SHF-${Date.now()}`;
    if (isActive) {
      const newShift = {
        id: shiftId,
        riderId: firebaseUser.uid,
        startTime: new Date().toISOString(),
        endTime: null,
        active: true,
        startLocation: location?.lat && location?.lng ? new firestore.GeoPoint(location.lat, location.lng) : null
      };
      await firestore().collection('shifts').doc(shiftId).set(newShift);
      return { success: true, data: newShift };
    } else {
      const activeSnap = await firestore()
        .collection('shifts')
        .where('riderId', '==', firebaseUser.uid)
        .where('active', '==', true)
        .get();

      const batch = firestore().batch();
      activeSnap.forEach(doc => {
        batch.update(doc.ref, {
          active: false,
          endTime: new Date().toISOString(),
          endLocation: location?.lat && location?.lng ? new firestore.GeoPoint(location.lat, location.lng) : null
        });
      });
      await batch.commit();
      return { success: true };
    }
  },

  getMyShifts: async (params: any = {}) => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const snap = await firestore()
      .collection('shifts')
      .where('riderId', '==', firebaseUser.uid)
      .get();

    const data: any[] = [];
    snap.forEach(doc => {
      data.push({ id: doc.id, ...doc.data() });
    });
    return { success: true, data };
  },

  getCurrent: async () => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const snap = await firestore()
      .collection('shifts')
      .where('riderId', '==', firebaseUser.uid)
      .where('active', '==', true)
      .limit(1)
      .get();

    if (snap.empty) {
      return { success: true, data: null };
    }

    const doc = snap.docs[0];
    return { success: true, data: { id: doc.id, ...doc.data() } };
  },
};

// Notifications APIs
export const notificationsAPI = {
  getAll: async (params: any = {}) => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const snap = await firestore()
      .collection('notifications')
      .where('userId', '==', firebaseUser.uid)
      .get();

    const data: any[] = [];
    snap.forEach(doc => {
      data.push({ id: doc.id, ...doc.data() });
    });
    return { success: true, data };
  },

  markAsRead: async (id: string) => {
    await firestore().collection('notifications').doc(id).update({ read: true });
    return { success: true };
  },

  markAllAsRead: async () => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const snap = await firestore()
      .collection('notifications')
      .where('userId', '==', firebaseUser.uid)
      .get();

    const batch = firestore().batch();
    snap.forEach(doc => {
      batch.update(doc.ref, { read: true });
    });
    await batch.commit();
    return { success: true };
  },

  registerToken: async (token: string, deviceType: string) => {
    const firebaseUser = auth().currentUser;
    if (firebaseUser) {
      await firestore().collection('users').doc(firebaseUser.uid).update({
        fcmToken: token,
        deviceType
      });
    }
    return { success: true };
  },
};

// Rider Location APIs
export const locationAPI = {
  updateLocation: async (lat: number, lng: number) => {
    const firebaseUser = auth().currentUser;
    if (firebaseUser) {
      await firestore().collection('users').doc(firebaseUser.uid).update({
        currentLocation: new firestore.GeoPoint(lat, lng),
        lastLocationUpdate: new Date().toISOString()
      });
    }
    return { success: true };
  },

  getNearbyOrders: async (lat: number, lng: number, radius: number = 5) => {
    // Basic fallback - returns all available orders in test/free model
    return ordersAPI.getAvailable();
  },
};

// Users APIs (for profile)
export const usersAPI = {
  updateProfile: async (userData: any) => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    await firestore().collection('users').doc(firebaseUser.uid).update(userData);
    const updatedSnap = await firestore().collection('users').doc(firebaseUser.uid).get();
    return { success: true, data: updatedSnap.data() };
  },

  getProfile: async () => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const docSnap = await firestore().collection('users').doc(firebaseUser.uid).get();
    return { success: true, data: docSnap.data() };
  },
};

// Earnings APIs
export const earningsAPI = {
  getSummary: async () => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const ordersSnap = await firestore()
      .collection('orders')
      .where('rider.id', '==', firebaseUser.uid)
      .where('status', '==', 'delivered')
      .get();

    let totalEarnings = 0;
    ordersSnap.forEach(doc => {
      const order = doc.data();
      // Derive earnings from order bill or mock flat rate
      totalEarnings += (order.bill?.shippingFee || 150);
    });

    return {
      success: true,
      data: {
        totalEarnings,
        ordersCount: ordersSnap.size,
        balance: totalEarnings
      }
    };
  },

  getHistory: async (params: any = {}) => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const ordersSnap = await firestore()
      .collection('orders')
      .where('rider.id', '==', firebaseUser.uid)
      .where('status', '==', 'delivered')
      .get();

    const data: any[] = [];
    ordersSnap.forEach(doc => {
      const order = doc.data();
      data.push({
        id: doc.id,
        orderId: order.orderId,
        amount: order.bill?.shippingFee || 150,
        date: order.updatedAt || order.createdAt
      });
    });
    return { success: true, data };
  },
};

// Areas API
export const areasAPI = {
  getAll: async () => {
    const snap = await firestore().collection('areas').get();
    const data: any[] = [];
    snap.forEach(doc => {
      data.push({ id: doc.id, ...doc.data() });
    });
    return { success: true, data };
  },
};

// Chat APIs
export const chatAPI = {
  getConversations: async () => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const snap = await firestore()
      .collection('conversations')
      .where('participants', 'array-contains', firebaseUser.uid)
      .get();

    const data: any[] = [];
    snap.forEach(doc => {
      data.push({ id: doc.id, ...doc.data() });
    });
    return { success: true, data };
  },

  startConversation: async (participantId: string, orderId?: string) => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const existingSnap = await firestore()
      .collection('conversations')
      .where('participants', 'array-contains', firebaseUser.uid)
      .get();

    let conversation = null;
    existingSnap.forEach(doc => {
      const data = doc.data();
      if (data.participants.includes(participantId)) {
        conversation = { id: doc.id, ...data };
      }
    });

    if (conversation) {
      return { success: true, data: conversation };
    }

    const newConv = {
      participants: [firebaseUser.uid, participantId],
      orderId: orderId || null,
      createdAt: new Date().toISOString(),
      lastMessage: null
    };

    const docRef = await firestore().collection('conversations').add(newConv);
    return { success: true, data: { id: docRef.id, ...newConv } };
  },

  getMessages: async (conversationId: string, params: { page?: number; limit?: number } = {}) => {
    const snap = await firestore()
      .collection('conversations')
      .doc(conversationId)
      .collection('messages')
      .orderBy('createdAt', 'asc')
      .get();

    const data: any[] = [];
    snap.forEach(doc => {
      data.push({ id: doc.id, ...doc.data() });
    });
    return { success: true, data };
  },

  sendMessage: async (conversationId: string, text: string) => {
    const firebaseUser = auth().currentUser;
    if (!firebaseUser) throw new Error('Authentication required');

    const newMessage = {
      senderId: firebaseUser.uid,
      text,
      createdAt: new Date().toISOString()
    };

    const docRef = await firestore()
      .collection('conversations')
      .doc(conversationId)
      .collection('messages')
      .add(newMessage);

    await firestore().collection('conversations').doc(conversationId).update({
      lastMessage: {
        text,
        senderId: firebaseUser.uid,
        createdAt: new Date().toISOString()
      }
    });

    return { success: true, data: { id: docRef.id, ...newMessage } };
  },

  markRead: async (conversationId: string) => {
    return { success: true };
  },

  subscribeMessages: (conversationId: string, callback: (messages: any[]) => void) => {
    return firestore()
      .collection('conversations')
      .doc(conversationId)
      .collection('messages')
      .orderBy('createdAt', 'asc')
      .onSnapshot(snap => {
        if (!snap) return;
        const messages: any[] = [];
        snap.forEach(doc => {
          messages.push({ id: doc.id, ...doc.data() });
        });
        callback(messages);
      }, err => {
        console.error('Error listening to messages:', err);
      });
  },
};

/** Start or reuse a conversation and optionally send the first message (e.g. order accepted). */
export async function openCustomerChat(options: {
  customerId: string;
  orderCode?: string;
  autoMessage?: string;
}): Promise<string> {
  const res = await chatAPI.startConversation(options.customerId, options.orderCode);
  const conversationId = res.data?.id;
  if (!conversationId) {
    throw new Error('Could not open conversation');
  }
  if (options.autoMessage?.trim()) {
    await chatAPI.sendMessage(conversationId, options.autoMessage.trim());
  }
  return conversationId;
}

export default {
  auth: authAPI,
  orders: ordersAPI,
  shifts: shiftsAPI,
  notifications: notificationsAPI,
  location: locationAPI,
  users: usersAPI,
  earnings: earningsAPI,
  areas: areasAPI,
  chat: chatAPI,
};
