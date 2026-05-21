import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';
import Icon from 'react-native-vector-icons/Feather';
import { useUser } from '../../context/UserContext';
import {
  getLocationSharingEnabled,
  setLocationSharingEnabled,
} from '../../services/locationTracker';
import { showLocationPermissionAlert } from '../../utils/location';

const SettingsScreen = () => {
  const navigation = useNavigation<any>();
  const { rider } = useUser();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [locationBusy, setLocationBusy] = useState(false);

  useEffect(() => {
    getLocationSharingEnabled().then(setLocationEnabled);
  }, []);

  const handleLocationToggle = async (value: boolean) => {
    if (locationBusy) return;
    setLocationBusy(true);
    try {
      if (value) {
        const ok = await setLocationSharingEnabled(true);
        if (!ok) {
          setLocationEnabled(false);
          showLocationPermissionAlert();
          return;
        }
        setLocationEnabled(true);
        Alert.alert(
          'Live location on',
          'Your location will be shared with customers while you have active deliveries.'
        );
      } else {
        await setLocationSharingEnabled(false);
        setLocationEnabled(false);
      }
    } finally {
      setLocationBusy(false);
    }
  };

  const settingsSections = [
    // {
    //   title: 'Account',
    //   items: [
    //     { 
    //       icon: 'user', 
    //       label: 'Edit Profile', 
    //       sublabel: rider?.name || 'Update your details',
    //       color: COLORS.primary,
    //       onPress: () => navigation.navigate('Profile'),
    //     },
    //     { 
    //       icon: 'map-pin', 
    //       label: 'Working Area', 
    //       sublabel: rider?.area || 'G-10, Islamabad',
    //       color: COLORS.success,
          
    //     },
    //     { 
    //       icon: 'truck', 
    //       label: 'Vehicle', 
    //       sublabel: rider?.vehicle || 'Bike - Honda CG 125',
    //       color: COLORS.warning,
    //       onPress: () => {},
    //     },
    //   ],
    // },
    {
      title: 'Notifications',
      items: [
        { 
          icon: 'bell', 
          label: 'Push Notifications', 
          color: COLORS.primary,
          hasSwitch: true,
          value: notificationsEnabled,
          onValueChange: setNotificationsEnabled,
        },
        { 
          icon: 'volume-2', 
          label: 'Sound', 
          color: COLORS.success,
          hasSwitch: true,
          value: soundEnabled,
          onValueChange: setSoundEnabled,
        },
        { 
          icon: 'smartphone', 
          label: 'Vibration', 
          color: COLORS.warning,
          hasSwitch: true,
          value: vibrationEnabled,
          onValueChange: setVibrationEnabled,
        },
      ],
    },
    {
      title: 'Privacy & Location',
      items: [
        { 
          icon: 'map', 
          label: 'Live location sharing', 
          sublabel: locationEnabled
            ? 'Customers can see your position on active orders'
            : 'Off — enable to share live delivery location',
          color: COLORS.info,
          hasSwitch: true,
          value: locationEnabled,
          onValueChange: handleLocationToggle,
        },
      ],
    },
   
  ];

  return (
    <View style={styles.container}>
      <CustomHeader title="Settings" showBack showAvatar />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {settingsSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <CustomCard style={styles.sectionCard}>
              {section.items.map((item, itemIndex) => (
                <TouchableOpacity
                  key={itemIndex}
                  style={[
                    styles.settingItem,
                    itemIndex < section.items.length - 1 && styles.settingItemBorder,
                  ]}
                  onPress={item.onPress}
                  activeOpacity={item.hasSwitch ? 1 : 0.7}
                >
                  <View style={[styles.iconCircle, { backgroundColor: item.color + '15' }]}>
                    <Icon name={item.icon} size={18} color={item.color} />
                  </View>
                  <View style={styles.settingInfo}>
                    <Text style={styles.settingLabel}>{item.label}</Text>
                    {item.sublabel && (
                      <Text style={styles.settingSublabel}>{item.sublabel}</Text>
                    )}
                  </View>
                  {item.hasSwitch ? (
                    <Switch
                      value={item.value}
                      onValueChange={item.onValueChange}
                      trackColor={{ false: '#E1E4E8', true: item.color + '50' }}
                      thumbColor={item.value ? item.color : '#F4F4F4'}
                    />
                  ) : (
                    // <Icon name="chevron-right" size={20} color={COLORS.gray} />
                    null)}
                </TouchableOpacity>
              ))}
            </CustomCard>
          </View>
        ))}

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.padding,
    paddingBottom: 30,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text.secondary,
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionCard: {
    padding: 0,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  settingItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  settingSublabel: {
    fontSize: 12,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  footer: {
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 20,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  versionText: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 4,
  },
});

export default SettingsScreen;
