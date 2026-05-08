import React from 'react';
import { 
  View, 
  StyleSheet, 
  ViewStyle, 
  Platform,
  Animated,
  TouchableOpacity
} from 'react-native';
import { COLORS, SPACING } from '../../theme';

interface CustomCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'glass' | 'shadow';
  onPress?: () => void;
  animated?: boolean;
}

const CustomCard: React.FC<CustomCardProps> = ({ 
  children, 
  style, 
  variant = 'default',
  onPress,
  animated = true
}) => {
  const scaleValue = new Animated.Value(1);

  const onPressIn = () => {
    if (onPress && animated) {
      Animated.spring(scaleValue, {
        toValue: 0.98,
        useNativeDriver: true,
      }).start();
    }
  };

  const onPressOut = () => {
    if (onPress && animated) {
      Animated.spring(scaleValue, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    }
  };

  const CardWrapper = onPress ? TouchableOpacity : View;

  return (
    <Animated.View style={[
      styles.base,
      variant === 'default' && styles.defaultCard,
      variant === 'glass' && styles.glassCard,
      variant === 'shadow' && styles.shadowCard,
      style,
      { transform: [{ scale: scaleValue }] }
    ]}>
      <CardWrapper 
        activeOpacity={0.9} 
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.inner}
      >
        {children}
      </CardWrapper>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: SPACING.borderRadius.l,
    overflow: 'hidden',
    marginBottom: SPACING.m,
  },
  inner: {
    padding: SPACING.padding,
    width: '100%',
  },
  defaultCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#F0F2F5',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.black,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  shadowCard: {
    backgroundColor: COLORS.white,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 15,
      },
      android: {
        elevation: 8,
      },
    }),
  },
});

export default CustomCard;
