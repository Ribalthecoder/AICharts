// Create file: /Onboarding/Onboardingscreen6.tsx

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

const OnboardingScreen6: React.FC<Props> = ({ onNext, onSkip, onBack }) => {
  const { colors, dark } = useTheme();

  const ComparisonChart = () => (
    <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
      {/* Chart Header */}
      <View style={styles.chartHeader}>
        <View style={styles.chartColumn}>
          <Text style={[styles.chartColumnTitle, { color: colors.text }]}>Without</Text>
          <Text style={[styles.chartColumnSubtitle, { color: colors.text }]}>Chart AI</Text>
        </View>
        <View style={styles.chartColumn}>
          <Text style={[styles.chartColumnTitle, { color: colors.text }]}>With</Text>
          <Text style={[styles.chartColumnSubtitle, { color: colors.text }]}>Chart AI</Text>
        </View>
      </View>

      {/* Chart Bars */}
      <View style={styles.chartBars}>
        {/* Without AI Bar */}
        <View style={styles.barColumn}>
          <View style={[styles.barWithout, { backgroundColor: colors.lightgrey }]} />
          <Text style={[styles.barLabel, { color: colors.text }]}>Guesswork</Text>
        </View>

        {/* With AI Bar */}
        <View style={styles.barColumn}>
          <View style={[styles.barWith, { backgroundColor: colors.accent }]} />
          <Text style={[styles.barLabel, { color: colors.text }]}>Pattern alerts</Text>
          <Text style={[styles.barSubLabel, { color: colors.text }]}>Confidence zones</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={dark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.panelText, { color: colors.secondaryText }]}>
          Panel 6: Value Reveal 2 — With vs Witho...
        </Text>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            5X Higher Return Rates{'\n'}on Futures With Chart AI
          </Text>
        </View>

        {/* Comparison Chart */}
        <View style={styles.illustrationContainer}>
          <ComparisonChart />
        </View>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.tryNowButton, { backgroundColor: colors.accent }]}
          onPress={onNext}
          activeOpacity={0.8}
        >
          <Text style={[styles.tryNowText, { color: colors.btnText }]}>
            Try Now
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
  titleContainer: {
    alignItems: 'center',
    marginBottom: 80,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  illustrationContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  chartContainer: {
    width: width - 80,
    height: 300,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
  },
  chartColumn: {
    alignItems: 'center',
    flex: 1,
  },
  chartColumnTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  chartColumnSubtitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  chartBars: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 180,
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
  },
  barWithout: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginBottom: 16,
  },
  barWith: {
    width: 80,
    height: 140,
    borderRadius: 8,
    marginBottom: 16,
  },
  barLabel: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  barSubLabel: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  bottomContainer: {
    alignItems: 'center',
    gap: 16,
  },
  tryNowButton: {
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
  tryNowText: {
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

export default OnboardingScreen6;