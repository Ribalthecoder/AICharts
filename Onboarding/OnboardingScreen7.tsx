// Create file: /Onboarding/Onboardingscreen7.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useTheme } from '../src/services/utils/theme';

const { width, height } = Dimensions.get('window');

interface Props {
  onNext: () => void;
  onSkip: () => void;
  onBack: () => void;
}

const OnboardingScreen7: React.FC<Props> = ({ onNext, onSkip, onBack }) => {
  const { colors, dark } = useTheme();

  const NotificationIcon = () => (
    <View style={styles.iconContainer}>
      {/* Bell Icon */}
      <View style={[styles.bell, { backgroundColor: colors.text }]}>
        <View style={[styles.bellTop, { backgroundColor: colors.text }]} />
        <View style={[styles.bellBottom, { backgroundColor: colors.text }]} />
      </View>
      
      {/* Signal Waves */}
      <View style={styles.signalWaves}>
        <View style={[styles.wave, styles.wave1, { borderColor: colors.accent }]} />
        <View style={[styles.wave, styles.wave2, { borderColor: colors.accent }]} />
        <View style={[styles.wave, styles.wave3, { borderColor: colors.accent }]} />
      </View>
      
      {/* Right side waves */}
      <View style={[styles.signalWaves, styles.rightWaves]}>
        <View style={[styles.wave, styles.wave1, { borderColor: colors.accent }]} />
        <View style={[styles.wave, styles.wave2, { borderColor: colors.accent }]} />
        <View style={[styles.wave, styles.wave3, { borderColor: colors.accent }]} />
      </View>
    </View>
  );

  const handleEnableAlerts = () => {
    // Here you would typically request notification permissions
    // For now, we'll just proceed to the next step
    onNext();
  };

  const handleMaybeLater = () => {
    // Continue without enabling notifications
    onNext();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={dark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.panelText, { color: colors.secondaryText }]}>
          Panel 7: Notification Prompt
        </Text>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Notification Icon */}
        <View style={styles.illustrationContainer}>
          <NotificationIcon />
        </View>

        {/* Title and Description */}
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            Get Alerts When{'\n'}The Market Moves !
          </Text>
          
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            Real-time AI signals for{'\n'}breakouts,reversals, and momentum shifts.
          </Text>
        </View>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.enableButton, { backgroundColor: colors.accent }]}
          onPress={handleEnableAlerts}
          activeOpacity={0.8}
        >
          <Text style={[styles.enableText, { color: colors.btnText }]}>
            Enable Alerts
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.maybeLaterButton}
          onPress={handleMaybeLater}
          activeOpacity={0.6}
        >
          <Text style={[styles.maybeLaterText, { color: colors.text }]}>
            Maybe Later
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  panelText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  illustrationContainer: {
    alignItems: 'center',
    marginBottom: 80,
  },
  iconContainer: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  bell: {
    width: 60,
    height: 70,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    position: 'relative',
    zIndex: 2,
  },
  bellTop: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: 'absolute',
    top: -4,
    left: '50%',
    marginLeft: -4,
  },
  bellBottom: {
    width: 20,
    height: 6,
    borderRadius: 3,
    position: 'absolute',
    bottom: -10,
    left: '50%',
    marginLeft: -10,
  },
  signalWaves: {
    position: 'absolute',
    left: -20,
    top: '50%',
    marginTop: -35,
  },
  rightWaves: {
    left: 'auto',
    right: -20,
    transform: [{ scaleX: -1 }],
  },
  wave: {
    position: 'absolute',
    borderWidth: 3,
    borderRadius: 50,
  },
  wave1: {
    width: 30,
    height: 30,
    left: 0,
    top: 20,
  },
  wave2: {
    width: 45,
    height: 45,
    left: -7.5,
    top: 12.5,
  },
  wave3: {
    width: 60,
    height: 60,
    left: -15,
    top: 5,
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 36,
    letterSpacing: -0.5,
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '400',
  },
  bottomContainer: {
    alignItems: 'center',
    gap: 16,
  },
  enableButton: {
    width: width - 48,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4ED5A4',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  enableText: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  maybeLaterButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  maybeLaterText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

export default OnboardingScreen7;