import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  FlatList,
  Image,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { COLORS, SPACING, SHADOWS } from '../../theme';
import CustomInput from '../../components/common/Input';
import CustomButton from '../../components/common/Button';
import Icon from 'react-native-vector-icons/Feather';
import { AuthStackParamList } from '../../navigation/AuthNavigator';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useUser } from '../../context/UserContext';
import { authAPI, areasAPI } from '../../services/api';
import { storeData, STORAGE_KEYS } from '../../storage/asyncStorage';

const { width, height } = Dimensions.get('window');

const STATIC_AREAS = [
  'F-6', 'F-7', 'F-8', 'F-10', 'F-11',
  'G-6', 'G-7', 'G-8', 'G-9', 'G-10', 'G-11',
  'E-7', 'E-8', 'E-9', 'E-11',
  'I-8', 'I-9', 'I-10',
  'DHA Phase 1', 'DHA Phase 2',
  'Bahria Phase 7', 'Bahria Phase 8',
  'Gulberg Residencia', 'Bani Gala'
];

type PhotoFieldType = 'drivingLicense' | 'registration' | 'bikePhoto' | 'selfie';

const SignupScreen = () => {
  // ALL HOOKS DECLARED AT TOP LEVEL
  const navigation = useNavigation<NavigationProp<AuthStackParamList & RootStackParamList>>();
  const { setRider } = useUser();

  // All useState hooks
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    area: '',
    photoNumber: '',
    registrationNumber: '',
  });

  const [photos, setPhotos] = useState<{
    drivingLicense?: { uri: string; type: string; fileName: string };
    registration?: { uri: string; type: string; fileName: string };
    bikePhoto?: { uri: string; type: string; fileName: string };
    selfie?: { uri: string; type: string; fileName: string };
  }>({});

  const [showAreaPicker, setShowAreaPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [areas, setAreas] = useState<string[]>(STATIC_AREAS);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    type: 'success' as 'success' | 'error',
    riderStatus: null as 'pending_approval' | null
  });
  const [currentStep, setCurrentStep] = useState(1);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [selectedPhotoField, setSelectedPhotoField] = useState<PhotoFieldType | null>(null);

  // All useRef hooks
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;

  // All useEffect hooks
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const response = await areasAPI.getAll();
        if (response.success && response.data && response.data.length > 0) {
          const areaNames = response.data.map((area: any) => area.name);
          setAreas(areaNames);
        }
      } catch (err) {
        console.log('Error fetching areas:', err);
      }
    };
    fetchAreas();
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 50,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const updateFormField = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (error) setError(null);
  };

  const handlePhotoSelect = (field: PhotoFieldType, useCamera: boolean) => {
    const options: any = {
      mediaType: 'photo',
      quality: 0.8,
    };

    const handleImagePickerResponse = (response: any) => {
      if (response.didCancel) {
        return;
      }
      if (response.errorCode) {
        Alert.alert('Error', response.errorMessage || 'Failed to pick image');
        return;
      }

      const asset = response.assets?.[0];
      if (asset) {
        setPhotos({
          ...photos,
          [field]: {
            uri: asset.uri,
            type: asset.type || 'image/jpeg',
            fileName: asset.fileName || `${field}-${Date.now()}.jpg`,
          },
        });
      }
      setShowPhotoModal(false);
    };

    if (useCamera) {
      launchCamera(options, handleImagePickerResponse);
    } else {
      launchImageLibrary(options, handleImagePickerResponse);
    }
  };

  const validateStep1 = () => {
    const { name, email, phone, password, confirmPassword, area } = formData;

    if (!name || !email || !phone || !password || !confirmPassword || !area) {
      setError('Please fill all fields and select area.');
      return false;
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      return false;
    }

    if (phone.length < 5 || phone.length > 20) {
      setError('Phone number must be between 5 and 20 characters.');
      return false;
    }

    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    if (password.length < 8 || !hasLetter || !hasNumber) {
      setError('Password must be at least 8 characters long and contain at least 1 letter and 1 number.');
      return false;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return false;
    }

    return true;
  };

  const validateStep2 = () => {
    const { photoNumber, registrationNumber } = formData;

    if (!photos.drivingLicense) {
      setError('Please upload driving license photo.');
      return false;
    }

    if (!photoNumber) {
      setError('Please enter driving license number.');
      return false;
    }

    if (!photos.registration) {
      setError('Please upload bike registration photo.');
      return false;
    }

    if (!registrationNumber) {
      setError('Please enter bike registration number.');
      return false;
    }

    if (!photos.bikePhoto) {
      setError('Please upload bike photo with number plate.');
      return false;
    }

    if (!photos.selfie) {
      setError('Please upload your selfie.');
      return false;
    }

    return true;
  };

  const handleNextStep = () => {
    setError(null);
    if (validateStep1()) {
      setCurrentStep(2);
    }
  };

  const handleSignup = async () => {
    setError(null);
    if (!validateStep2()) {
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.register(
        {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          type: 'rider',
          area: formData.area,
          photoNumber: formData.photoNumber,
          registrationNumber: formData.registrationNumber,
        },
        {
          drivingLicensePhoto: photos.drivingLicense,
          registrationPhoto: photos.registration,
          bikePhoto: photos.bikePhoto,
          selfie: photos.selfie,
        }
      );

      if (response.success) {
        await setRider({
          name: formData.name,
          email: formData.email,
          area: formData.area,
        });
        await storeData(STORAGE_KEYS.IS_AUTHENTICATED, false);

        setAlertConfig({
          title: 'Account Created! 🎉',
          message:
            'Your account request has been sent to admin for approval.\n\nYou will be able to login once the admin approves your documents.\n\nThank you for joining RobotInn!',
          type: 'success',
          riderStatus: 'pending_approval',
        });
        setAlertVisible(true);
      } else {
        setAlertConfig({
          title: 'Registration Failed',
          message: response.message || 'Please try again.',
          type: 'error',
          riderStatus: null,
        });
        setAlertVisible(true);
      }
    } catch (err: any) {
      setAlertConfig({
        title: 'Error',
        message: err.message || 'An error occurred. Please try again.',
        type: 'error',
        riderStatus: null,
      });
      setAlertVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const handleAlertConfirm = () => {
    setAlertVisible(false);
    navigation.navigate('Login');
  };

  const renderAreaItem = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={styles.areaItem}
      onPress={() => {
        setFormData({ ...formData, area: item });
        setShowAreaPicker(false);
      }}
    >
      <Text
        style={[
          styles.areaItemText,
          formData.area === item && styles.selectedAreaText,
        ]}
      >
        {item}
      </Text>
      {formData.area === item && (
        <Icon name="check" size={18} color={COLORS.primary} />
      )}
    </TouchableOpacity>
  );

  const renderPhotoUploadField = (
    field: PhotoFieldType,
    label: string,
    description: string
  ) => {
    const photo = photos[field];
    return (
      <View style={styles.photoFieldContainer}>
        <Text style={styles.photoFieldLabel}>{label}</Text>
        <Text style={styles.photoFieldDescription}>{description}</Text>

        {photo ? (
          <View style={styles.photoPreviewContainer}>
            <Image source={{ uri: photo.uri }} style={styles.photoPreview} />
            <TouchableOpacity
              style={styles.removePhotoButton}
              onPress={() => {
                const newPhotos = { ...photos };
                delete newPhotos[field];
                setPhotos(newPhotos);
              }}
            >
              <Icon name="trash-2" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={() => {
              setSelectedPhotoField(field);
              setShowPhotoModal(true);
            }}
          >
            <Icon name="upload-cloud" size={32} color={COLORS.primary} />
            <Text style={styles.uploadButtonText}>Tap to upload photo</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderStep1Content = () => (
    <View style={styles.stepContainer}>
      <View style={styles.header}>
        <Animated.View
          style={[
            styles.logoContainer,
            {
              transform: [{ scale: logoScale }],
              opacity: logoOpacity,
            },
          ]}
        >
          <LinearGradient
            colors={[COLORS.primary, COLORS.teal?.[0] || COLORS.primary]}
            style={styles.logoGradient}
          >
            <Image
              source={require('../../assets/images/logo.jpeg')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </LinearGradient>
        </Animated.View>

        <Animated.View style={{ opacity: logoOpacity }}>
          <Text style={styles.title}>Join RobotInn 🚀</Text>
          <Text style={styles.subtitle}>Create your rider account (Step 1/2)</Text>
        </Animated.View>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.formCard}>
          <CustomInput
            label="Full Name"
            placeholder="John Doe"
            value={formData.name}
            onChangeText={(text) => updateFormField('name', text)}
            icon={<Icon name="user" size={20} color={COLORS.primary} />}
          />

          <CustomInput
            label="Email Address"
            placeholder="rider@robotinn.com"
            value={formData.email}
            onChangeText={(text) => updateFormField('email', text)}
            keyboardType="email-address"
            autoCapitalize="none"
            icon={<Icon name="mail" size={20} color={COLORS.primary} />}
          />

          <CustomInput
            label="Phone Number"
            placeholder="03123456789"
            value={formData.phone}
            onChangeText={(text) => updateFormField('phone', text)}
            keyboardType="phone-pad"
            icon={<Icon name="phone" size={20} color={COLORS.primary} />}
          />

          <View style={styles.areaSection}>
            <Text style={styles.label}>Select Area (Islamabad)</Text>
            <TouchableOpacity
              style={styles.areaPickerButton}
              onPress={() => setShowAreaPicker(true)}
            >
              <View style={styles.areaPickerContent}>
                <Icon
                  name="map-pin"
                  size={20}
                  color={COLORS.primary}
                  style={styles.inputIcon}
                />
                <Text
                  style={[
                    styles.areaValue,
                    !formData.area && styles.areaPlaceholder,
                  ]}
                >
                  {formData.area || 'Choose your working area'}
                </Text>
              </View>
              <Icon name="chevron-down" size={20} color={COLORS.gray} />
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Password"
            placeholder="••••••••"
            value={formData.password}
            onChangeText={(text) => updateFormField('password', text)}
            secureTextEntry={!showPassword}
            icon={<Icon name="lock" size={20} color={COLORS.primary} />}
            rightIcon={
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Icon
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={COLORS.gray}
                />
              </TouchableOpacity>
            }
          />

          <CustomInput
            label="Confirm Password"
            placeholder="••••••••"
            value={formData.confirmPassword}
            onChangeText={(text) => updateFormField('confirmPassword', text)}
            secureTextEntry={!showConfirmPassword}
            icon={<Icon name="shield" size={20} color={COLORS.primary} />}
            rightIcon={
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <Icon
                  name={showConfirmPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={COLORS.gray}
                />
              </TouchableOpacity>
            }
          />

          {error && (
            <Animated.View style={styles.errorContainer}>
              <Icon name="alert-circle" size={16} color={COLORS.error} />
              <Text style={styles.errorText}>{error}</Text>
            </Animated.View>
          )}

          <CustomButton
            title="Next: Upload Documents"
            onPress={handleNextStep}
            style={styles.signupButton}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginText}>Login</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );

  const renderStep2Content = () => (
    <View style={styles.stepContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Upload Documents 📄</Text>
        <Text style={styles.subtitle}>Complete your profile (Step 2/2)</Text>
      </View>

      <View style={styles.formContainer}>
        <View style={[styles.formCard, { paddingBottom: 40 }]}>
          {renderPhotoUploadField(
            'drivingLicense',
            'Driving License Photo',
            'Please upload a clear photo of your driving license'
          )}

          <CustomInput
            label="Driving License Number"
            placeholder="Enter your license number"
            value={formData.photoNumber}
            onChangeText={(text) => updateFormField('photoNumber', text)}
            icon={<Icon name="hash" size={20} color={COLORS.primary} />}
          />

          {renderPhotoUploadField(
            'registration',
            'Bike Registration Certificate',
            'Upload a photo of your bike registration'
          )}

          <CustomInput
            label="Bike Registration Number"
            placeholder="Enter your registration number"
            value={formData.registrationNumber}
            onChangeText={(text) =>
              updateFormField('registrationNumber', text)
            }
            icon={<Icon name="hash" size={20} color={COLORS.primary} />}
          />

          {renderPhotoUploadField(
            'bikePhoto',
            'Bike Photo with Number Plate',
            'Full bike photo showing the number plate clearly'
          )}

          {renderPhotoUploadField(
            'selfie',
            'Your Selfie',
            'Take a live photo of yourself with your phone camera'
          )}

          {error && (
            <Animated.View style={styles.errorContainer}>
              <Icon name="alert-circle" size={16} color={COLORS.error} />
              <Text style={styles.errorText}>{error}</Text>
            </Animated.View>
          )}

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                setError(null);
                setCurrentStep(1);
              }}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>

            <CustomButton
              title="Submit & Sign Up"
              onPress={handleSignup}
              loading={loading}
              style={[styles.signupButton, { flex: 1, marginLeft: 8, marginTop: 0 }]}
            />
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <LinearGradient
      colors={[COLORS.background, COLORS.white, COLORS.background]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
              },
            ]}
          >
            {currentStep === 1 ? renderStep1Content() : renderStep2Content()}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={showAreaPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAreaPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <LinearGradient
              colors={[COLORS.white, COLORS.background]}
              style={styles.modalGradient}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Your Area</Text>
                <TouchableOpacity
                  onPress={() => setShowAreaPicker(false)}
                  style={styles.closeButton}
                >
                  <Icon name="x" size={24} color={COLORS.text.primary} />
                </TouchableOpacity>
              </View>
              <FlatList
                data={areas}
                keyExtractor={(item) => item}
                renderItem={renderAreaItem}
                contentContainerStyle={styles.areaList}
                showsVerticalScrollIndicator={false}
              />
            </LinearGradient>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showPhotoModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPhotoModal(false)}
      >
        <View style={styles.photoModalOverlay}>
          <View style={styles.photoModalContent}>
            <View style={styles.photoModalHeader}>
              <Text style={styles.photoModalTitle}>Choose Photo Source</Text>
              <TouchableOpacity
                onPress={() => setShowPhotoModal(false)}
                style={styles.closeButton}
              >
                <Icon name="x" size={24} color={COLORS.text.primary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.photoOptionButton}
              onPress={() => {
                if (selectedPhotoField)
                  handlePhotoSelect(selectedPhotoField, true);
              }}
            >
              <Icon name="camera" size={32} color={COLORS.primary} />
              <Text style={styles.photoOptionText}>Take Photo with Camera</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.photoOptionButton}
              onPress={() => {
                if (selectedPhotoField)
                  handlePhotoSelect(selectedPhotoField, false);
              }}
            >
              <Icon name="image" size={32} color={COLORS.primary} />
              <Text style={styles.photoOptionText}>Choose from Gallery</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={alertVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAlertVisible(false)}
      >
        <View style={styles.alertOverlay}>
          <View style={styles.alertContent}>
            <View
              style={[
                styles.alertIconContainer,
                alertConfig.type === 'success'
                  ? styles.successIcon
                  : styles.errorIcon,
              ]}
            >
              <Icon
                name={alertConfig.type === 'success' ? 'check-circle' : 'alert-circle'}
                size={50}
                color="#fff"
              />
            </View>
            <Text style={styles.alertTitle}>{alertConfig.title}</Text>
            <Text style={styles.alertMessage}>{alertConfig.message}</Text>
            <TouchableOpacity
              style={[
                styles.alertButton,
                alertConfig.type === 'success'
                  ? styles.successButton
                  : styles.errorButton,
              ]}
              onPress={handleAlertConfirm}
            >
              <Text style={styles.alertButtonText}>
                {alertConfig.type === 'success' ? 'Ok' : 'Try Again'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.padding,
    paddingVertical: 40,
  },
  stepContainer: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    marginBottom: 24,
    ...SHADOWS.large,
  },
  logoGradient: {
    width: 100,
    height: 100,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  logoImage: {
    width: 80,
    height: 80,
    borderRadius: 25,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.text.secondary,
    fontWeight: '500',
    textAlign: 'center',
  },
  formContainer: {
    width: '100%',
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    ...SHADOWS.medium,
  },
  label: {
    fontSize: 14,
    color: COLORS.text.secondary,
    marginBottom: SPACING.s,
    fontWeight: '600',
    marginLeft: 4,
  },
  areaSection: {
    marginBottom: SPACING.m,
  },
  areaPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E8ECF0',
    paddingHorizontal: 16,
    height: 56,
    ...SHADOWS.small,
  },
  areaPickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  inputIcon: {
    marginRight: 12,
  },
  areaValue: {
    fontSize: 16,
    color: COLORS.text.primary,
    flex: 1,
  },
  areaPlaceholder: {
    color: COLORS.gray,
  },
  photoFieldContainer: {
    marginBottom: SPACING.l,
    paddingBottom: SPACING.m,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  photoFieldLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 4,
  },
  photoFieldDescription: {
    fontSize: 12,
    color: COLORS.text.secondary,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  uploadButton: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${COLORS.primary}10`,
  },
  uploadButtonText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 8,
  },
  photoPreviewContainer: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  removePhotoButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: COLORS.error,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 8,
  },
  backButton: {
    backgroundColor: '#F0F2F5',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    color: COLORS.text.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  signupButton: {
    marginTop: 20,
    width: '100%',
    borderRadius: 12,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 4,
    padding: 12,
    backgroundColor: '#FFE5E5',
    borderRadius: 10,
    gap: 8,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
    paddingVertical: 8,
  },
  footerText: {
    fontSize: 14,
    color: COLORS.text.secondary,
  },
  loginText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    height: '70%',
    overflow: 'hidden',
  },
  modalGradient: {
    flex: 1,
    padding: SPACING.padding,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  closeButton: {
    padding: 4,
  },
  areaList: {
    paddingBottom: 40,
  },
  areaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  areaItemText: {
    fontSize: 16,
    color: COLORS.text.secondary,
  },
  selectedAreaText: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  photoModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  photoModalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingVertical: 24,
    paddingHorizontal: SPACING.padding,
    paddingBottom: 40,
  },
  photoModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  photoModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  photoOptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: `${COLORS.primary}10`,
    borderRadius: 12,
    marginBottom: 12,
  },
  photoOptionText: {
    fontSize: 16,
    color: COLORS.primary,
    fontWeight: '600',
    marginLeft: 16,
  },
  alertOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  alertContent: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    width: '85%',
    maxWidth: 340,
  },
  alertIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  successIcon: {
    backgroundColor: COLORS.primary,
  },
  errorIcon: {
    backgroundColor: '#FF6B6B',
  },
  alertTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginBottom: 12,
    textAlign: 'center',
  },
  alertMessage: {
    fontSize: 15,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  alertButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  successButton: {
    backgroundColor: COLORS.primary,
  },
  errorButton: {
    backgroundColor: '#FF6B6B',
  },
  alertButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default SignupScreen;
