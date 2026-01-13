// CORRECTED: /onboarding/onboardingScreen1.tsx
// File name: onboardingScreen1.tsx (lowercase)
// Component name: OnboardingScreen1 (uppercase - MUST be capitalized)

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
}

const OnboardingScreen1: React.FC<Props> = ({ onNext, onSkip }) => {
  const { colors, dark } = useTheme();

  const ChartIcon = () => (
    <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
      {/* Phone Frame */}
      <View style={[styles.phoneFrame, { borderColor: colors.text }]}>
        {/* Chart Bars */}
        <View style={styles.chartBars}>
          <View style={[styles.bar, styles.bar1, { backgroundColor: colors.accent }]} />
          <View style={[styles.bar, styles.bar2, { backgroundColor: colors.accent }]} />
          <View style={[styles.bar, styles.bar3, { backgroundColor: colors.accent }]} />
          <View style={[styles.bar, styles.bar4, { backgroundColor: colors.accent }]} />
        </View>
        
        {/* Chart Grid Lines */}
        <View style={styles.gridLines}>
          <View style={[styles.gridLine, { backgroundColor: colors.outline }]} />
          <View style={[styles.gridLine, { backgroundColor: colors.outline }]} />
          <View style={[styles.gridLine, { backgroundColor: colors.outline }]} />
        </View>
      </View>
      
      {/* Corner Brackets */}
      <View style={[styles.bracket, styles.topLeft, { borderColor: colors.text }]} />
      <View style={[styles.bracket, styles.topRight, { borderColor: colors.text }]} />
      <View style={[styles.bracket, styles.bottomLeft, { borderColor: colors.text }]} />
      <View style={[styles.bracket, styles.bottomRight, { borderColor: colors.text }]} />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={dark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      
      {/* Progress Indicator */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressDot, styles.activeDot, { backgroundColor: colors.accent }]} />
        <View style={[styles.progressDot, { backgroundColor: colors.outline }]} />
        <View style={[styles.progressDot, { backgroundColor: colors.outline }]} />
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Chart Illustration */}
        <View style={styles.illustrationContainer}>
          <ChartIcon />
        </View>

        {/* Text Content */}
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            Snap a Chart Trade{'\n'}Smarter in Seconds
          </Text>
          
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            AI for Crypto, Stocks, Futures & Forex
          </Text>
        </View>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.getStartedButton, { backgroundColor: colors.accent }]}
          onPress={onNext}
          activeOpacity={0.8}
        >
          <Text style={[styles.getStartedText, { color: colors.btnText }]}>
            Get Started
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.skipButton}
          onPress={onSkip}
          activeOpacity={0.6}
        >
          <Text style={[styles.skipText, { color: colors.secondaryText }]}>
            Skip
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
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  activeDot: {
    width: 24,
    borderRadius: 4,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  illustrationContainer: {
    marginBottom: 60,
    alignItems: 'center',
  },
  chartContainer: {
    width: 280,
    height: 320,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  phoneFrame: {
    width: 200,
    height: 160,
    borderRadius: 16,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    backgroundColor: 'transparent',
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 80,
    width: 120,
  },
  bar: {
    width: 16,
    borderRadius: 2,
    marginHorizontal: 4,
  },
  bar1: {
    height: 30,
  },
  bar2: {
    height: 50,
  },
  bar3: {
    height: 65,
  },
  bar4: {
    height: 40,
  },
  gridLines: {
    position: 'absolute',
    width: '90%',
    height: '90%',
    justifyContent: 'space-between',
  },
  gridLine: {
    height: 1,
    width: '100%',
    opacity: 0.3,
  },
  bracket: {
    position: 'absolute',
    width: 40,
    height: 40,
  },
  topLeft: {
    top: -20,
    left: -20,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 8,
  },
  topRight: {
    top: -20,
    right: -20,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 8,
  },
  bottomLeft: {
    bottom: -20,
    left: -20,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 8,
  },
  bottomRight: {
    bottom: -20,
    right: -20,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 8,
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
    marginBottom: 16,
    letterSpacing: -0.5,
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
  getStartedButton: {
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
  getStartedText: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  skipButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

// IMPORTANT: Component name MUST be capitalized
export default OnboardingScreen1;