// components/AIChatBubble.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { ChatMessage } from '../src/services/types';
import { useTheme } from '../src/services/utils/theme';
interface AIChatBubbleProps {
  message: ChatMessage;
  onRetry?: () => void;
}

const AIChatBubble: React.FC<AIChatBubbleProps> = ({ 
  message, 
  onRetry 
}) => {
  const { width } = useWindowDimensions();
  const maxBubbleWidth = width * 0.8; // 80% of screen width
  const {colors} = useTheme();

  return (
    
    <View style={[styles.container,{backgroundColor:colors.surface}] }>
      <View style={[
        styles.bubble, 
        message.isError && styles.errorBubble,
        { maxWidth: maxBubbleWidth }, {backgroundColor:colors.surface}
      ]}>
        <View style={[styles.messageContainer, {backgroundColor:colors.surface}]}>
          <Text style={[styles.text,{color:colors.text}, message.isError && styles.errorText,  ]}>
            {message.text}
          </Text>
          
          {message.isError && (
            <TouchableOpacity 
              onPress={onRetry} 
              style={styles.retryButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icon name="refresh" size={20} color="#d32f2f" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
     backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    maxWidth: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2
  },
  bubble: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderBottomLeftRadius: 0,
    padding: 12,
    flexShrink: 1, // Allow bubble to shrink if needed
  },
  errorBubble: {
    backgroundColor: '#f4433640',
  },
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap', // Allow content to wrap
    flexShrink: 1, // Allow container to shrink
  },
  text: {
    color: '#333',
    fontSize: 16,
    flexShrink: 1, // Allow text to shrink and wrap
    marginRight: 8,
    flexWrap: 'wrap', // Ensure text wraps
  },
  errorText: {
    color: '#d32f2f',
  },
  retryButton: {
    marginLeft: 9,
    alignSelf: 'flex-end', // Align retry button properly
  },
});

export default AIChatBubble;