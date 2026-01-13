import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { pickFile } from '../src/services/utils/filepicker';
import { pickImage } from '../src/services/utils/mediaPicker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, storage } from '../firebaseConfig';
import { loadDatasets, saveDatasets, uploadDatasetRemote } from '../src/services/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import FileSourcePicker from '../components/FileSourcePicker';
import { useTheme } from '../src/services/utils/theme';
import Icon from '../components/Icon';
import RNFS from 'react-native-fs';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

interface SelectedFile {
  uri: string;
  fileName: string;
  type: string;
}

const WelcomeScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
  const [showFilePicker, setShowFilePicker] = useState(false);
  const [pickerType, setPickerType] = useState<'image' | 'document'>('image');
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [datasetName, setDatasetName] = useState('');
  const [datasetDescription, setDatasetDescription] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFilePick = async (type: 'image' | 'document', multiple: boolean = false) => {
    setPickerType(type);

    if (type === 'document') {
      try {
        const file = await pickFile();
        if (file) {
          const selectedFile: SelectedFile = {
            uri: file.uri,
            fileName: file.name || 'document.txt',
            type: file.type || 'text/plain',
          };
          setSelectedFiles([selectedFile]);
        }
      } catch (error) {
        console.error('File picker error:', error);
        Alert.alert('Error', 'Failed to select file');
      }
    } else {
      setShowFilePicker(true);
    }
  };

  const handleSourceSelected = async (source: 'camera' | 'gallery' | 'files', multiple?: boolean) => {
    setShowFilePicker(false);

    if (source === 'files') return;

    try {
      const image = await pickImage(source);
      if (image) {
        const selectedFile: SelectedFile = {
          uri: image.uri,
          fileName: image.fileName || `image_${Date.now()}.jpg`,
          type: image.type || 'image/jpeg',
        };
        setSelectedFiles([selectedFile]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select image');
    }
  };

  const handleFilePickerCancel = () => {
    setShowFilePicker(false);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const saveLastChatState = async (chatParams: any) => {
    try {
      await AsyncStorage.setItem('last_chat_state', JSON.stringify(chatParams));
    } catch (error) {
      console.error('Error saving last chat state:', error);
    }
  };

  const createDataset = async () => {
    console.log('🔵 Create dataset button clicked');
    
    if (selectedFiles.length === 0 || !datasetName.trim()) {
      console.log('❌ Validation failed - missing files or name');
      Alert.alert('Error', 'Please enter a dataset name and select at least one file');
      return;
    }

    try {
      console.log('🔵 Starting dataset creation...');
      setUploading(true);
      const file = selectedFiles[0];
      
      const sanitizedName = datasetName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const uniqueId = `${sanitizedName}-${Date.now()}`;
      
      const fileType = file.type.startsWith('image/') ? 'image' : 'document';
      
      if (fileType === 'image') {
        console.log('🔵 Processing image file...');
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

        console.log('🔵 Uploading image to Firebase...');
        await uploadBytes(storageRef, blob);
        const downloadURL = await getDownloadURL(storageRef);

        console.log('🔵 Creating image dataset...');
       const dataset = {
          id: uniqueId,
          name: datasetName.trim(),
          description: datasetDescription.trim(),
          fileUrl: downloadURL,
          fileType: 'image' as const,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          userId: auth.currentUser?.uid || '',
          originalFileName: file.fileName
        };
        console.log('🔵 Saving image dataset...');
        const existingDatasets = await loadDatasets();
        const updatedDatasets = [dataset, ...existingDatasets];
        await saveDatasets(updatedDatasets);
        await uploadDatasetRemote(dataset);

        console.log('🔵 Dataset created successfully:', dataset.id);

        const chatParams = {
          imageUrl: downloadURL,
          datasetId: dataset.id
        };

        console.log('🔵 Saving chat state and completing welcome...');
        await saveLastChatState(chatParams);
        await AsyncStorage.setItem('welcome_completed', 'true');
        
        console.log('🔵 Navigating to Chat with params:', chatParams);
        navigation.replace('Chat', chatParams);
        
      } else {
        console.log('🔵 Processing document file...');
      const dataset = {
          id: uniqueId,
          name: datasetName.trim(),
          description: datasetDescription.trim(),
          fileUrl: file.uri,
          fileType: 'document' as const,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          userId: auth.currentUser?.uid || '',
          originalFileName: file.fileName
        };

        console.log('🔵 Saving document dataset...');
        const existingDatasets = await loadDatasets();
        const updatedDatasets = [dataset, ...existingDatasets];
        await saveDatasets(updatedDatasets);
          await Promise.all([
    saveDatasets(updatedDatasets),
    uploadDatasetRemote(dataset) // Add this line!
  ]);

        console.log('🔵 Document dataset created successfully:', dataset.id);

        const chatParams = {
          imageUrl: file.uri,
          datasetId: dataset.id,
          datasetType: 'document'
        };

        console.log('🔵 Saving document chat state and completing welcome...');
        await saveLastChatState(chatParams);
        await AsyncStorage.setItem('welcome_completed', 'true');
        
        console.log('🔵 Navigating to Chat with document params:', chatParams);
        navigation.replace('Chat', chatParams);
      }
      
    } catch (error) {
      console.error('❌ Error creating dataset:', error);
      console.error('❌ Error stack:', error.stack);
      console.error('❌ Error details:', JSON.stringify(error, null, 2));
      Alert.alert('Error', `Failed to create dataset: ${error.message || error}`);
    } finally {
      console.log('🔵 Setting uploading to false');
      setUploading(false);
    }
  };

  const skipForNow = async () => {
    console.log('🔵 Skip for now clicked');
    
    const chatParams = {
      imageUrl: '',
      datasetId: 'empty',
      datasetType: 'empty'
    };

    console.log('🔵 Saving empty chat state...');
    await saveLastChatState(chatParams);
    await AsyncStorage.setItem('welcome_completed', 'true');
    
    console.log('🔵 Navigating to Chat for skip...');
    navigation.replace('Chat', chatParams);
  };

  return (
    <>
      {showFilePicker && (
        <FileSourcePicker
          visible={showFilePicker}
          fileType={pickerType}
          allowMultiple={true}
          onSelect={handleSourceSelected}
          onCancel={handleFilePickerCancel}
        />
      )}

      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.outline }]}>
          <Text style={[styles.title, { color: colors.text }]}>Welcome to Chart AI! 🎉</Text>
        </View>

        <ScrollView style={styles.content}>
          <Text style={[styles.welcomeText, { color: colors.secondaryText }]}>
            Create your first dataset to start analyzing charts and data!
          </Text>

          <Text style={[styles.inputLabel, { color: colors.text }]}>Dataset Name</Text>
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.outline }]}
            placeholder="Enter dataset name"
            placeholderTextColor={colors.secondaryText}
            value={datasetName}
            onChangeText={setDatasetName}
          />

          <Text style={[styles.inputLabel, { color: colors.text }]}>Description (Optional)</Text>
          <TextInput
            style={[styles.input, styles.descriptionInput, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.outline }]}
            placeholder="Enter description"
            multiline
            placeholderTextColor={colors.secondaryText}
            numberOfLines={3}
            value={datasetDescription}
            onChangeText={setDatasetDescription}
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

          {selectedFiles.length > 0 && (
            <View style={styles.selectedFilesContainer}>
              <Text style={[styles.selectedFilesTitle, { color: colors.text }]}>
                Selected Files ({selectedFiles.length})
              </Text>
              {selectedFiles.map((file, index) => (
                <View key={index} style={[styles.selectedFile, { backgroundColor: colors.surface }]}>
                  <Icon
                    name={file.type.startsWith('image/') ? 'addImage' : 'insertDriveFile'}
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

        <View style={[styles.footer, { borderTopColor: colors.outline }]}>
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: colors.accent }, uploading ? styles.buttonDisabled : null]}
            onPress={createDataset}
            disabled={uploading}
          >
            <Text style={styles.createButtonText}>
              {uploading ? 'Creating...' : 'Create Dataset'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={skipForNow}
          >
            <Text style={[styles.skipButtonText, { color: colors.text }]}>
              Skip for Now
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 24,
    paddingTop: 40,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  welcomeText: {
    fontSize: 16,
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 24,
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
  footer: {
    padding: 24,
    borderTopWidth: 1,
  },
  createButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  skipButton: {
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  skipButtonText: {
    fontSize: 14,
    opacity: 0.7,
  },
});

export default WelcomeScreen;