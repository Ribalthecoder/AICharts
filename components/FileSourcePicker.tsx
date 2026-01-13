import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  Platform
} from 'react-native';

interface Props {
  visible: boolean;
  fileType: 'image' | 'document';
  allowMultiple?: boolean;
  onSelect: (source: 'camera' | 'gallery' | 'files', multiple?: boolean) => void;
  onCancel: () => void;
}

const FileSourcePicker: React.FC<Props> = ({ 
  visible, 
  fileType, 
  allowMultiple = false,
  onSelect, 
  onCancel 
}) => {
  const slideAnim = useRef(new Animated.Value(300)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 300,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideAnim]);

  if (!visible) return null;

  const renderOptions = () => {
  if (fileType === 'image') {
    // For images, only show camera and gallery options
    return (
      <>
        <TouchableOpacity
          style={styles.optionButton}
          onPress={() => onSelect('camera', false)}
        >
          <Text style={styles.optionText}>Take Photo</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.optionButton}
          onPress={() => onSelect('gallery', allowMultiple)}
        >
          <Text style={styles.optionText}>Choose from Gallery</Text>
        </TouchableOpacity>
      </>
    );
  } else {
    // For documents, show all three options
    return (
      <>
        <TouchableOpacity
          style={styles.optionButton}
          onPress={() => onSelect('camera', false)}
        >
          <Text style={styles.optionText}>Take Photo</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.optionButton}
          onPress={() => onSelect('gallery', allowMultiple)}
        >
          <Text style={styles.optionText}>Choose from Gallery</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.optionButton}
          onPress={() => onSelect('files', allowMultiple)}
        >
          <Text style={styles.optionText}>Choose File</Text>
        </TouchableOpacity>
      </>
    );
  }
};

  return (
    <View style={styles.modalContainer} pointerEvents="box-none">
      <TouchableOpacity
        style={styles.backdrop}
        activeOpacity={1}
        onPress={onCancel}
      />

      <Animated.View
        style={[
          styles.modalContent,
          { transform: [{ translateY: slideAnim }] }
        ]}
      >
        <Text style={styles.title}>
          Select File Source
        </Text>
        
        {allowMultiple && (
          <Text style={styles.subtitle}>
            You can select multiple files
          </Text>
        )}

        {renderOptions()}

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={onCancel}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    zIndex: 10000,
    elevation: 10000,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: Platform.select({ ios: 30, android: 20 }),
    zIndex: 10001, // Higher z-index than backdrop
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
  },
  optionButton: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
  },
  optionText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#333',
  },
  cancelButton: {
    marginTop: 24,
    paddingVertical: 14,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  cancelText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#ff3b30',
    fontWeight: '600',
  },
});

export default FileSourcePicker;