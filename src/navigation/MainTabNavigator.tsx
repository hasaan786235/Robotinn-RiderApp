import React, { useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DashboardScreen from '../screens/main/DashboardScreen';
import OrdersScreen from '../screens/main/OrdersScreen';
import MessagesScreen from '../screens/main/MessagesScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import EarningHistoryScreen from '../screens/main/EarningHistoryScreen';
import ShiftHistoryScreen from '../screens/main/ShiftHistoryScreen';
import NotificationsScreen from '../screens/main/NotificationsScreen';
import SettingsScreen from '../screens/main/SettingsScreen';
import SupportScreen from '../screens/main/SupportScreen';
import ProfileEdit from '../screens/main/ProfileEdit';
import OrderDetailsScreen from '../screens/main/OrderDetailsScreen';
import SubmitBillScreen from '../screens/main/SubmitBillScreen';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '../theme';
import type { Order } from '../services/mockData';

export type MainTabParamList = {
  DashboardTab: undefined;
  OrdersTab: undefined;
  MessagesTab: undefined;
  ProfileTab: undefined;
};

export type DashboardStackParamList = {
  Dashboard: undefined;
};

export type OrdersStackParamList = {
  Orders: undefined;
  OrderDetails: { order: Order };
  SubmitBill: { orderId: string; orderCode: string; suggestedProductTotal: number };
};

export type MessagesStackParamList = {
  Inbox: {
    customerId?: string;
    customerName?: string;
    orderCode?: string;
    conversationId?: string;
    autoMessage?: string;
  } | undefined;
};

export type ProfileStackParamList = {
  Profile: undefined;
  EarningHistory: undefined;
  ShiftHistory: undefined;
  Notifications: undefined;
  EditProfile: undefined;
  Settings: undefined;
  Support: undefined;
  ProfileEdit: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const DashboardStack = createStackNavigator<DashboardStackParamList>();
const OrdersStack = createStackNavigator<OrdersStackParamList>();
const MessagesStack = createStackNavigator<MessagesStackParamList>();
const ProfileStack = createStackNavigator<ProfileStackParamList>();

const DashboardStackNavigator = () => (
  <DashboardStack.Navigator screenOptions={{ headerShown: false }}>
    <DashboardStack.Screen name="Dashboard" component={DashboardScreen} />
  </DashboardStack.Navigator>
);

/** Reset orders stack to list when user leaves the Orders tab (fixes stuck Order Details). */
const OrdersStackNavigator = () => {
  const navigation = useNavigation();

  useEffect(() => {
    const tabNavigation = navigation.getParent();
    if (!tabNavigation) return;

    const unsubscribe = tabNavigation.addListener('blur', () => {
      const stackState = navigation.getState();
      if (stackState.index > 0) {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Orders' }],
          })
        );
      }
    });

    return unsubscribe;
  }, [navigation]);

  return (
    <OrdersStack.Navigator screenOptions={{ headerShown: false }}>
      <OrdersStack.Screen name="Orders" component={OrdersScreen} />
      <OrdersStack.Screen name="OrderDetails" component={OrderDetailsScreen} />
      <OrdersStack.Screen name="SubmitBill" component={SubmitBillScreen} />
    </OrdersStack.Navigator>
  );
};

const MessagesStackNavigator = () => (
  <MessagesStack.Navigator screenOptions={{ headerShown: false }}>
    <MessagesStack.Screen name="Inbox" component={MessagesScreen} />
  </MessagesStack.Navigator>
);

const ProfileStackNavigator = () => (
  <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
    <ProfileStack.Screen name="Profile" component={ProfileScreen} />
    <ProfileStack.Screen name="EarningHistory" component={EarningHistoryScreen} />
    <ProfileStack.Screen name="ShiftHistory" component={ShiftHistoryScreen} />
    <ProfileStack.Screen name="Notifications" component={NotificationsScreen} />
    <ProfileStack.Screen name="Settings" component={SettingsScreen} />
    <ProfileStack.Screen name="Support" component={SupportScreen} />
    <ProfileStack.Screen name="ProfileEdit" component={ProfileEdit} />
  </ProfileStack.Navigator>
);

const inboxClearParams = {
  customerId: undefined,
  customerName: undefined,
  orderCode: undefined,
  conversationId: undefined,
  autoMessage: undefined,
};

/**
 * Tab.Screen listeners receive the tab navigator's navigation object.
 * Nested screens must be reached via TabName → screen (e.g. MessagesTab → Inbox).
 */
