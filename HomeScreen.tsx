// HomeScreen.tsx - Simplified (Dataset management moved to ChatScreen sidebar)

import React, { useState, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import {
  SafeAreaView,
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Text,
  ActivityIndicator,
} from 'react-native';

import { Dataset } from './src/services/types';
import Icon from './components/Icon';
import { loadDatasets } from './src/services/storage';
import { useTheme } from './src/services/utils/theme';



const HomeScreen = ({ navigation }: { navigation: any }) => {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { colors } = useTheme();

  // Load datasets
  useEffect(() => {
    const initializeDatasets = async () => {
      try {
        const savedDatasets = await loadDatasets();
        const sortedDatasets = sortDatasetsByActivity(savedDatasets);
        setDatasets(sortedDatasets);
      } catch (error) {
        console.error('Error loading datasets:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeDatasets();
  }, []);

  // Refresh datasets when screen comes into focus
  const sortDatasetsByActivity = (datasets: Dataset[]): Dataset[] => {
  return datasets.sort((a, b) => {
    const dateA = new Date(a.updatedAt || a.createdAt);
    const dateB = new Date(b.updatedAt || b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });
};
  useFocusEffect(
    useCallback(() => {
      const refreshDatasets = async () => {
        const savedDatasets = await loadDatasets();
        const sortedDatasets = sortDatasetsByActivity(savedDatasets);
        setDatasets(sortedDatasets);
      };
      refreshDatasets();
    }, [])
  );

  // Navigate to dataset
  const handleDatasetPress = (dataset: Dataset) => {
    navigation.navigate('Chat', {
      imageUrl: dataset.fileUrl,
      datasetId: dataset.id,
      datasetType: dataset.fileType === 'image' ? 'Image' : 'CSV',
    });
  };

  // Navigate to ChatScreen (manage datasets in sidebar)
  const handleManageDatasets = () => {
    navigation.navigate('Chat', {
      openSidebar: true, // Flag to open sidebar immediately
    });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.loadingText, { color: colors.text }]}>Loading datasets...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Your Datasets</Text>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => navigation.navigate('Settings')}
        >
          <Icon name="settings" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.datasetsContainer}>
        {datasets.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon name="folder" size={64} color={colors.accent} />
            <Text style={[styles.emptyText, { color: colors.text }]}>No datasets yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.secondaryText }]}>
              Create your first dataset to get started
            </Text>
            <TouchableOpacity
              style={[styles.manageButton, { backgroundColor: colors.accent }]}
              onPress={handleManageDatasets}
            >
              <Icon name="add" size={20} color={colors.surface} />
              <Text style={[styles.manageButtonText, { color: colors.surface }]}>
                Create Dataset
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Dataset Grid */}
            <View style={styles.datasetsGrid}>
              {datasets.slice(0, 6).map((dataset) => (
                <TouchableOpacity
                  key={dataset.id}
                  style={[styles.datasetPreview, { backgroundColor: colors.surface, borderColor: colors.outline }]}
                  onPress={() => handleDatasetPress(dataset)}
                >
                  <View style={[styles.previewIcon, { backgroundColor: colors.accent + '20' }]}>
                    <Icon
                      name={dataset.fileType === 'image' ? 'addImage' : 'insertDriveFile'}
                      size={24}
                      color={colors.accent}
                    />
                  </View>
                  <Text style={[styles.previewName, { color: colors.text }]} numberOfLines={2}>
                    {dataset.name}
                  </Text>
                  <Text style={[styles.previewDate, { color: colors.secondaryText }]}>
                    {new Date(dataset.createdAt).toLocaleDateString()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Manage Datasets Button */}
            <TouchableOpacity
              style={[styles.manageAllButton, { backgroundColor: colors.surface, borderColor: colors.accent }]}
              onPress={handleManageDatasets}
            >
              <Icon name="settings" size={20} color={colors.accent} />
              <Text style={[styles.manageAllText, { color: colors.accent }]}>
                Manage All Datasets
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  settingsButton: {
    padding: 8,
  },
  datasetsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 16,
    marginTop: 8,
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 24,
  },
  manageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  manageButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  datasetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 32,
  },
  datasetPreview: {
    width: '47%',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  previewIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  previewName: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  previewDate: {
    fontSize: 12,
    textAlign: 'center',
  },
  manageAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  manageAllText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default HomeScreen;