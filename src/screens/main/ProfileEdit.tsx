import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Modal, FlatList, ActivityIndicator } from 'react-native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';
import { useUser } from '../../context/UserContext';
import { usersAPI, areasAPI } from '../../services/api';

const ProfileEdit = () => {
  const { rider, setRider } = useUser();
  
  const [name, setName] = useState(rider?.name || '');
  const [email, setEmail] = useState(rider?.email || '');
  const [phone, setPhone] = useState(rider?.phone || '');
  const [area, setArea] = useState(rider?.area || '');
  const [vehicle, setVehicle] = useState(rider?.vehicle || '');
  const [profilePic] = useState(rider?.profilePic || '');
  const [areas, setAreas] = useState<string[]>([]);
  const [showAreaPicker, setShowAreaPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingAreas, setLoadingAreas] = useState(true);

  useEffect(() => {
    const fetchAreas = async () => {
      setLoadingAreas(true);
      try {
        const response = await areasAPI.getAll();
        if (response.success && Array.isArray(response.data)) {
          const areaNames = response.data.map((item: any) => item.name).filter(Boolean);
          setAreas(areaNames);
        }
      } catch (error) {
        console.log('Error fetching areas:', error);
      } finally {
        setLoadingAreas(false);
      }
    };

    fetchAreas();
  }, []);

  useEffect(() => {
    if (rider) {
      setName(rider.name || '');
      setEmail(rider.email || '');
      setPhone(rider.phone || '');
      setArea(rider.area || '');
      setVehicle(rider.vehicle || '');
    }
  }, [rider]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }
    if (!phone.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }
    if (!area.trim()) {
      Alert.alert('Error', 'Please select your working area');
      return;
    }

    setSaving(true);
    try {
      const requestBody: any = {
        name: name.trim(),
        phone: phone.trim(),
        area: area.trim(),
      };
      const vehicleValue = vehicle.trim();
      if (vehicleValue) {
        requestBody.vehicle = vehicleValue;
      }

      const response = await usersAPI.updateProfile(requestBody);

      if (response.success && response.data) {
        await setRider({
          name: response.data.name,
          phone: response.data.phone,
          area: response.data.area,
          vehicle: response.data.vehicle,
          profilePic: response.data.avatar || profilePic,
        });
        Alert.alert('Success', 'Profile updated successfully!');
      } else {
        Alert.alert('Error', response.message || 'Unable to update profile');
      }
    } catch (error: any) {
      console.error('Profile update failed:', error);
      Alert.alert('Error', error?.message || 'Unable to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <CustomHeader title="Edit Profile" showBack showAvatar />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <CustomCard style={styles.formCard}>
          <Text style={styles.sectionTitle}>Profile Details</Text>
          <View style={styles.field}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[styles.input, styles.disabledInput]}
              value={email}
              editable={false}
              placeholder="Email address"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Phone</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone number"
              keyboardType="phone-pad"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Primary Area</Text>
            <TouchableOpacity
              style={styles.dropdown}
              onPress={() => setShowAreaPicker(true)}
            >
              <Text style={[styles.dropdownText, !area && styles.dropdownPlaceholder]}>
                {area || 'Select your working area'}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Vehicle</Text>
            <TextInput
              style={styles.input}
              value={vehicle}
              onChangeText={setVehicle}
              placeholder="Vehicle details"
            />
          </View>
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>

          <Modal
            visible={showAreaPicker}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setShowAreaPicker(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Select Area</Text>
                  <TouchableOpacity onPress={() => setShowAreaPicker(false)}>
                    <Text style={styles.modalClose}>Close</Text>
                  </TouchableOpacity>
                </View>
                {loadingAreas ? (
                  <ActivityIndicator size="large" color={COLORS.primary} style={styles.modalLoader} />
                ) : (
                  <FlatList
                    data={areas}
                    keyExtractor={(item) => item}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={styles.areaItem}
                        onPress={() => {
                          setArea(item);
                          setShowAreaPicker(false);
                        }}
                      >
                        <Text style={styles.areaItemText}>{item}</Text>
                      </TouchableOpacity>
                    )}
                    ItemSeparatorComponent={() => <View style={styles.areaSeparator} />}
                    contentContainerStyle={styles.areaList}
                    showsVerticalScrollIndicator={false}
                  />
                )}
              </View>
            </View>
          </Modal>
        </CustomCard>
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
  formCard: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 20,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text.secondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.text.primary,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  disabledInput: {
    backgroundColor: '#F4F5F7',
    color: COLORS.text.secondary,
  },
  dropdown: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dropdownText: {
    fontSize: 15,
    color: COLORS.text.primary,
  },
  dropdownPlaceholder: {
    color: COLORS.text.secondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  modalClose: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '700',
  },
  modalLoader: {
    marginTop: 20,
  },
  areaList: {
    paddingBottom: 20,
  },
  areaItem: {
    paddingVertical: 14,
  },
  areaItemText: {
    fontSize: 15,
    color: COLORS.text.primary,
  },
  areaSeparator: {
    height: 1,
    backgroundColor: COLORS.lightGray,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  saveButtonDisabled: {
    backgroundColor: '#A5D6D4',
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});

export default ProfileEdit;