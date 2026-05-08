import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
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
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '../theme';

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
  OrderDetails: { order: any; orders: any[]; setOrders: any };
};

export type MessagesStackParamList = {
  Inbox: undefined;
  Chat: { customerId?: string } | undefined;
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

const OrdersStackNavigator = () => (
  <OrdersStack.Navigator screenOptions={{ headerShown: false }}>
    <OrdersStack.Screen name="Orders" component={OrdersScreen} />
    <OrdersStack.Screen name="OrderDetails" component={OrderDetailsScreen} />
  </OrdersStack.Navigator>
);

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
      <Tab.Screen name="OrdersTab" component={OrdersStackNavigator} options={{ tabBarLabel: 'Orders' }} />
      <Tab.Screen name="MessagesTab" component={MessagesStackNavigator} options={{ tabBarLabel: 'Messages' }} />
      <Tab.Screen name="ProfileTab" component={ProfileStackNavigator} options={{ tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
};

export default MainTabNavigator;
