// Create file: /Onboarding/Onboardingscreen4.tsx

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

const OnboardingScreen4: React.FC<Props> = ({ onNext, onSkip, onBack }) => {
  const { colors, dark } = useTheme();

  const ChartComparison = () => (
    <View style={styles.chartComparisonContainer}>
      {/* Raw Chart */}
      <View style={styles.chartSection}>
        <View style={[styles.rawChart, { backgroundColor: colors.surface }]}>
          {/* Gray bars representing raw chart */}
          <View style={styles.chartBars}>
            <View style={[styles.bar, styles.bar1, { backgroundColor: colors.lightgrey }]} />
            <View style={[styles.bar, styles.bar2, { backgroundColor: colors.lightgrey }]} />
            <View style={[styles.bar, styles.bar3, { backgroundColor: colors.lightgrey }]} />
            <View style={[styles.bar, styles.bar4, { backgroundColor: colors.lightgrey }]} />
            <View style={[styles.bar, styles.bar5, { backgroundColor: colors.lightgrey }]} />
          </View>
        </View>
        <Text style={[styles.chartLabel, { color: colors.text }]}>Raw Chart</Text>
      </View>

      {/* Arrow */}
      <View style={styles.arrowContainer}>
        <Text style={[styles.arrow, { color: colors.text }]}>→</Text>
      </View>

      {/* AI-Enhanced Chart */}
      <View style={styles.chartSection}>
        <View style={[styles.enhancedChart, { backgroundColor: colors.surface }]}>
          {/* Green bars with upward trend */}
          <View style={styles.chartBars}>
            <View style={[styles.bar, styles.bar1, { backgroundColor: colors.accent }]} />
            <View style={[styles.bar, styles.bar2, { backgroundColor: colors.accent }]} />
            <View style={[styles.bar, styles.bar3, { backgroundColor: colors.accent }]} />
            <View style={[styles.bar, styles.bar4, { backgroundColor: colors.accent }]} />
            <View style={[styles.bar, styles.bar5, { backgroundColor: colors.accent }]} />
          </View>
          
          {/* Upward trending arrow */}
          <View style={styles.trendArrow}>
            <Text style={[styles.trendArrowIcon, { color: colors.accent }]}>↗</Text>
          </View>
        </View>
        <Text style={[styles.chartLabel, { color: colors.text }]}>AI-enhanced version</Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={dark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />

      {/* Main Content */}
      <View style={styles.content}>
        {/* Title Section */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            Turn Any Chart{'\n'}into a Smart Signal
          </Text>
          
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            AI-backed traders saw 38%{'\n'}higher returns. (CFA Institute, 2023)
          </Text>
        </View>

        {/* Chart Comparison */}
        <View style={styles.illustrationContainer}>
          <ChartComparison />
        </View>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.showMeButton, { backgroundColor: colors.accent }]}
          onPress={onNext}
          activeOpacity={0.8}
        >
          <Text style={[styles.showMeText, { color: colors.btnText }]}>
            Show Me How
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
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '400',
  },
  illustrationContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  chartComparisonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: width - 60,
  },
  chartSection: {
    alignItems: 'center',
    flex: 1,
  },
  rawChart: {
    width: 120,
    height: 100,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  enhancedChart: {
    width: 120,
    height: 100,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 60,
    gap: 4,
  },
  bar: {
    width: 12,
    borderRadius: 2,
  },
  bar1: {
    height: 20,
  },
  bar2: {
    height: 35,
  },
  bar3: {
    height: 25,
  },
  bar4: {
    height: 45,
  },
  bar5: {
    height: 50,
  },
  trendArrow: {
    position: 'absolute',
    top: 15,
    right: 15,
  },
  trendArrowIcon: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  arrowContainer: {
    paddingHorizontal: 20,
  },
  arrow: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  chartLabel: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  bottomContainer: {
    alignItems: 'center',
    gap: 16,
  },
  showMeButton: {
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
  showMeText: {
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

export default OnboardingScreen4;