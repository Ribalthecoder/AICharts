// Create file: /Onboarding/Onboardingscreen3.tsx

import React, { useState } from 'react';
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

interface RiskLevel {
  id: string;
  name: string;
  description?: string;
}

const riskLevels: RiskLevel[] = [
  { id: 'low', name: 'Low' },
  { id: 'medium', name: 'Medium' },
  { id: 'high', name: 'High' },
];

const OnboardingScreen3: React.FC<Props> = ({ onNext, onSkip, onBack }) => {
  const { colors, dark } = useTheme();
  const [selectedRisk, setSelectedRisk] = useState<string>('');

  const handleRiskSelect = (riskId: string) => {
    setSelectedRisk(riskId);
  };

  const handleNext = () => {
    if (selectedRisk) {
      // You can save the selected risk level to AsyncStorage here if needed
      onNext();
    }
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
          Panel 3: Trading Style + Risk Profile
        </Text>
      </View>

      {/* Progress Indicator */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressDot, { backgroundColor: colors.accent }]} />
        <View style={[styles.progressDot, { backgroundColor: colors.accent }]} />
        <View style={[styles.progressDot, styles.activeDot, { backgroundColor: colors.accent }]} />
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            Your Risk Appetite?
          </Text>
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            Your choice will help personalize your results
          </Text>
        </View>

        {/* Risk Options */}
        <View style={styles.riskContainer}>
          {riskLevels.map((risk, index) => (
            <TouchableOpacity
              key={risk.id}
              style={[
                styles.riskOption,
                {
                  backgroundColor: selectedRisk === risk.id 
                    ? colors.accent + '20' 
                    : colors.surface,
                  borderColor: selectedRisk === risk.id 
                    ? colors.accent 
                    : colors.outline,
                }
              ]}
              onPress={() => handleRiskSelect(risk.id)}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.riskName, 
                { 
                  color: selectedRisk === risk.id 
                    ? colors.accent 
                    : colors.text 
                }
              ]}>
                {risk.name}
              </Text>
              
              {/* Selection Indicator */}
              {selectedRisk === risk.id && (
                <View style={[styles.selectionIndicator, { backgroundColor: colors.accent }]}>
                  <Text style={[styles.checkmark, { color: colors.btnText }]}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[
            styles.nextButton, 
            { 
              backgroundColor: selectedRisk ? colors.accent : colors.outline,
              opacity: selectedRisk ? 1 : 0.5
            }
          ]}
          onPress={handleNext}
          disabled={!selectedRisk}
          activeOpacity={0.8}
        >
          <Text style={[
            styles.nextText, 
            { 
              color: selectedRisk ? colors.btnText : colors.secondaryText 
            }
          ]}>
            Next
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
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '400',
  },
  riskContainer: {
    gap: 20,
    paddingHorizontal: 20,
  },
  riskOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderRadius: 16,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  riskName: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    flex: 1,
  },
  selectionIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    right: 20,
  },
  checkmark: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  bottomContainer: {
    alignItems: 'center',
    gap: 16,
    marginTop: 40,
  },
  nextButton: {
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
  nextText: {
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

export default OnboardingScreen3;