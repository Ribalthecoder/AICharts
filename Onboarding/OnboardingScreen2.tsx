// Create file: /Onboarding/Onboarding2.tsx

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

interface Market {
  id: string;
  name: string;
  icon: string;
}

const markets: Market[] = [
  { id: 'crypto', name: 'Crypto', icon: '₿' },
  { id: 'stocks', name: 'Stocks', icon: '📊' },
  { id: 'futures', name: 'Futures', icon: '🔄' },
  { id: 'forex', name: 'Forex', icon: '💱' },
];

const OnboardingScreen2: React.FC<Props> = ({ onNext, onSkip, onBack }) => {
  const { colors, dark } = useTheme();
  const [selectedMarkets, setSelectedMarkets] = useState<string[]>([]);

  const handleMarketSelect = (marketId: string) => {
    setSelectedMarkets(prev => {
      if (prev.includes(marketId)) {
        return prev.filter(id => id !== marketId);
      } else {
        return [...prev, marketId];
      }
    });
  };

  const handleContinue = () => {
    if (selectedMarkets.length > 0) {
      // You can save the selected markets to AsyncStorage here if needed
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
          Panel 2: Market Focus Selection
        </Text>
      </View>

      {/* Progress Indicator */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressDot, { backgroundColor: colors.accent }]} />
        <View style={[styles.progressDot, styles.activeDot, { backgroundColor: colors.accent }]} />
        <View style={[styles.progressDot, { backgroundColor: colors.outline }]} />
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            Which Market{'\n'}Do You Trade?
          </Text>
        </View>

        {/* Market Options */}
        <View style={styles.marketsContainer}>
          {markets.map((market) => (
            <TouchableOpacity
              key={market.id}
              style={[
                styles.marketOption,
                {
                  backgroundColor: selectedMarkets.includes(market.id) 
                    ? colors.accent + '20' 
                    : colors.surface,
                  borderColor: selectedMarkets.includes(market.id) 
                    ? colors.accent 
                    : colors.outline,
                }
              ]}
              onPress={() => handleMarketSelect(market.id)}
              activeOpacity={0.7}
            >
              <View style={styles.marketContent}>
                <Text style={styles.marketIcon}>{market.icon}</Text>
                <Text style={[
                  styles.marketName, 
                  { 
                    color: selectedMarkets.includes(market.id) 
                      ? colors.accent 
                      : colors.text 
                  }
                ]}>
                  {market.name}
                </Text>
              </View>
              
              {/* Selection Indicator */}
              {selectedMarkets.includes(market.id) && (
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
              backgroundColor: selectedMarkets.length > 0 ? colors.accent : colors.outline,
              opacity: selectedMarkets.length > 0 ? 1 : 0.5
            }
          ]}
          onPress={handleContinue}
          disabled={selectedMarkets.length === 0}
          activeOpacity={0.8}
        >
          <Text style={[
            styles.continueText, 
            { 
              color: selectedMarkets.length > 0 ? colors.btnText : colors.secondaryText 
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
  marketsContainer: {
    gap: 16,
  },
  marketOption: {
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
  marketContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  marketIcon: {
    fontSize: 24,
    width: 32,
    textAlign: 'center',
  },
  marketName: {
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

export default OnboardingScreen2;