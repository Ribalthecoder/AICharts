// ChatBubble.tsx
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ActivityIndicator, 
  TouchableOpacity,
  Modal,
  Clipboard,
  Alert,
  Pressable,
  Animated
} from 'react-native';
import { ChatMessage } from '../src/services/types';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../src/services/utils/theme';

type ChatBubbleProps = {
  message: ChatMessage;
  isUser: boolean;
  messageIndex?: number; // Add message index
  onEdit?: (messageText: string, messageIndex: number) => void; // Updated callback
  onCopy?: (messageText: string) => void;
};

const ChatBubble: React.FC<ChatBubbleProps> = ({ message, messageIndex = 0, onEdit, onCopy }) => {
  const { colors } = useTheme();
  const [showMenu, setShowMenu] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const [scaleAnim] = useState(new Animated.Value(1));

  const handleLongPress = (event: any) => {
    console.log('🔵 Long press detected on message:', message.text);
    
    // Scale animation for press feedback
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    const { pageX, pageY } = event.nativeEvent;
    setMenuPosition({ x: pageX, y: pageY });
    setShowMenu(true);
  };

  const handleCopy = async () => {
    console.log('🔵 Copy pressed for message:', message.text);
    try {
      await Clipboard.setString(message.text);
      setShowMenu(false);
      if (onCopy) {
        onCopy(message.text);
      }
      Alert.alert('Copied', 'Message copied to clipboard', [{ text: 'OK' }]);
    } catch (error) {
      console.error('Failed to copy message:', error);
      Alert.alert('Error', 'Failed to copy message');
    }
  };

  const handleEdit = () => {
    console.log('🔵 Edit pressed for message:', message.text);
    console.log('🔵 Message index:', messageIndex);
    
    setShowMenu(false);
    if (onEdit) {
      console.log('🔵 Calling onEdit callback...');
      onEdit(message.text, messageIndex);
    } else {
      console.log('❌ onEdit callback not provided');
    }
  };

  const closeMenu = () => {
    setShowMenu(false);
  };

  return (
    <>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          onLongPress={handleLongPress}
          delayLongPress={500}
          style={[styles.container, styles.userContainer, { backgroundColor: colors.surface }]}
        >
          <Text style={[styles.userText, { color: colors.text }]}>{message.text}</Text>
          <View style={styles.messageStatus}>
            {message.isSending && <ActivityIndicator size="small" color={colors.surface} />}
            {message.isSent && <Ionicons name="checkmark-done" size={16} color={colors.surface} />}
          </View>
        </Pressable>
      </Animated.View>

      {/* Context Menu Modal */}
      <Modal
        visible={showMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <Pressable style={styles.modalOverlay} onPress={closeMenu}>
          <Animated.View 
            style={[
              styles.contextMenu, 
              { 
                backgroundColor: colors.surface,
                borderColor: colors.outline,
                shadowColor: colors.text,
                top: Math.max(10, menuPosition.y - 100),
                left: Math.max(10, Math.min(menuPosition.x - 60, 300)),
              }
            ]}
          >
            <TouchableOpacity
              style={[styles.menuOption, { borderBottomColor: colors.outline }]}
              onPress={handleCopy}
              activeOpacity={0.7}
            >
              <Ionicons name="copy-outline" size={18} color={colors.text} />
              <Text style={[styles.menuOptionText, { color: colors.text }]}>Copy</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuOption}
              onPress={handleEdit}
              activeOpacity={0.7}
            >
              <Ionicons name="create-outline" size={18} color={colors.text} />
              <Text style={[styles.menuOptionText, { color: colors.text }]}>Edit</Text>
            </TouchableOpacity>
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  userContainer: {
    alignSelf: 'flex-end',
    backgroundColor: '#7C3AED',
    borderBottomRightRadius: 2,
  },
  gptContainer: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 2,
  },
  errorGptContainer: {
    alignSelf: 'flex-start',
    backgroundColor: '#ff000050',
    borderBottomLeftRadius: 2,
  },
  userText: {
    color: 'white',
    fontSize: 16,
  },
  gptText: {
    color: '#333',
    fontSize: 16,
  },
  messageStatus: {
    marginLeft: 8,
    alignSelf: 'flex-end'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  contextMenu: {
    position: 'absolute',
    width: 120,
    borderRadius: 8,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 1000,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 10,
    borderBottomWidth: 1,
  },
  menuOptionText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

export default ChatBubble;