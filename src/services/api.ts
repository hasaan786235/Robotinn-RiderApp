import { getData, storeData, removeData, STORAGE_KEYS } from '../storage/asyncStorage';

// Use 10.0.2.2 for Android emulator, localhost for iOS simulator
// For physical device, use your computer's actual IP address (e.g., 192.168.1.x)
const BASE_URL = 'http://192.168.1.8:5050/api/v1';
// const BASE_URL = 'https://robot-inn-backend.vercel.app/api/v1';

const getAuthHeaders = async () => {
  const token = await getData(STORAGE_KEYS.AUTH_TOKEN);
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : '',
  };
};

const handleResponse = async (response: Response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
};

// Auth APIs
export const authAPI = {
  register: async (userData: any, files?: any) => {
    if (files && Object.keys(files).length > 0) {
      const formData = new FormData();
      Object.keys(userData).forEach(key => {
        formData.append(key, userData[key]);
      });
      Object.keys(files).forEach(key => {
        if (files[key]) {
          formData.append(key, {
            uri: files[key].uri,
            type: files[key].type || 'image/jpeg',
            name: files[key].fileName || `${key}-${Date.now()}.jpg`
          } as any);
        }
      });

      const response = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        body: formData,
      });
      return handleResponse(response);
    } else {
      const response = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      return handleResponse(response);
    }
  },

  login: async (email: string, password: string) => {
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, app: 'rider' }),
    });
    const data = await handleResponse(response);
    if (data.token) {
      await storeData(STORAGE_KEYS.AUTH_TOKEN, data.token);
      await storeData(STORAGE_KEYS.USER_INFO, data.user);
    }
    return data;
  },

  logout: async () => {
    await removeData(STORAGE_KEYS.AUTH_TOKEN);
    await removeData(STORAGE_KEYS.USER_INFO);
  },

  getMe: async () => {
    const response = await fetch(`${BASE_URL}/auth/me`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },
};

// Orders APIs
export const ordersAPI = {
  getAvailable: async (params: any = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${BASE_URL}/orders/available?${queryString}`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  getMyOrders: async (params: any = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${BASE_URL}/orders/rider-orders?${queryString}`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  getById: async (id: string) => {
    const response = await fetch(`${BASE_URL}/orders/${id}`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  accept: async (id: string) => {
    const response = await fetch(`${BASE_URL}/orders/${id}/accept`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  updateStatus: async (
    id: string,
    status: string,
    notes?: string,
    estimatedDuration?: number
  ) => {
    const response = await fetch(`${BASE_URL}/orders/${id}/status`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        status,
        notes,
        ...(estimatedDuration != null ? { estimatedDuration } : {}),
      }),
    });
    return handleResponse(response);
  },

  updateOrderLocation: async (id: string, lat: number, lng: number) => {
    const response = await fetch(`${BASE_URL}/orders/${id}/location`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ lat, lng }),
    });
    return handleResponse(response);
  },

  submitBill: async (id: string, billData: any) => {
    const response = await fetch(`${BASE_URL}/orders/${id}/bill`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify(billData),
    });
    return handleResponse(response);
  },
};

// Shifts APIs (backend: POST /shifts/toggle, GET /shifts/current, GET /shifts/history)
export const shiftsAPI = {
  toggle: async (isActive: boolean, location?: { lat: number | null; lng: number | null }) => {
    const response = await fetch(`${BASE_URL}/shifts/toggle`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        isActive,
        location: location && (location.lat != null || location.lng != null) ? location : undefined,
      }),
    });
    return handleResponse(response);
  },

  getMyShifts: async (params: any = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${BASE_URL}/shifts/history?${queryString}`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  getCurrent: async () => {
    const response = await fetch(`${BASE_URL}/shifts/current`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },
};

// Notifications APIs
export const notificationsAPI = {
  getAll: async (params: any = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${BASE_URL}/notifications?${queryString}`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  markAsRead: async (id: string) => {
    const response = await fetch(`${BASE_URL}/notifications/${id}/read`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  markAllAsRead: async () => {
    const response = await fetch(`${BASE_URL}/notifications/read-all`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  registerToken: async (token: string, deviceType: string) => {
    const response = await fetch(`${BASE_URL}/notifications/token`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ token, deviceType }),
    });
    return handleResponse(response);
  },
};

// Rider Location APIs
export const locationAPI = {
  updateLocation: async (lat: number, lng: number) => {
    const response = await fetch(`${BASE_URL}/riders/location`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ lat, lng }),
    });
    return handleResponse(response);
  },

  getNearbyOrders: async (lat: number, lng: number, radius: number = 5) => {
    const response = await fetch(`${BASE_URL}/riders/nearby-orders?lat=${lat}&lng=${lng}&radius=${radius}`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },
};

// Users APIs (for profile)
export const usersAPI = {
  updateProfile: async (userData: any) => {
    const response = await fetch(`${BASE_URL}/users/profile`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
      body: JSON.stringify(userData),
    });
    return handleResponse(response);
  },

  getProfile: async () => {
    const response = await fetch(`${BASE_URL}/users/profile`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },
};

// Earnings APIs
export const earningsAPI = {
  getSummary: async () => {
    const response = await fetch(`${BASE_URL}/riders/earnings`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  getHistory: async (params: any = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${BASE_URL}/riders/earnings/history?${queryString}`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },
};

// Areas API
export const areasAPI = {
  getAll: async () => {
    const response = await fetch(`${BASE_URL}/areas`);
    return handleResponse(response);
  },
};

// Chat APIs
export const chatAPI = {
  getConversations: async () => {
    const response = await fetch(`${BASE_URL}/chat/conversations`, {
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
  },

  startConversation: async (participantId: string, orderId?: string) => {
    const response = await fetch(`${BASE_URL}/chat/conversations`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        participantId,
        ...(orderId ? { orderId } : {}),
      }),
    });
    return handleResponse(response);
  },

  getMessages: async (conversationId: string, params: { page?: number; limit?: number } = {}) => {
    const queryString = new URLSearchParams(
      Object.entries(params).reduce((acc, [k, v]) => {
        if (v != null) acc[k] = String(v);
        return acc;
      }, {} as Record<string, string>)
    ).toString();
    const response = await fetch(
      `${BASE_URL}/chat/conversations/${conversationId}/messages?${queryString}`,
      { headers: await getAuthHeaders() }
    );
    return handleResponse(response);
  },

  sendMessage: async (conversationId: string, text: string) => {
    const response = await fetch(`${BASE_URL}/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ text }),
    });
    return handleResponse(response);
  },

  markRead: async (conversationId: string) => {
    const response = await fetch(`${BASE_URL}/chat/conversations/${conversationId}/read`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
    });
    return handleResponse(response);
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
