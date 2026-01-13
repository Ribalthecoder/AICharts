import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Menu, Divider } from 'react-native-paper';
import Icon from './Icon';
import { Dataset } from '../src/services/types';
import { useTheme } from '../src/services/utils/theme';

interface DatasetCardProps {
  dataset: Dataset;
  isDeleting: boolean;
  isSelected?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  onDelete: (datasetId: string) => Promise<void>;
  onRename: (datasetId: string) => Promise<void>;
}

const DatasetCard: React.FC<DatasetCardProps> = ({ 
  dataset, 
  isDeleting,
  isSelected = false,
  onPress,
  onLongPress,
  onDelete,
  onRename
}) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const {colors} = useTheme();

  const handleDelete = async () => {
    setMenuVisible(false);
    await onDelete(dataset.id);
  };

  const handleRename = async () => {
    setMenuVisible(false);
    await onRename(dataset.id);
  };

  const formatCreationDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch (error) {
      console.warn('Error formatting date:', error);
      return 'Unknown date';
    }
  };

  return (
    <View style={[
      styles.cardContainer, 
      isDeleting && styles.disabledContainer,
      isSelected && styles.selectedContainer,
      {
        backgroundColor: colors.surface,
        borderColor: colors.outline
      }
    ]}>
      {isSelected && (
        <View style={[styles.selectionIndicator, { backgroundColor: colors.accent }]}>
          <Icon name="check" size={16} color={colors.surface} />
        </View>
      )}

      <TouchableOpacity 
        style={styles.cardContent}
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={isDeleting}
        delayLongPress={300}
      >
        <View style={[styles.datasetIcon,{backgroundColor:colors.surface}]}>
          {isDeleting ? (
            <ActivityIndicator size="small" color="#7C3AED" />
          ) : (
            <Icon 
              name={dataset.fileType === 'image' ? 'addImage' : 'insertDriveFile'} 
              size={24} 
              color={colors.accent} 
            />
          )}
        </View>
        
        <View style={styles.textContainer}>
          <View style={styles.titleRow}>
            <Text style={[styles.title,{color:colors.text}]}>{dataset.name}</Text>
            <Text style={[styles.dateText,{color:colors.text}]}>
              {formatCreationDate(dataset.createdAt)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.optionsContainer}>
        {!isDeleting && !isSelected && (
          <Menu
            visible={menuVisible}
            onDismiss={() => setMenuVisible(false)}
            anchor={
              <TouchableOpacity 
                onPress={(e) => {
                  e.stopPropagation();
                  setMenuVisible(true);
                }}
                style={styles.optionsButton}
              >
                <Icon name="threeDots" size={24} color={colors.text} />
              </TouchableOpacity>
            }>
            <Menu.Item onPress={handleRename} title="Rename" />
            <Divider />
            <Menu.Item 
              onPress={handleDelete} 
              title="Delete" 
              titleStyle={styles.deleteText}
            />
          </Menu>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eee',
    position: 'relative',
  },
  disabledContainer: {
    opacity: 0.6,
  },
  selectedContainer: {
    borderColor: '#7C3AED',
    borderWidth: 2,
  },
  selectionIndicator: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  datasetIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    flex: 1,
    marginRight: 8,
  },
  dateText: {
    fontSize: 12,
    color: '#888',
    fontWeight: '400',
  },
  optionsContainer: {
    position: 'relative',
    zIndex: 2,
  },
  optionsButton: {
    padding: 8,
    marginLeft: 8,
  },
  deleteText: {
    color: 'red',
  },
});

export default DatasetCard;