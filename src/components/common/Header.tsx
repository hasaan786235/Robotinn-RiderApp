import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Platform,
  Image,
  Modal,
  Animated,
  Dimensions,
  ScrollView,
  Pressable,
  StatusBar,
  Easing
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { COLORS, SPACING, GRADIENTS, SHADOWS } from '../../theme';
import { useUser } from '../../context/UserContext';
import Icon from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  rightIcon?: string;
  onRightPress?: () => void;
  showProfile?: boolean;
  showLogo?: boolean;
  username?: string;
  profilePic?: string;
  rightIconBadge?: number;
  showAvatar?: boolean;
  transparent?: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MENU_WIDTH = SCREEN_WIDTH * 0.8;

const STATUS_BAR_HEIGHT = Platform.OS === 'ios' ? 44 : (StatusBar.currentHeight || 0);

const CustomHeader: React.FC<HeaderProps> = ({ 
  title, 
  showBack = false, 
  rightIcon, 
  onRightPress,
  showProfile = false,
  showLogo = false,
  username,
  profilePic,
  rightIconBadge,
  showAvatar = true,
  transparent = false
}) => {
  const navigation = useNavigation<any>();
  const { rider, unreadCount, logout } = useUser();

  const [menuVisible, setMenuVisible] = useState(false);

  const slideAnim = useRef(new Animated.Value(-MENU_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => { return () => {}; }, []);

  useEffect(() => {
    if (menuVisible) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
      ]).start();
    }
  }, [menuVisible, fadeAnim, scaleAnim]);

  const openMenu = () => {
    setMenuVisible(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: true,
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(slideAnim, {
      toValue: -MENU_WIDTH,
      duration: 250,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: true,
    }).start(() => setMenuVisible(false));
  };

  const handleMenuItemPress = (key: string) => {
    closeMenu();
    setTimeout(() => {
      switch (key) {
        case 'profile':
          navigation.navigate('Main', { screen: 'ProfileTab', params: { screen: 'Profile' } }); break;
        case 'earnings':
          navigation.navigate('Main', { screen: 'ProfileTab', params: { screen: 'EarningHistory' } }); break;
        case 'shifts':
          navigation.navigate('Main', { screen: 'ProfileTab', params: { screen: 'ShiftHistory' } }); break;
        case 'notifications':
          navigation.navigate('Main', { screen: 'ProfileTab', params: { screen: 'Notifications' } }); break;
        case 'settings':
          navigation.navigate('Main', { screen: 'ProfileTab', params: { screen: 'Settings' } }); break;
        case 'support':
          navigation.navigate('Main', { screen: 'ProfileTab', params: { screen: 'Support' } }); break;
        default: break;
      }
    }, 300);
  };

  const handleLogout = async () => {
    closeMenu();
    setTimeout(async () => {
      await logout();
      navigation.navigate('Auth');
    }, 300);
  };

  const displayName = username || rider?.name || 'Rider';
  const displayInitial = displayName.charAt(0).toUpperCase();
  const avatarUri = profilePic || rider?.profilePic;

  return (
    <>
      <LinearGradient
        colors={transparent ? ['transparent', 'transparent'] : ['#1A2E35', '#2EC4B6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.container, transparent && styles.transparentContainer]}
      >
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

        <View style={styles.bgCircle1} />
        <View style={styles.bgCircle2} />

        <View style={styles.row}>
          <View style={styles.leftContainer}>
            {showBack ? (
              <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
                <Icon name="chevron-left" size={24} color="#fff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.iconButton} onPress={openMenu} activeOpacity={0.7}>
                <Icon name="menu" size={24} color="#fff" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.centerContainer}>
            {showLogo ? (
              <Image
                source={require('../../assets/images/logo1.png')}
                style={styles.headerLogo}
                resizeMode="contain"
              />
            ) : title ? (
              <Text style={styles.title} numberOfLines={1}>{title}</Text>
            ) : null}
          </View>

          <View style={styles.rightContainer}>
            <View style={styles.rightRow}>
              {showAvatar && (
                <TouchableOpacity
                  style={styles.profilePicContainer}
                  onPress={() => navigation.navigate('Main', { screen: 'ProfileTab', params: { screen: 'Profile' } })}
                  activeOpacity={0.7}
                >
                  {avatarUri ? (
                    <Image source={{ uri: avatarUri }} style={styles.profilePic} />
                  ) : (
                    <LinearGradient
                      colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.15)']}
                      style={styles.avatarGradient}
                    >
                      <Text style={styles.avatarInitial}>{displayInitial}</Text>
                    </LinearGradient>
                  )}
                </TouchableOpacity>
              )}

              {rightIcon ? (
                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={() => {
                    if (onRightPress) {
                      onRightPress();
                    } else if (rightIcon === 'bell') {
                      navigation.navigate('Main', { screen: 'ProfileTab', params: { screen: 'Notifications' } });
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Icon name={rightIcon} size={20} color="#fff" />
                  {rightIcon === 'bell' && unreadCount > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {unreadCount}
                      </Text>
                    </View>
                  )}
                  {rightIcon !== 'bell' && (rightIconBadge ?? 0) > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {rightIconBadge}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* ─────────────────────── SIDEBAR MODAL ─────────────────────── */}
      {showAvatar && (
        <Modal transparent visible={menuVisible} animationType="none" onRequestClose={closeMenu}>
          <View style={styles.menuRoot}>
            {/* Dim overlay */}
            <Pressable style={styles.menuOverlay} onPress={closeMenu} />

            {/* Sliding panel */}
            <Animated.View style={[styles.menuContainer, { transform: [{ translateX: slideAnim }] }]}>
              <ScrollView
                style={styles.menuScroll}
                contentContainerStyle={styles.menuContent}
                showsVerticalScrollIndicator={false}
              >

                {/* ── Header banner: light teal-to-white, dark text, wave bottom ── */}
                <View style={styles.menuHeaderBanner}>
                  {/* Light teal gradient background */}
                  <LinearGradient
                    colors={['#B2EAE6', '#D9F5F3', '#F0FAFA', '#ffffff']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />

                  {/* Dotted pattern — top right, teal dots */}
                  <View style={styles.dotsGrid} pointerEvents="none">
                    {Array.from({ length: 56 }).map((_, i) => (
                      <View key={i} style={styles.dot} />
                    ))}
                  </View>

                  {/* Avatar — solid teal circle */}
                  <View style={styles.menuAvatarWrapper}>
                    <View style={styles.menuAvatarRing}>
                      {avatarUri ? (
                        <Image source={{ uri: avatarUri }} style={styles.menuAvatarImage} />
                      ) : (
                        <View style={styles.menuAvatarSolid}>
                          <Text style={styles.menuAvatarInitial}>{displayInitial}</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Name — dark text */}
                  <Text style={styles.menuName}>{displayName}</Text>

                  {/* Active Rider badge — green text with check icon */}
                  <View style={styles.menuActiveBadge}>
                    <Icon name="check-circle" size={14} color="#27AE60" />
                    <Text style={styles.menuActiveText}>Active Rider</Text>
                  </View>

                  {/* Wave curve at the bottom */}
                  <View style={styles.waveContainer} pointerEvents="none">
                    <View style={styles.waveShape} />
                  </View>
                </View>

                {/* ── Stats card ── */}
                <View style={styles.statsCard}>
                  {/* Deliveries */}
                  <View style={styles.statItem}>
                    <Icon name="box" size={22} color="#2EC4B6" style={styles.statIcon} />
                    <Text style={styles.statValue}>0</Text>
                    <Text style={styles.statLabel}>Deliveries</Text>
                  </View>
                  <View style={styles.statDivider} />
                  {/* Hours */}
                  <View style={styles.statItem}>
                    <Icon name="clock" size={22} color="#2EC4B6" style={styles.statIcon} />
                    <Text style={styles.statValue}>0</Text>
                    <Text style={styles.statLabel}>Hours</Text>
                  </View>
                  <View style={styles.statDivider} />
                  {/* Rating */}
                  <View style={styles.statItem}>
                    <Icon name="star" size={22} color="#2EC4B6" style={styles.statIcon} />
                    <Text style={styles.statValue}>0</Text>
                    <Text style={styles.statLabel}>Rating</Text>
                  </View>
                </View>

                {/* ── Main Menu section ── */}
                <View style={styles.menuSection}>
                  <Text style={styles.menuSectionTitle}>MAIN MENU</Text>

                  {[
                    {
                      key: 'profile',
                      icon: 'user',
                      label: 'Edit Profile',
                      subtitle: 'Manage your profile details',
                      iconColor: '#2EC4B6',
                      iconBg: '#E8FAF8',
                      badge: 0,
                    },
                    {
                      key: 'earnings',
                      icon: 'dollar-sign',
                      label: 'Earning History',
                      subtitle: 'View your earnings and payouts',
                      iconColor: '#27AE60',
                      iconBg: '#E8F8EE',
                      badge: 0,
                    },
                    {
                      key: 'shifts',
                      icon: 'clock',
                      label: 'Shift History',
                      subtitle: 'View your past shift details',
                      iconColor: '#2D9CDB',
                      iconBg: '#E8F4FC',
                      badge: 0,
                    },
                    {
                      key: 'notifications',
                      icon: 'bell',
                      label: 'Notifications',
                      subtitle: 'View all notifications',
                      iconColor: '#F2994A',
                      iconBg: '#FEF3E8',
                      badge: unreadCount,
                    },
                  ].map(item => (
                    <TouchableOpacity
                      key={item.key}
                      style={styles.menuItem}
                      onPress={() => handleMenuItemPress(item.key)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.menuIconBg, { backgroundColor: item.iconBg }]}>
                        <Icon name={item.icon} size={20} color={item.iconColor} />
                      </View>
                      <View style={styles.menuItemTextBlock}>
                        <View style={styles.menuItemLabelRow}>
                          <Text style={styles.menuItemLabel}>{item.label}</Text>
                          {item.badge > 0 && (
                            <View style={styles.menuBadgeSmall}>
                              <Text style={styles.menuBadgeSmallText}>{item.badge}</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                      </View>
                      <Icon name="chevron-right" size={18} color="#C0C8D0" />
                    </TouchableOpacity>
                  ))}
                </View>

                {/* ── Support section ── */}
                <View style={styles.menuSection}>
                  <Text style={styles.menuSectionTitle}>SUPPORT</Text>

                  {[
                    {
                      key: 'settings',
                      icon: 'settings',
                      label: 'Settings',
                      subtitle: 'Manage app preferences',
                      iconColor: '#8E9BAA',
                      iconBg: '#F0F2F5',
                    },
                    {
                      key: 'support',
                      icon: 'headphones',
                      label: 'Help & Support',
                      subtitle: 'Get help and contact support',
                      iconColor: '#F2994A',
                      iconBg: '#FEF3E8',
                    },
                  ].map(item => (
                    <TouchableOpacity
                      key={item.key}
                      style={styles.menuItem}
                      onPress={() => handleMenuItemPress(item.key)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.menuIconBg, { backgroundColor: item.iconBg }]}>
                        <Icon name={item.icon} size={20} color={item.iconColor} />
                      </View>
                      <View style={styles.menuItemTextBlock}>
                        <Text style={styles.menuItemLabel}>{item.label}</Text>
                        <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                      </View>
                      <Icon name="chevron-right" size={18} color="#C0C8D0" />
                    </TouchableOpacity>
                  ))}
                </View>

                {/* ── Logout ── */}
                <TouchableOpacity
                  style={styles.menuLogout}
                  onPress={handleLogout}
                  activeOpacity={0.8}
                >
                  <View style={styles.logoutBox}>
                    <Icon name="log-out" size={22} color="#E74C3C" />
                    <View style={styles.logoutTextBlock}>
                      <Text style={styles.menuLogoutText}>Logout</Text>
                      <Text style={styles.menuLogoutSubtext}>You will be logged out from the app</Text>
                    </View>
                  </View>
                </TouchableOpacity>

              </ScrollView>
            </Animated.View>
          </View>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  // ─── Header bar ───────────────────────────────────────────────────
  container: {
    paddingTop: STATUS_BAR_HEIGHT,
    paddingBottom: 10,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  transparentContainer: {
    backgroundColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  bgCircle1: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  bgCircle2: {
    position: 'absolute',
    top: 10,
    right: 60,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  leftContainer: { flex: 1, alignItems: 'flex-start' },
  centerContainer: { flex: 2, alignItems: 'center' },
  rightContainer: { flex: 1, alignItems: 'flex-end' },
  rightRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerLogo: { width: 70, height: 70, borderRadius: 10 },
  title: { fontSize: 18, fontWeight: '700', color: '#fff' },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.error,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  profilePicContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  profilePic: { width: '100%', height: '100%' },
  avatarGradient: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 18, fontWeight: '700', color: '#fff' },

  // ─── Sidebar modal ────────────────────────────────────────────────
  menuRoot: { flex: 1 },
  menuOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  menuContainer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: MENU_WIDTH,
    backgroundColor: '#fff',
    // slight shadow on right edge
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 16,
  },
  menuScroll: { flex: 1 },
  menuContent: { paddingBottom: 32 },

  // ── Header banner ──
  menuHeaderBanner: {
    paddingTop: STATUS_BAR_HEIGHT + 20,
    paddingBottom: 48,          // extra space for wave
    paddingHorizontal: 24,
    overflow: 'hidden',
    position: 'relative',
    minHeight: 200,
  },
  dotsGrid: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 130,
    height: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    paddingTop: STATUS_BAR_HEIGHT + 10,
    paddingRight: 6,
    opacity: 0.55,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#2EC4B6',
    margin: 4,
  },
  menuAvatarWrapper: { marginBottom: 12 },
  menuAvatarRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: '#2EC4B6',
    overflow: 'hidden',
  },
  menuAvatarSolid: {
    width: '100%',
    height: '100%',
    backgroundColor: '#2EC4B6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuAvatarGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuAvatarImage: { width: '100%', height: '100%' },
  menuAvatarInitial: { fontSize: 30, fontWeight: '800', color: '#fff' },
  menuName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A2E35',           // dark text
    marginBottom: 6,
  },
  menuActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
  },
  menuActiveText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#27AE60',           // green text, no pill background
  },
  // Wave curve at bottom of header banner
  waveContainer: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 36,
    overflow: 'hidden',
  },
  waveShape: {
    position: 'absolute',
    bottom: 0,
    left: -20,
    right: -20,
    height: 60,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    backgroundColor: '#ffffff',
  },

  // ── Stats card ──
  statsCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 4,
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 8,
    // card shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statIcon: { marginBottom: 6 },
  statValue: { fontSize: 20, fontWeight: '800', color: '#1A2E35' },
  statLabel: { fontSize: 11, color: '#8E9BAA', marginTop: 3, fontWeight: '500' },
  statDivider: { width: 1, height: 40, backgroundColor: '#EEF0F3', alignSelf: 'center' },

  // ── Menu sections ──
  menuSection: {
    marginTop: 20,
    paddingHorizontal: 16,
  },
  menuSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A0AAB4',
    letterSpacing: 0.8,
    marginBottom: 10,
    paddingLeft: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginBottom: 2,
  },
  menuIconBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    flexShrink: 0,
  },
  menuItemTextBlock: { flex: 1 },
  menuItemLabelRow: { flexDirection: 'row', alignItems: 'center' },
  menuItemLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A2E35',
  },
  menuItemSubtitle: {
    fontSize: 12,
    color: '#8E9BAA',
    marginTop: 2,
    fontWeight: '400',
  },
  menuBadgeSmall: {
    backgroundColor: COLORS.error,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  menuBadgeSmallText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  // ── Logout ──
  menuLogout: {
    marginTop: 28,
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#FFF0EF',
    borderWidth: 1,
    borderColor: '#FDDCDA',
  },
  logoutBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 16,
  },
  logoutTextBlock: { flex: 1 },
  menuLogoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#E74C3C',
  },
  menuLogoutSubtext: {
    fontSize: 12,
    color: '#E57E77',
    marginTop: 2,
    fontWeight: '400',
  },
});

export default CustomHeader;