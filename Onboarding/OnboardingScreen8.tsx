// Create file: /Onboarding/Onboardingscreen8.tsx

import React, { useState, useEffect } from 'react';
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

const OnboardingScreen8: React.FC<Props> = ({ onNext, onSkip, onBack }) => {
  const { colors, dark } = useTheme();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Simulate building progress
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 45) {
          clearInterval(interval);
          return 45;
        }
        return prev + 1;
      });
    }, 100);

    return () => clearInterval(interval);
  }, []);

  const ProgressCircle = () => {
    const radius = 60;
    const strokeWidth = 8;
    const normalizedRadius = radius - strokeWidth * 2;
    const circumference = normalizedRadius * 2 * Math.PI;
    const strokeDasharray = `${circumference} ${circumference}`;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
      <View style={styles.progressContainer}>
        <View style={[styles.progressCircle, { borderColor: colors.outline }]}>
          <View 
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.accent,
                transform: [{ rotate: `${(progress / 100) * 360}deg` }]
              }
            ]}
          />
          <View style={[styles.progressInner, { backgroundColor: colors.background }]}>
            <Text style={[styles.progressText, { color: colors.text }]}>
              {progress}%
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const ReviewCards = () => (
    <View style={styles.reviewsContainer}>
      <View style={[styles.reviewCard, { backgroundColor: colors.surface }]}>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Text key={star} style={[styles.star, { color: colors.accent }]}>★</Text>
          ))}
        </View>
        <Text style={[styles.reviewText, { color: colors.text }]}>
          "Finally, I can detect before it happened!"
        </Text>
      </View>

      <View style={[styles.reviewCard, styles.partialCard, { backgroundColor: colors.surface }]}>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Text key={star} style={[styles.star, { color: colors.accent }]}>★</Text>
          ))}
        </View>
        <Text style={[styles.reviewText, { color: colors.text }]}>
          "This AI is..."
        </Text>
      </View>
    </View>
  );

  const handleRateNow = () => {
    onNext();
  };

  const handleMaybeLater = () => {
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
          Panel 8: Personalizing + Reviews
        </Text>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Progress Circle */}
        <View style={styles.progressSection}>
          <ProgressCircle />
        </View>

        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            Building Your{'\n'}AI Chart Assistant...
          </Text>
        </View>

        {/* Review Cards */}
        <View style={styles.reviewsSection}>
          <ReviewCards />
        </View>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.rateButton, { backgroundColor: colors.accent }]}
          onPress={handleRateNow}
          activeOpacity={0.8}
        >
          <Text style={[styles.rateText, { color: colors.btnText }]}>
            Rate Now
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
  progressSection: {
    marginBottom: 60,
  },
  progressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 8,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  progressFill: {
    position: 'absolute',
    width: '50%',
    height: '100%',
    right: '50%',
    transformOrigin: 'right center',
  },
  progressInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  progressText: {
    fontSize: 24,
    fontWeight: '700',
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  reviewsSection: {
    width: '100%',
  },
  reviewsContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 10,
  },
  reviewCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  partialCard: {
    opacity: 0.7,
  },
  stars: {
    flexDirection: 'row',
    marginBottom: 8,
    gap: 2,
  },
  star: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  reviewText: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  bottomContainer: {
    alignItems: 'center',
    gap: 16,
  },
  rateButton: {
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
  rateText: {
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

export default OnboardingScreen8;