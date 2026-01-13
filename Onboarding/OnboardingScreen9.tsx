// Create file: /Onboarding/Onboardingscreen9.tsx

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

interface Feature {
  id: string;
  text: string;
}

const features: Feature[] = [
  { id: 'snap', text: 'Unlimited Snap-to-sight' },
  { id: 'signals', text: 'Smart Trade Signals' },
  { id: 'alerts', text: 'Real-Time Alerts' },
  { id: 'coverage', text: 'Multi-market Coverage' },
];

const OnboardingScreen9: React.FC<Props> = ({ onNext, onSkip, onBack }) => {
  const { colors, dark } = useTheme();

  const FeatureList = () => (
    <View style={styles.featuresContainer}>
      {features.map((feature) => (
        <View key={feature.id} style={styles.featureItem}>
          <View style={[styles.checkmark, { backgroundColor: colors.accent }]}>
            <Text style={[styles.checkmarkText, { color: colors.btnText }]}>✓</Text>
          </View>
          <Text style={[styles.featureText, { color: colors.text }]}>
            {feature.text}
          </Text>
        </View>
      ))}
    </View>
  );

  const handleStartTrial = () => {
    console.log('🔥 Start trial button pressed');
    onNext();
  };

  const handleContinueLimited = () => {
    console.log('🔥 Continue with limited access pressed');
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
          Panel 9: Paywall (Hard + Trial)
        </Text>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Features List */}
        <View style={styles.featuresSection}>
          <FeatureList />
        </View>

        {/* Title and Subtitle */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            Start Your Free Trial
          </Text>
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            Get Full Access to Chart AI
          </Text>
        </View>

        {/* Pricing Cards */}
        <View style={styles.pricingContainer}>
          {/* Premium Trial Card */}
          <TouchableOpacity
            style={[styles.premiumCard, { backgroundColor: colors.accent }]}
            onPress={handleStartTrial}
            activeOpacity={0.8}
          >
            <Text style={[styles.premiumText, { color: colors.btnText }]}>
              Start Free Trial
            </Text>
          </TouchableOpacity>

          {/* Limited Access Card */}
          <TouchableOpacity
            style={[styles.limitedCard, { backgroundColor: colors.accent, opacity: 0.7 }]}
            onPress={handleContinueLimited}
            activeOpacity={0.8}
          >
            <Text style={[styles.limitedText, { color: colors.btnText }]}>
              Basic Plan
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Action */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.continueButton}
          onPress={handleContinueLimited}
          activeOpacity={0.6}
        >
          <Text style={[styles.continueText, { color: colors.text }]}>
            Continue with Limited Access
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
  },
  featuresSection: {
    marginBottom: 50,
  },
  featuresContainer: {
    gap: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  featureText: {
    fontSize: 18,
    fontWeight: '500',
    flex: 1,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 36,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '400',
  },
  pricingContainer: {
    gap: 12,
  },
  premiumCard: {
    width: '100%',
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
  premiumText: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  limitedCard: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4ED5A4',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  limitedText: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  bottomContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  continueButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  continueText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

export default OnboardingScreen9;