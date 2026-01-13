// components/Sidebar.tsx - UPDATED VERSION WITH FIXED DELETE LOGIC

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { Asset } from 'react-native-image-picker';
import { DocumentPickerResponse } from 'react-native-document-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from '../firebaseConfig';
import RNFS from 'react-native-fs';

import { Dataset } from '../src/services/types';
import Icon from './Icon';
import FileSourcePicker from './FileSourcePicker';
import { useTheme } from '../src/services/utils/theme';

import {
  loadDatasets,
  loadDatasetsRemote,
  saveDatasets,
  uploadDatasetRemote,
  renameDataset,
  DeleteDataset
} from '../src/services/storage';
import { pickFile, pickMultipleFiles } from '../src/services/utils/filepicker';
import { pickImage, pickMultipleImages } from '../src/services/utils/mediaPicker';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onDatasetSelect: (dataset: Dataset) => void;
  currentDatasetId?: string;
  navigation: any;
}

interface SelectedFile {
  uri: string;
  fileName: string;
  type: string;
}

interface NewDatasetState {
  name: string;
  description: string;
  files: SelectedFile[];
  fileType: '' | 'image' | 'document';
  allowMultiple: boolean;
}

// FIXED DATASET ITEM - Menu appears beside the three-dot button
const DatasetItem: React.FC<{
  dataset: Dataset;
  isDeleting: boolean;
  isSelected: boolean;
  onPress: () => void;
  onDelete: (datasetId: string) => Promise<void>;
  onRename: (datasetId: string) => Promise<void>;
  colors: any;
}> = ({ dataset, isDeleting, isSelected, onPress, onDelete, onRename, colors }) => {
  const [showMenu, setShowMenu] = useState(false);

  const handleDelete = async () => {
    Alert.alert(
      'Delete Dataset',
      `Are you sure you want to delete "${dataset.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            setShowMenu(false);
            await onDelete(dataset.id);
          }
        }
      ]
    );
  };

  const handleRename = async () => {
    setShowMenu(false);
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
      return 'Unknown date';
    }
  };

  const handleMenuPress = () => {
    console.log('🔵 Three-dot button pressed for dataset:', dataset.name);
    setShowMenu(!showMenu);
  };

  return (
    <View style={[
      styles.datasetItem,
      isSelected && { backgroundColor: colors.accent + '20', borderColor: colors.accent, borderWidth: 1 },
      { backgroundColor: isSelected ? colors.accent + '20' : colors.surface }
    ]}>
      <TouchableOpacity
        style={styles.datasetButton}
        onPress={onPress}
        disabled={isDeleting}
      >
        <View style={styles.datasetIconContainer}>
          {isDeleting ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <Icon
              name={dataset.fileType === 'image' ? 'addImage' : 'insertDriveFile'}
              size={20}
              color={colors.accent}
            />
          )}
        </View>
        <View style={styles.datasetInfo}>
          <Text style={[styles.datasetName, { color: colors.text }]} numberOfLines={1}>
            {dataset.name}
          </Text>
          <Text style={[styles.datasetDate, { color: colors.secondaryText }]} numberOfLines={1}>
            {formatCreationDate(dataset.createdAt)}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Three-dot button with relative menu positioning */}
      {!isDeleting && (
        <View style={styles.menuContainer}>
          <TouchableOpacity
            onPress={handleMenuPress}
            style={[styles.menuButton, { backgroundColor: colors.outline + '30' }]}
            activeOpacity={0.7}
          >
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: 'bold' }}>⋯</Text>
          </TouchableOpacity>

          {/* Menu that appears beside the button */}
          {showMenu && (
            <View 
              style={[
                styles.dropdownMenu, 
                { 
                  backgroundColor: colors.surface,
                  borderColor: colors.outline,
                  shadowColor: colors.text,
                }
              ]}
            >
              <TouchableOpacity 
                style={[styles.menuOption, { borderBottomColor: colors.outline }]}
                onPress={handleRename}
                activeOpacity={0.7}
              >
                <Icon name="edit" size={16} color={colors.text} />
                <Text style={[styles.menuOptionText, { color: colors.text }]}>Rename</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.menuOption, { borderBottomWidth: 0 }]}
                onPress={handleDelete}
                activeOpacity={0.7}
              >
                <Icon name="delete" size={16} color="#ff3b30" />
                <Text style={[styles.menuOptionText, { color: '#ff3b30' }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Invisible overlay to close menu when clicking outside */}
      {showMenu && (
        <TouchableOpacity
          style={styles.menuOverlay}
          onPress={() => setShowMenu(false)}
          activeOpacity={1}
        />
      )}
    </View>
  );
};

const sortDatasetsByActivity = (datasets: Dataset[]): Dataset[] => {
  return datasets.sort((a, b) => {
    const dateA = new Date(a.updatedAt || a.createdAt);
    const dateB = new Date(b.updatedAt || b.createdAt);
    return dateB.getTime() - dateA.getTime(); // This should put newer dates first
  });
};

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  onDatasetSelect,
  currentDatasetId,
  navigation,
}) => {
  const { colors } = useTheme();

  // Animation variables
  const slideAnim = useRef(new Animated.Value(-Dimensions.get('window').width * 0.85)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // State
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [showFilePicker, setShowFilePicker] = useState(false);
  const [pickerType, setPickerType] = useState<'image' | 'document'>('image');
  const [modalVisible, setModalVisible] = useState(false);
  const [newDataset, setNewDataset] = useState<NewDatasetState>({
    name: '',
    description: '',
    files: [],
    fileType: '',
    allowMultiple: false,
  });
  const [uploading, setUploading] = useState(false);
  const [deletingIds, setDeletingIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [renameModal, setRenameModal] = useState({
    visible: false,
    datasetId: '',
    currentName: '',
  });
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);

  // Animation effect
  useEffect(() => {
    if (isOpen) {
      // Slide in animation
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Slide out animation
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -Dimensions.get('window').width * 0.85,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isOpen, slideAnim, fadeAnim]);

  // Internet connectivity check
  const checkInternetConnection = async (): Promise<boolean> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch('https://www.google.com/favicon.ico', {
        method: 'HEAD',
        mode: 'no-cors',
        signal: controller.signal,
        cache: 'no-store'
      });

      clearTimeout(timeoutId);
      return true;
    } catch (error) {
      console.log('No internet connection:', error);
      return false;
    }
  };

  const showNoInternetAlert = () => {
    Alert.alert(
      'No Internet Connection',
      'Please check your internet connection and try again.',
      [{ text: 'OK', style: 'default' }]
    );
  };

  // Load datasets data function
  const loadDatasetsData = async () => {
    setIsLoading(true);
    try {
      const [savedDatasets, remoteDatasets] = await Promise.all([
        loadDatasets(),
        loadDatasetsRemote(),
      ]);

      const mergedDatasets = mergeDatasets(savedDatasets, remoteDatasets);
      const sortedDatasets = sortDatasetsByActivity(mergedDatasets);
      
      setDatasets(sortedDatasets);

      if (mergedDatasets.length > 0) {
        await saveDatasets(mergedDatasets);
      }
    } catch (error) {
      console.error('Error loading datasets:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Load datasets when sidebar opens
  useEffect(() => {
    if (isOpen) {
      loadDatasetsData();
    }
  }, [isOpen]);

  // Refresh datasets when navigation focuses (optional)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (isOpen) {
        loadDatasetsData();
      }
    });

    return unsubscribe;
  }, [navigation, isOpen]);

  const mergeDatasets = (local: Dataset[], remote: Dataset[]): Dataset[] => {
    const merged = [...local];
    remote.forEach(remoteDataset => {
      const existingIndex = merged.findIndex(d => d.id === remoteDataset.id);
      if (existingIndex === -1) {
        merged.push(remoteDataset);
      } else if (new Date(remoteDataset.updatedAt) > new Date(merged[existingIndex].updatedAt)) {
        merged[existingIndex] = remoteDataset;
      }
    });
    return merged;
  };

  // Dataset management functions
const handleDatasetPress = async (dataset: Dataset) => {
  // 🔥 PRIORITY: Immediately move selected dataset to top of list
  setDatasets(prev => {
    const otherDatasets = prev.filter(d => d.id !== dataset.id);
    return [dataset, ...otherDatasets];
  });

  // 1. Immediately navigate to the chat
  onDatasetSelect(dataset);
  onClose();

  // 2. Update the dataset's timestamp in the background
  try {
    const updatedDataset = {
      ...dataset,
      updatedAt: new Date().toISOString()
    };

    const allDatasets = await loadDatasets();
    const updatedAllDatasets = allDatasets.map(d => 
      d.id === dataset.id ? updatedDataset : d
    );
    
    await saveDatasets(updatedAllDatasets);
    
    const uid = auth.currentUser?.uid;
    if (uid) {
      const datasetRef = doc(db, 'users', uid, 'datasets', dataset.id);
      await updateDoc(datasetRef, { 
        updatedAt: serverTimestamp() 
      });
    }

    // 🔥 KEEP SELECTED DATASET AT TOP - Don't re-sort!
    setDatasets(prev => {
      const otherDatasets = prev.filter(d => d.id !== dataset.id);
      const sortedOthers = sortDatasetsByActivity(otherDatasets);
      return [updatedDataset, ...sortedOthers]; // Selected stays at top
    });

  } catch (error) {
    console.error('Error updating dataset timestamp:', error);
  }
};

  const handleDeleteDataset = async (datasetId: string) => {
    setIsCheckingConnection(true);
    const isConnected = await checkInternetConnection();
    setIsCheckingConnection(false);

    if (!isConnected) {
      showNoInternetAlert();
      return;
    }

    setDeletingIds(prev => [...prev, datasetId]);
    try {
      await DeleteDataset(datasetId);
      
      const updatedDatasets = datasets.filter(d => d.id !== datasetId);
      setDatasets(updatedDatasets);
      
       // Handle ChatScreen update in background without navigation
      if (currentDatasetId === datasetId) {
        if (updatedDatasets.length === 0) {
          // Case 1: No datasets left - just update params without navigation
          navigation.setParams({
            datasetId: 'empty',
            imageUrl: '',
            datasetType: ''
          });
        } else {
          // Case 2: Other datasets exist - update to next dataset silently
          const nextDataset = updatedDatasets[0];
          
          navigation.setParams({
            imageUrl: nextDataset.fileUrl,
            datasetId: nextDataset.id,
            datasetType: nextDataset.fileType === 'image' ? 'Image' : 'CSV',
            originalFileName: nextDataset.originalFileName || nextDataset.name
          });
        }
        // No navigation or sidebar closing - user stays in sidebar
      }
      
    } catch (error) {
      Alert.alert('Error', 'Failed to delete dataset');
    } finally {
      setDeletingIds(prev => prev.filter(id => id !== datasetId));
    }
  };

  const handleRenameDataset = async (datasetId: string) => {
    setIsCheckingConnection(true);
    const isConnected = await checkInternetConnection();
    setIsCheckingConnection(false);

    if (!isConnected) {
      showNoInternetAlert();
      return;
    }

    const dataset = datasets.find(d => d.id === datasetId);
    if (!dataset) return;
    setRenameModal({ visible: true, datasetId: dataset.id, currentName: dataset.name });
  };

  const handleRenameModalSave = async () => {
    setIsCheckingConnection(true);
    const isConnected = await checkInternetConnection();
    setIsCheckingConnection(false);

    if (!isConnected) {
      showNoInternetAlert();
      return;
    }

    try {
      const updatedDatasets = await renameDataset(
        renameModal.datasetId,
        renameModal.currentName
      );
      setDatasets(updatedDatasets);
      setRenameModal({ visible: false, datasetId: '', currentName: '' });
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Failed to rename dataset');
    }
  };

  const handleAddDataset = () => {
    setModalVisible(true);
  };

  // File handling functions
  const handleFilePick = async (type: 'image' | 'document', multiple: boolean = false) => {
    setPickerType(type);
    setNewDataset(prev => ({ ...prev, allowMultiple: multiple, fileType: type }));

    if (type === 'document') {
      try {
        let files: DocumentPickerResponse[] = [];

        if (multiple) {
          files = await pickMultipleFiles(10);
        } else {
          const file = await pickFile();
          if (file) files = [file];
        }

        if (files.length === 0) return;

        const selectedFiles: SelectedFile[] = files.map(file => ({
          uri: file.uri,
          fileName: file.name || 'document.txt',
          type: file.type || 'text/plain',
        }));

        setNewDataset(prev => ({
          ...prev,
          files: selectedFiles,
          fileType: 'document',
        }));
      } catch (error) {
        console.error('File picker error:', error);
        Alert.alert('Error', 'Failed to select file(s)');
      }
    } else {
      setShowFilePicker(true);
    }
  };

  const handleSourceSelected = async (source: 'camera' | 'gallery' | 'files', multiple?: boolean) => {
    setShowFilePicker(false);

    if (source === 'files') return;

    try {
      let selectedFiles: SelectedFile[] = [];

      if (multiple && source === 'gallery') {
        const images = await pickMultipleImages(source, 10);
        selectedFiles = images.map(img => ({
          uri: img.uri,
          fileName: img.fileName || `image_${Date.now()}.jpg`,
          type: img.type || 'image/jpeg',
        }));
      } else {
        const image = await pickImage(source);
        if (image) {
          selectedFiles = [{
            uri: image.uri,
            fileName: image.fileName || `image_${Date.now()}.jpg`,
            type: image.type || 'image/jpeg',
          }];
        }
      }

      if (selectedFiles.length > 0) {
        setNewDataset(prev => ({
          ...prev,
          files: selectedFiles,
          fileType: 'image',
        }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select image(s)');
    }
  };

  const handleFilePickerCancel = () => {
    setShowFilePicker(false);
  };

  const removeFile = (index: number) => {
    setNewDataset(prev => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index),
    }));
  };

  // Upload dataset function
  const uploadDataset = async () => {
    if (newDataset.files.length === 0 || !newDataset.fileType || !newDataset.name.trim()) {
      Alert.alert('Error', 'Please fill all fields and select at least one file');
      return;
    }

    setIsCheckingConnection(true);
    const isConnected = await checkInternetConnection();
    setIsCheckingConnection(false);

    if (!isConnected) {
      showNoInternetAlert();
      return;
    }

    try {
      setUploading(true);
      const file = newDataset.files[0];

      // Create meaningful ID and use actual name
      const datasetName = newDataset.name.trim();
      const sanitizedName = datasetName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const uniqueId = `${sanitizedName}-${Date.now()}`;

      if (newDataset.fileType === 'document') {
        let persistentFileUrl = file.uri;

        const dataset: Dataset = {
          id: uniqueId,
          name: datasetName,
          description: newDataset.description.trim(),
          fileUrl: persistentFileUrl,
          fileType: 'document',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          userId: '',
          originalFileName: file.fileName
        };

        const updatedDatasets = [dataset, ...datasets];
        setDatasets(updatedDatasets);
        await saveDatasets(updatedDatasets);

        navigation.navigate('Chat', {
          imageUrl: persistentFileUrl,
          datasetId: dataset.id,
          originalFileName: file.fileName,
          datasetType: 'document'
        });
      } else {
        // Handle image upload (Firebase implementation)
        let blob;
        if (file.uri.startsWith('content://')) {
          const base64Data = await RNFS.readFile(file.uri, 'base64');
          blob = new Blob([base64Data], { type: file.type || 'application/octet-stream' });
        } else {
          const fileUri = file.uri.startsWith('file://') ? file.uri : `file://${file.uri}`;
          const response = await fetch(fileUri);
          blob = await response.blob();
        }

        const fileExt = file.fileName.split('.').pop() || 'jpg';
        const fileName = `datasets/${Date.now()}.${fileExt}`;
        const storageRef = ref(storage, fileName);

        await uploadBytes(storageRef, blob);
        const downloadURL = await getDownloadURL(storageRef);

        const dataset: Dataset = {
          id: uniqueId,
          name: datasetName,
          description: newDataset.description.trim(),
          fileUrl: downloadURL,
          fileType: 'image',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          userId: '',
          originalFileName: file.fileName
        };

        const updatedDatasets = [dataset, ...datasets];
        setDatasets(updatedDatasets);

        await Promise.all([
          saveDatasets(updatedDatasets),
          uploadDatasetRemote(dataset)
        ]);

        navigation.navigate('Chat', {
          imageUrl: downloadURL,
          datasetId: dataset.id
        });
      }

      // Reset form
      setModalVisible(false);
      onClose(); // Close sidebar after creating dataset
      setNewDataset({
        name: '',
        description: '',
        files: [],
        fileType: '',
        allowMultiple: false
      });

    } catch (error) {
      console.error('Upload failed:', error);
      Alert.alert('Error', error.message || 'Failed to upload dataset');
    } finally {
      setUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      visible={isOpen}
      transparent={true}
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <TouchableOpacity
          style={styles.overlayTouchable}
          activeOpacity={1}
          onPress={onClose}
        />
        
        <Animated.View
          style={[
            styles.sidebar,
            { backgroundColor: colors.surface },
            {
              transform: [{ translateX: slideAnim }]
            }
          ]}
        >
          {/* App Title */}
          <View style={styles.appTitleSection}>
            <Text style={[styles.appTitle, { color: colors.text }]}>
              AICharts
            </Text>
            
            {/* Close button in top right */}
            <TouchableOpacity
              style={styles.topCloseButton}
              onPress={onClose}
            >
              <Icon name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* NEW DESIGN: Add Dataset Button */}
          <View style={styles.buttonSection}>
            <TouchableOpacity
              style={[styles.newDatasetButton, { backgroundColor: colors.accent }]}
              onPress={handleAddDataset}
            >
              <Icon name="add" size={20} color={colors.surface} />
              <Text style={[styles.newDatasetText, { color: colors.surface }]}>
                New Dataset
              </Text>
            </TouchableOpacity>
          </View>

          {/* Loading Overlay */}
          {isCheckingConnection && (
            <View style={styles.loadingOverlay}>
              <View style={[styles.loadingOverlayContent, { backgroundColor: colors.surface }]}>
                <ActivityIndicator size="large" color={colors.accent} />
                <Text style={[styles.loadingOverlayText, { color: colors.text }]}>
                  Checking connection...
                </Text>
              </View>
            </View>
          )}

          {/* Datasets List */}
          <ScrollView
            style={styles.datasetsList}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.datasetsContent}
          >
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.accent} />
                <Text style={[styles.loadingText, { color: colors.secondaryText }]}>
                  Loading datasets...
                </Text>
              </View>
            ) : datasets.length === 0 ? (
              <View style={styles.emptyState}>
                <Icon name="folder" size={48} color={colors.accent} />
                <Text style={[styles.emptyText, { color: colors.text }]}>
                  No datasets yet
                </Text>
                <Text style={[styles.emptySubtext, { color: colors.secondaryText }]}>
                  Create your first dataset to get started
                </Text>
              </View>
            ) : (
              datasets.map((dataset) => (
                <DatasetItem
                  key={dataset.id}
                  dataset={dataset}
                  isDeleting={deletingIds.includes(dataset.id)}
                  isSelected={currentDatasetId === dataset.id}
                  onPress={() => handleDatasetPress(dataset)}
                  onDelete={handleDeleteDataset}
                  onRename={handleRenameDataset}
                  colors={colors}
                />
              ))
            )}
          </ScrollView>

          {/* User Profile Button at Bottom */}
          <View style={[styles.profileSection, { borderTopColor: colors.outline }]}>
            <TouchableOpacity
              style={[styles.profileButton, { backgroundColor: colors.surface }]}
              onPress={() => {
                onClose(); // Close sidebar first
                navigation.navigate('Settings');
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.profileAvatar, { backgroundColor: colors.accent }]}>
                <Icon name="person" size={24} color={colors.surface} />
              </View>
              <View style={styles.profileInfo}>
                <Text style={[styles.profileName, { color: colors.text }]}>
                  {auth.currentUser?.displayName || 'User'}
                </Text>
                <Text style={[styles.profileEmail, { color: colors.secondaryText }]}>
                  {auth.currentUser?.email || 'Anonymous User'}
                </Text>
              </View>
              <Icon name="settings" size={20} color={colors.secondaryText} />
            </TouchableOpacity>
          </View>

          {/* Rename Modal */}
          <Modal
            visible={renameModal.visible}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setRenameModal({ visible: false, datasetId: '', currentName: '' })}
          >
            <View style={styles.renameModalBackdrop}>
              <View style={[styles.renameModalContainer, { backgroundColor: colors.surface }]}>
                <Text style={[styles.renameModalTitle, { color: colors.text }]}>Rename Dataset</Text>
                <TextInput
                  style={[styles.renameModalInput, { color: colors.text, borderColor: colors.outline }]}
                  value={renameModal.currentName}
                  onChangeText={(text) => setRenameModal((prev: any) => ({ ...prev, currentName: text }))}
                  autoFocus
                />
                <View style={styles.renameModalButtons}>
                  <TouchableOpacity
                    style={[styles.renameModalButton, { backgroundColor: colors.outline }]}
                    onPress={() => setRenameModal({ visible: false, datasetId: '', currentName: '' })}
                  >
                    <Text style={[styles.renameModalButtonText, { color: colors.text }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.renameModalButton, { backgroundColor: colors.accent }]}
                    onPress={handleRenameModalSave}
                    disabled={isCheckingConnection}
                  >
                    {isCheckingConnection ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text style={[styles.renameModalButtonText, { color: 'white' }]}>Save</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>

          {/* Add Dataset Modal */}
          <Modal
            visible={modalVisible}
            animationType="slide"
            transparent={false}
            onRequestClose={() => setModalVisible(false)}
          >
            {/* File Source Picker */}
            {showFilePicker && (
              <FileSourcePicker
                visible={showFilePicker}
                fileType={pickerType}
                allowMultiple={true}
                onSelect={handleSourceSelected}
                onCancel={handleFilePickerCancel}
              />
            )}

            <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
              <View style={[styles.modalHeader, { borderBottomColor: colors.outline }]}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>New Dataset</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Icon name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalContent}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Dataset Name</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.outline }]}
                  placeholder="Enter dataset name"
                  placeholderTextColor={colors.secondaryText}
                  value={newDataset.name}
                  onChangeText={(text) => setNewDataset({ ...newDataset, name: text })}
                />

                <Text style={[styles.inputLabel, { color: colors.text }]}>Description (Optional)</Text>
                <TextInput
                  style={[styles.input, styles.descriptionInput, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.outline }]}
                  placeholder="Enter description"
                  multiline
                  placeholderTextColor={colors.secondaryText}
                  numberOfLines={3}
                  value={newDataset.description}
                  onChangeText={(text) => setNewDataset({ ...newDataset, description: text })}
                />

                <Text style={[styles.inputLabel, { color: colors.text }]}>Upload Files</Text>
                <View style={styles.uploadSection}>
                  <View style={styles.uploadButtons}>
                    <TouchableOpacity
                      style={[styles.uploadButton, { backgroundColor: colors.surface, borderColor: colors.outline }]}
                      onPress={() => handleFilePick('image', true)}
                      activeOpacity={0.7}
                    >
                      <Icon name="addImage" size={24} color={colors.secondaryText} />
                      <Text style={[styles.uploadButtonText, { color: colors.secondaryText }]}>Images</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.uploadButton, { backgroundColor: colors.surface, borderColor: colors.outline }]}
                      onPress={() => handleFilePick('document', true)}
                      activeOpacity={0.7}
                    >
                      <Icon name="insertDriveFile" size={24} color={colors.secondaryText} />
                      <Text style={[styles.uploadButtonText, { color: colors.secondaryText }]}>Files</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {newDataset.files.length > 0 && (
                  <View style={styles.selectedFilesContainer}>
                    <Text style={[styles.selectedFilesTitle, { color: colors.text }]}>
                      Selected Files ({newDataset.files.length})
                    </Text>
                    {newDataset.files.map((file, index) => (
                      <View key={index} style={[styles.selectedFile, { backgroundColor: colors.surface }]}>
                        <Icon
                          name={newDataset.fileType === 'image' ? 'addImage' : 'insertDriveFile'}
                          size={20}
                          color={colors.secondaryText}
                        />
                        <Text style={[styles.selectedFileName, { color: colors.secondaryText }]} numberOfLines={1}>
                          {file.fileName}
                        </Text>
                        <TouchableOpacity
                          onPress={() => removeFile(index)}
                          style={[styles.removeFileButton, { backgroundColor: colors.surface }]}
                        >
                          <Icon name="close" size={16} color={colors.secondaryText} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>

              <View style={[styles.modalFooter, { borderTopColor: colors.outline }]}>
                <TouchableOpacity
                  style={[styles.saveButton, { backgroundColor: colors.accent }, (uploading || isCheckingConnection) ? styles.saveButtonDisabled : null]}
                  onPress={uploadDataset}
                  disabled={uploading || isCheckingConnection}
                >
                  {uploading ? (
                    <Text style={styles.saveButtonText}>Uploading...</Text>
                  ) : isCheckingConnection ? (
                    <Text style={styles.saveButtonText}>Checking connection...</Text>
                  ) : (
                    <Text style={styles.saveButtonText}>
                      Save Dataset{newDataset.files.length > 1 ? 's' : ''}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </Modal>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  profileSection: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  profileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 12,
    opacity: 0.8,
  },
  // UPDATED STYLES FOR BESIDE-BUTTON MENU
  menuContainer: {
    position: 'relative',
    zIndex: 1000,
  },
  dropdownMenu: {
    position: 'absolute',
    top: 0,
    right: 40, // Position it to the left of the button
    width: 120,
    borderRadius: 8,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 1001,
  },
  menuOverlay: {
    position: 'absolute',
    top: -1000,
    left: -1000,
    right: -1000,
    bottom: -1000,
    zIndex: 999,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
    borderBottomWidth: 1,
  },
  menuOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  menuButton: {
    padding: 8,
    borderRadius: 20,
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  overlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '85%',
    paddingTop: 60,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  appTitleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    position: 'relative',
  },
  appTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  buttonSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  newDatasetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  newDatasetText: {
    fontSize: 16,
    fontWeight: '600',
  },
  topCloseButton: {
    position: 'absolute',
    right: 20,
    top: 0,
    padding: 8,
  },
  datasetsList: {
    flex: 1,
  },
  datasetsContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  datasetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    position: 'relative',
  },
  datasetButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  datasetIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  datasetInfo: {
    flex: 1,
  },
  datasetName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  datasetDate: {
    fontSize: 12,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingOverlayContent: {
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  loadingOverlayText: {
    marginTop: 10,
    fontSize: 16,
  },
  renameModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  renameModalContainer: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    width: '80%',
  },
  renameModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  renameModalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
  },
  renameModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  renameModalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 5,
    alignItems: 'center',
  },
  renameModalButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  descriptionInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  uploadSection: {
    marginTop: 8,
  },
  uploadButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  uploadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: 'dashed',
    gap: 8,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  selectedFilesContainer: {
    marginTop: 16,
  },
  selectedFilesTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  selectedFile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
  },
  selectedFileName: {
    flex: 1,
    fontSize: 14,
  },
  removeFileButton: {
    padding: 4,
    borderRadius: 4,
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
  },
  saveButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default Sidebar;