// Create file: /Onboarding/Onboardingscreen5.tsx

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

interface ChartFormat {
  id: string;
  name: string;
  icon: string;
}

const chartFormats: ChartFormat[] = [
  { id: 'candlestick', name: 'Candlestick', icon: '📊' },
  { id: 'line', name: 'Line', icon: '📈' },
  { id: 'heikin-ashi', name: 'Heikin Ashi', icon: '📉' },
  { id: 'bar', name: 'Bar', icon: '📊' },
  { id: 'renko', name: 'Renko', icon: '🔲' },
];

const OnboardingScreen5: React.FC<Props> = ({ onNext, onSkip, onBack }) => {
  const { colors, dark } = useTheme();
  const [selectedFormats, setSelectedFormats] = useState<string[]>([]);

  const handleFormatSelect = (formatId: string) => {
    setSelectedFormats(prev => {
      if (prev.includes(formatId)) {
        return prev.filter(id => id !== formatId);
      } else {
        return [...prev, formatId];
      }
    });
  };

  const handleContinue = () => {
    if (selectedFormats.length > 0) {
      // You can save the selected chart formats to AsyncStorage here if needed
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
          Panel 5: Chart Type Preference
        </Text>
      </View>

      {/* Progress Indicator */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressDot, { backgroundColor: colors.accent }]} />
        <View style={[styles.progressDot, { backgroundColor: colors.accent }]} />
        <View style={[styles.progressDot, { backgroundColor: colors.accent }]} />
        <View style={[styles.progressDot, { backgroundColor: colors.accent }]} />
        <View style={[styles.progressDot, styles.activeDot, { backgroundColor: colors.accent }]} />
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            Which Chart Formats{'\n'}Do You Use?
          </Text>
        </View>

        {/* Chart Format Options */}
        <View style={styles.formatsContainer}>
          {chartFormats.map((format) => (
            <TouchableOpacity
              key={format.id}
              style={[
                styles.formatOption,
                {
                  backgroundColor: selectedFormats.includes(format.id) 
                    ? colors.accent + '20' 
                    : colors.surface,
                  borderColor: selectedFormats.includes(format.id) 
                    ? colors.accent 
                    : colors.outline,
                }
              ]}
              onPress={() => handleFormatSelect(format.id)}
              activeOpacity={0.7}
            >
              <View style={styles.formatContent}>
                <Text style={styles.formatIcon}>{format.icon}</Text>
                <Text style={[
                  styles.formatName, 
                  { 
                    color: selectedFormats.includes(format.id) 
                      ? colors.accent 
                      : colors.text 
                  }
                ]}>
                  {format.name}
                </Text>
              </View>
              
              {/* Selection Indicator */}
              {selectedFormats.includes(format.id) && (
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
            styles.continueButton, 
            { 
              backgroundColor: selectedFormats.length > 0 ? colors.accent : colors.outline,
              opacity: selectedFormats.length > 0 ? 1 : 0.5
            }
          ]}
          onPress={handleContinue}
          disabled={selectedFormats.length === 0}
          activeOpacity={0.8}
        >
          <Text style={[
            styles.continueText, 
            { 
              color: selectedFormats.length > 0 ? colors.btnText : colors.secondaryText 
            }
          ]}>
            Continue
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
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 50,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  formatsContainer: {
    gap: 16,
  },
  formatOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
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
  formatContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  formatIcon: {
    fontSize: 24,
    width: 32,
    textAlign: 'center',
  },
  formatName: {
    fontSize: 18,
    fontWeight: '600',
  },
  selectionIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmark: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  bottomContainer: {
    alignItems: 'center',
    gap: 16,
  },
  continueButton: {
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
  continueText: {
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

export default OnboardingScreen5;