function navigateToTabRoot(
  navigation: { getParent?: () => { navigate: (name: string, params?: object) => void } | undefined; navigate: (name: string, params?: object) => void; dispatch: (action: unknown) => void; getState: () => { index?: number; routeNames?: string[] } },
  tabName: keyof MainTabParamList,
  screenName: string,
  params?: object
) {
  const parent = navigation.getParent?.();

  // Listener is on the nested stack (inside tab) — reset stack directly
  if (navigation.getState()?.routeNames?.includes(screenName)) {
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName, ...(params ? { params } : {}) }],
      })
    );
    return;
  }

  // Listener is on the tab navigator — navigate into nested screen
  const tabNav = parent ?? navigation;
  tabNav.navigate(tabName, {
    screen: screenName,
    ...(params ? { params } : {}),
  });
}

/** Pop Orders stack to list when leaving tab or re-tapping Orders while on details. */
function ordersTabListeners() {
  return ({
    navigation,
  }: {
    navigation: { getState: () => { index: number; routes: Array<{ name: string; state?: { index: number } }> }; dispatch: (action: unknown) => void };
  }) => {
    const resetOrdersNestedStack = () => {
      const state = navigation.getState();
      const ordersRoute = state.routes.find(r => r.name === 'OrdersTab');
      if (!ordersRoute?.state || ordersRoute.state.index === 0) return;

      navigation.dispatch(
        CommonActions.reset({
          ...state,
          routes: state.routes.map(route =>
            route.name === 'OrdersTab'
              ? {
                  ...route,
                  state: {
                    routes: [{ name: 'Orders' }],
                    index: 0,
                  },
                }
              : route
          ),
        })
      );
    };

    return {
      blur: resetOrdersNestedStack,
      tabPress: resetOrdersNestedStack,
    };
  };
}

function messagesTabListeners() {
  return ({ navigation }: { navigation: Parameters<typeof navigateToTabRoot>[0] }) => ({
    blur: () => navigateToTabRoot(navigation, 'MessagesTab', 'Inbox', inboxClearParams),
    tabPress: () => navigateToTabRoot(navigation, 'MessagesTab', 'Inbox', inboxClearParams),
  });
}

function profileTabListeners() {
  return ({ navigation }: { navigation: { getState: () => { index: number; routes: Array<{ name: string; state?: { index: number; routes?: Array<{ name: string }> } }> }; dispatch: (action: unknown) => void } }) => {
    const resetProfileNestedStack = () => {
      const state = navigation.getState();
      const profileRoute = state.routes.find(route => route.name === 'ProfileTab');
      if (!profileRoute?.state || profileRoute.state.index === 0) return;

      navigation.dispatch(
        CommonActions.reset({
          ...state,
          routes: state.routes.map(route =>
            route.name === 'ProfileTab'
              ? {
                  ...route,
                  state: {
                    routes: [{ name: 'Profile' }],
                    index: 0,
                  },
                }
              : route
          ),
        })
      );
    };

    return {
      blur: resetProfileNestedStack,
      tabPress: resetProfileNestedStack,
    };
  };
}

const MainTabNavigator = () => {
  const insets = useSafeAreaInsets();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ color, size }) => {
          let iconName = '';
          if (route.name === 'DashboardTab') iconName = 'grid';
          else if (route.name === 'OrdersTab') iconName = 'shopping-bag';
          else if (route.name === 'MessagesTab') iconName = 'message-circle';
          else if (route.name === 'ProfileTab') iconName = 'user';
          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.gray,
        tabBarStyle: {
          borderTopWidth: 0,
          elevation: 10,
          shadowColor: COLORS.black,
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 10,
          height: 65 + insets.bottom,
          paddingBottom: 10 + insets.bottom,
          paddingTop: 10,
          backgroundColor: COLORS.white,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      })}
    >
      <Tab.Screen name="DashboardTab" component={DashboardStackNavigator} options={{ tabBarLabel: 'Dashboard' }} />
      <Tab.Screen
        name="OrdersTab"
        component={OrdersStackNavigator}
        options={{ tabBarLabel: 'Orders' }}
        listeners={ordersTabListeners()}
      />
      <Tab.Screen
        name="MessagesTab"
        component={MessagesStackNavigator}
        options={{ tabBarLabel: 'Messages' }}
        listeners={messagesTabListeners()}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{ tabBarLabel: 'Profile' }}
        listeners={profileTabListeners()}
      />
    </Tab.Navigator>
  );
};

export default MainTabNavigator;
