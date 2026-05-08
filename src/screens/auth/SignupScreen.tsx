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

// Static fallback areas
const STATIC_AREAS = [
  'F-6', 'F-7', 'F-8', 'F-10', 'F-11',
  'G-6', 'G-7', 'G-8', 'G-9', 'G-10', 'G-11',
  'E-7', 'E-8', 'E-9', 'E-11',
  'I-8', 'I-9', 'I-10',
  'DHA Phase 1', 'DHA Phase 2',
  'Bahria Phase 7', 'Bahria Phase 8',
  'Gulberg Residencia', 'Bani Gala'
];

const SignupScreen = () => {
  // ALL HOOKS AT THE TOP LEVEL
  const navigation = useNavigation<NavigationProp<AuthStackParamList & RootStackParamList>>();
  const { setRider, isAuthenticated } = useUser();
  
  // State hooks
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    area: ''
  });
  const [showAreaPicker, setShowAreaPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [areas, setAreas] = useState<string[]>(STATIC_AREAS);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({ title: '', message: '', type: 'success' as 'success' | 'error' });

  // Fetch areas from backend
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

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;

  // useEffect for entrance animations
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

  const handleSignup = async () => {
    const { name, email, phone, password, confirmPassword, area } = formData;

    if (!name || !email || !phone || !password || !confirmPassword || !area) {
      setError('Please fill all fields and select area.');
      return;
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (phone.length < 5 || phone.length > 20) {
      setError('Phone number must be between 5 and 20 characters.');
      return;
    }

    if (password.length < 6) {
      setError('Password should be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const response = await authAPI.register({
        name,
        email,
        phone,
        password,
        type: 'rider',
        area,
      });

      if (response.success) {
        await setRider({
          name,
          email,
          area,
        });
        await storeData(STORAGE_KEYS.IS_AUTHENTICATED, true);
        setAlertConfig({
          title: 'Welcome to RobotInn! 🎉',
          message: 'Your account has been created successfully. Please login to continue.',
          type: 'success'
        });
        setAlertVisible(true);
      } else {
        setAlertConfig({
          title: 'Registration Failed',
          message: response.message || 'Please try again.',
          type: 'error'
        });
        setAlertVisible(true);
      }
    } catch (err: any) {
      setAlertConfig({
        title: 'Error',
        message: err.message || 'An error occurred. Please try again.',
        type: 'error'
      });
      setAlertVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const handleAlertConfirm = () => {
    setAlertVisible(false);
    if (alertConfig.type === 'success') {
      navigation.navigate('Login');
    }
  };

  const renderAreaItem = ({ item }: { item: string }) => (
    <TouchableOpacity 
      style={styles.areaItem}
      onPress={() => {
        setFormData({ ...formData, area: item });
        setShowAreaPicker(false);
      }}
    >
      <Text style={[
        styles.areaItemText,
        formData.area === item && styles.selectedAreaText
      ]}>
        {item}
      </Text>
      {formData.area === item && <Icon name="check" size={18} color={COLORS.primary} />}
    </TouchableOpacity>
  );

  const updateFormField = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (error) setError(null);
  };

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
                <Text style={styles.subtitle}>Create your rider account</Text>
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
                      <Icon name="map-pin" size={20} color={COLORS.primary} style={styles.inputIcon} />
                      <Text style={[
                        styles.areaValue,
                        !formData.area && styles.areaPlaceholder
                      ]}>
                        {formData.area || "Choose your working area"}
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
                    <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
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
                  title="Create Account"
                  onPress={handleSignup}
                  loading={loading}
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

      {/* Custom Alert Modal */}
      <Modal
        visible={alertVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAlertVisible(false)}
      >
        <View style={styles.alertOverlay}>
          <View style={styles.alertContent}>
            <View style={[styles.alertIconContainer, alertConfig.type === 'success' ? styles.successIcon : styles.errorIcon]}>
              <Icon
                name={alertConfig.type === 'success' ? 'check-circle' : 'alert-circle'}
                size={50}
                color="#fff"
              />
            </View>
            <Text style={styles.alertTitle}>{alertConfig.title}</Text>
            <Text style={styles.alertMessage}>{alertConfig.message}</Text>
            <TouchableOpacity
              style={[styles.alertButton, alertConfig.type === 'success' ? styles.successButton : styles.errorButton]}
              onPress={handleAlertConfirm}
            >
              <Text style={styles.alertButtonText}>
                {alertConfig.type === 'success' ? 'Go to Login' : 'Try Again'}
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