import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Image } from 'react-native';
import { useNavigation, NavigationProp, useFocusEffect } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';
import Icon from 'react-native-vector-icons/Feather';
import { ProfileStackParamList } from '../../navigation/MainTabNavigator';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useUser } from '../../context/UserContext';
import { usersAPI } from '../../services/api';

const ProfileScreen = () => {
  const navigation = useNavigation<NavigationProp<ProfileStackParamList>>();
  const rootNavigation = useNavigation<NavigationProp<RootStackParamList>>();

  const { rider, setRider, logout } = useUser();
  const [profilePic, setProfilePic] = useState<string | undefined>(rider?.profilePic);
  const resetDoneRef = useRef(false);

  // Reset stack only when coming back from nested screens
  useFocusEffect(
    React.useCallback(() => {
      // Get the current route state
      const state = (navigation as any).getState();
      const routes = state?.routes || [];
      
      // If we have more than one route in the stack, we're on a nested screen
      // So reset back to just the Profile screen
      if (routes.length > 1 && !resetDoneRef.current) {
        resetDoneRef.current = true;
        setTimeout(() => {
          navigation.reset({
            index: 0,
            routes: [{ name: 'Profile' }],
          });
        }, 0);
      } else if (routes.length === 1) {
        // We're on the main screen, allow resets again
        resetDoneRef.current = false;
      }
      
      return () => {};
    }, [navigation])
  );

  // Menu items from sidebar
  const menuItems = [
    { icon: 'user' as const, label: 'Edit Profile', screen: 'ProfileEdit', color: COLORS.primary },
    { icon: 'dollar-sign' as const, label: 'Earning History', screen: 'EarningHistory', color: COLORS.success },
    { icon: 'clock' as const, label: 'Shift History', screen: 'ShiftHistory', color: COLORS.info },
    { icon: 'bell' as const, label: 'Notifications', screen: 'Notifications', color: COLORS.warning },
    { icon: 'settings' as const, label: 'Settings', screen: 'Settings', color: COLORS.gray },
    { icon: 'headphones' as const, label: 'Help & Support', screen: 'Support', color: COLORS.secondary },
  ];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [area, setArea] = useState('');
  const [rating, setRating] = useState(0);
  const [deliveries, setDeliveries] = useState(0);

  useEffect(() => {
    if (rider) {
      setName(rider.name || '');
      setEmail(rider.email || '');
      setProfilePic(rider.profilePic);
      if (rider.phone) setPhone(rider.phone);
      if (rider.area) setArea(rider.area);
      if (rider.vehicle) setVehicle(rider.vehicle);
    }
  }, [rider]);

  useEffect(() => {
    const fetchRiderStats = async () => {
      try {
        const response = await usersAPI.getProfile();
        if (response.success && response.data) {
          if (response.data.rating) setRating(response.data.rating);
          if (response.data.deliveries) setDeliveries(response.data.deliveries);
        }
      } catch (error) {
        console.log('Error fetching rider stats:', error);
      }
    };
    fetchRiderStats();
  }, []);

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Logout", 
          style: "destructive",
          onPress: async () => {
            await logout();
            rootNavigation.navigate('Auth');
          }
        }
      ]
    );
  };

  const handlePickImage = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        includeBase64: true,
        maxHeight: 480,
        maxWidth: 480,
        quality: 0.8,
      },
      async (response: any) => {
        if (response.didCancel) {
          return;
        }
        if (response.errorCode) {
          Alert.alert('Error', response.errorMessage || 'Failed to pick image');
          return;
        }
        if (response.assets && response.assets.length > 0) {
          const asset = response.assets[0];
          const uri = asset.uri;
          if (!uri) {
            return;
          }
          const mime = (asset.type as string) || 'image/jpeg';
          let persistedUri = uri;
          if (asset.base64) {
            persistedUri = `data:${mime};base64,${asset.base64}`;
          }
          try {
            setProfilePic(persistedUri);
            await setRider({ profilePic: persistedUri });
            Alert.alert('Saved', 'Your profile photo has been saved ');
          } catch (e) {
            console.error('save profile photo', e);
            Alert.alert('Error', 'Could not save profile photo. Please try again.');
          }
        }
      }
    );
  };

  return (
    <View style={styles.container}>
      <CustomHeader
        showProfile
        showLogo
        username={name}
        profilePic={profilePic}
        rightIcon="bell"
        rightIconBadge={0}
        showAvatar
      />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              {profilePic ? (
                <Image source={{ uri: profilePic }} style={styles.avatarImage} />
              ) : (
                <Icon name="user" size={50} color={COLORS.white} />
              )}
            </View>
            <TouchableOpacity style={styles.editAvatar} onPress={handlePickImage}>
              <Icon name="camera" size={16} color={COLORS.white} />
            </TouchableOpacity>
          </View>
          <Text style={styles.riderName}>{name}</Text>
          <View style={styles.areaBadge}>
            <Icon name="map-pin" size={12} color={COLORS.primary} />
            <Text style={styles.areaText}>{area}</Text>
          </View>
        </View>
         <View style={styles.infoRow}>
          <CustomCard style={styles.infoCard}>
            <Text style={styles.infoLabel}>Rating</Text>
            <View style={styles.ratingRow}>
              <Icon name="star" size={16} color={COLORS.warning} />
              <Text style={styles.infoValue}> {rating > 0 ? rating.toFixed(1) : '-'}</Text>
            </View>
          </CustomCard>
          <CustomCard style={styles.infoCard}>
            <Text style={styles.infoLabel}>Deliveries</Text>
            <Text style={styles.infoValue}>{deliveries}</Text>
          </CustomCard>
        </View>

        {/* Menu Section */}
        <CustomCard style={styles.menuCard}>
          <Text style={styles.menuSectionTitle}>Menu</Text>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                index === menuItems.length - 1 && styles.menuItemLast
              ]}
              onPress={() => navigation.navigate(item.screen as any)}
              activeOpacity={0.7}
            >
              <View style={styles.menuItemLeft}>
                <View style={[styles.menuIconBg, { backgroundColor: `${item.color}15` }]}>
                  <Icon name={item.icon} size={18} color={item.color} />
                </View>
                <Text style={styles.menuItemText}>{item.label}</Text>
              </View>
              <Icon name="chevron-right" size={18} color={COLORS.gray} />
            </TouchableOpacity>
          ))}
        </CustomCard>


        {/* Logout Button */}
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Icon name="log-out" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout Account</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.padding,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 25,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: COLORS.white,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  editAvatar: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.secondary,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  riderName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginBottom: 8,
  },
  areaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  areaText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '700',
    marginLeft: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  infoCard: {
    width: '48%',
    alignItems: 'center',
    padding: 15,
    marginBottom: 0,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.text.secondary,
    fontWeight: '600',
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text.primary,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuCard: {
    marginBottom: 20,
    padding: 16,
  },
  menuSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 12,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.error + '10',
    padding: 18,
    borderRadius: 15,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: COLORS.error + '20',
  },
  logoutText: {
    color: COLORS.error,
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 10,
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.gray,
    marginBottom: 20,
    fontWeight: '500',
  },
  formCard: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 12,
  },
  field: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    color: COLORS.text.secondary,
    marginBottom: 4,
  },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1E4E8',
    paddingHorizontal: 12,
    backgroundColor: COLORS.white,
    color: COLORS.text.primary,
    fontSize: 14,
  },
  saveButton: {
    marginTop: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
});

export default ProfileScreen;
