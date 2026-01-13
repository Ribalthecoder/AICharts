import React, { useState, useEffect, useRef } from 'react';
import RNFS from 'react-native-fs'; // Add this import
import { Alert } from 'react-native';
import DocumentPicker, { DocumentPickerResponse } from 'react-native-document-picker';
import { launchCamera, launchImageLibrary, MediaType, PhotoQuality } from 'react-native-image-picker';
import Sidebar from './components/SideBar';
import { Dataset, SelectedFile } from './src/services/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { pickFile, pickMultipleFiles } from './src/services/utils/filepicker';
import { pickImage } from './src/services/utils/mediaPicker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, storage } from './firebaseConfig';
import { loadDatasets, saveDatasets, uploadDatasetRemote } from './src/services/storage';
import { generateChartSystemPrompt, ChartAnalysisPrompt, createEnhancedPrompt} from './src/services/utils/systemPrompt';
import { saveChat, loadChat, saveChatToFirebase} from './src/services/storage';
import {FileAttachment,formatFileSize,cleanupFileUrls,isImageFile, AnalyzeFileDependencies,} from './src/services/utils/fileattach';
import { View, Text, TextInput, ScrollView, StyleSheet, TouchableOpacity, Image, KeyboardAvoidingView, Platform, Dimensions, AppState, Modal, SafeAreaView, BackHandler,} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from './App';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import ChatBubble from './components/ChatBubble';
import AIChatBubble from './components/AIChatBubble';
import FileSourcePicker from './components/FileSourcePicker';
import { useTheme } from './src/services/utils/theme';
import Icon from './components/Icon';
import { BarChartComponent, LineChartComponent, StackedBarChartComponent, PieChartComponent, extractChartDataFromResponse } from './components/ChartComponents';
import { openCamera, openGallery, openDocumentPicker, processSelectedFile, convertImageToBase64 } from './src/services/utils/mediaPicker';
import {styles} from './src/services/utils/chatScreensStyles';
import { Animated } from 'react-native';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;
interface ReactNativeFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

interface ChatMessage {
  [x: string]: any;
  text: string;
  isUser: boolean;
  isError?: boolean;
  isSending?: boolean;
  isSent?: boolean;
  chartData?: any;
}

interface StoredChat {
  messages: ChatMessage[];
  history: any[];
  hasAnalyzed: boolean;
  updatedAt?: string;
}

const { width } = Dimensions.get('window');
const LoadingBubble = ({ colors }: { colors: any }) => {
  const [dotOpacity1] = useState(new Animated.Value(0.3));
  const [dotOpacity2] = useState(new Animated.Value(0.3));
  const [dotOpacity3] = useState(new Animated.Value(0.3));

  useEffect(() => {
    const createAnimation = (animatedValue: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(animatedValue, {
            toValue: 1,
            duration: 600,
            delay,
            useNativeDriver: true,
          }),
          Animated.timing(animatedValue, {
            toValue: 0.3,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
    };

    const animation1 = createAnimation(dotOpacity1, 0);
    const animation2 = createAnimation(dotOpacity2, 200);
    const animation3 = createAnimation(dotOpacity3, 400);

    animation1.start();
    animation2.start();
    animation3.start();

    return () => {
      animation1.stop();
      animation2.stop();
      animation3.stop();
    };
  }, []);

  return (
    <View style={styles.messageContainer}>
      <View style={[styles.aiMessageBubble, { backgroundColor: colors.surface }]}>
        <View style={styles.loadingContainer}>
          <Animated.View 
            style={[
              styles.loadingDot, 
              { backgroundColor: colors.accent, opacity: dotOpacity1 }
            ]} 
          />
          <Animated.View 
            style={[
              styles.loadingDot, 
              { backgroundColor: colors.accent, opacity: dotOpacity2 }
            ]} 
          />
          <Animated.View 
            style={[
              styles.loadingDot, 
              { backgroundColor: colors.accent, opacity: dotOpacity3 }
            ]} 
          />
        </View>
      </View>
    </View>
  );
};
const ChatScreen: React.FC<Props> = ({ route }) => {
  const [showFilePicker, setShowFilePicker] = useState(false);
  const { imageUrl, datasetId, datasetType = 'Image' } = route.params || {};
  const scrollViewRef = useRef<ScrollView>(null);
  const navigation = useNavigation();
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [pickerType, setPickerType] = useState<'image' | 'document'>('image');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [uploadedFile, setUploadedFile] = useState<ReactNativeFile | null>(null);
  const [input, setInput] = useState('');
  const [chatHistory, setChatHistory] = useState<any[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedData, setExpandedData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [chartData, setChartData] = useState(null);
  const screenWidth = Dimensions.get('window').width;
  const [attachedFiles, setAttachedFiles] = useState<FileAttachment[]>([]);
  const { colors, dark } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentDataset, setCurrentDataset] = useState<Dataset | null>(null);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [isWaitingForResponse, setIsWaitingForResponse] = useState(false);
  const [newDataset, setNewDataset] = useState({
    name: '',
    description: '',
    files: [],
    fileType: '',
    allowMultiple: false,
  });
  const [uploading, setUploading] = useState(false);
  const initialDatasetId = route?.params?.datasetId;
  const [uploadedFileId, setUploadedFileId] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [isExiting, setIsExiting] = useState(false);
  const resetToEmptyState = () => {
    setMessages([]);
    setChatHistory([]);
    setCurrentDataset(null);
    setAttachedFiles([]);
    setUploadedFileId(null);
    setThreadId(null);
    console.log('🔄 Reset to empty state');
  };
  const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

  useEffect(() => {
    // Reset when navigating to empty state
    if (initialDatasetId === 'empty') {
      resetToEmptyState();
    }
  }, [initialDatasetId]);
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        // Fire and forget the save operation
        handleExitSave().catch(() => { });
        return false; // Must return synchronously
      }
    );
    return () => backHandler.remove();
  }, [messages, chatHistory]);
  useEffect(() => {
    const updateCurrentDataset = async () => {
      if (currentDataset?.id) {
        try {
          const datasets = await loadDatasets();
          const updatedDataset = datasets.find(d => d.id === currentDataset.id);
          if (updatedDataset && updatedDataset.name !== currentDataset.name) {
            setCurrentDataset(updatedDataset);
            console.log('📝 Dataset name updated:', updatedDataset.name);
          }
        } catch (error) {
          console.error('Error updating current dataset:', error);
        }
      }
    };

    // Check for updates when sidebar closes
    if (!isSidebarOpen && currentDataset?.id) {
      updateCurrentDataset();
    }
  }, [isSidebarOpen, currentDataset?.id]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', async (e) => {
      // Create a custom prevention flag
      let allowNavigation = false;

      // Start the save process
      const savePromise = handleExitSave().finally(() => {
        allowNavigation = true;
      });

      // Immediately dispatch a delayed navigation action
      setTimeout(() => {
        if (allowNavigation) {
          navigation.dispatch(e.data.action);
        }
      }, 100);

      // Return without dispatching immediately
      return;
    });

    return unsubscribe;
  }, [navigation, messages, chatHistory]);

  useEffect(() => {
    const handleAppStateChange = async (nextAppState: string) => {
      if (nextAppState === 'background') {
        await handleExitSave();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [messages, chatHistory]);
  useEffect(() => {
    // Save current chat state when screen loads
    const saveChatState = async () => {
      try {
        const chatParams = {
          imageUrl: route.params?.imageUrl || '',
          datasetId: route.params?.datasetId || '',
          datasetType: route.params?.datasetType || '',
          userId: route.params?.userId || '',
          showCreateModal: route.params?.showCreateModal || false,
        };

        // Only save if we have a valid dataset
        if (chatParams.datasetId && chatParams.datasetId !== 'empty') {
          await AsyncStorage.setItem('last_chat_state', JSON.stringify(chatParams));
          console.log('💾 Saved chat state:', chatParams.datasetId);
        }
      } catch (error) {
        console.error('Error saving chat state:', error);
      }
    };

    saveChatState();
  }, [route.params]);
  useEffect(() => {
    const loadCurrentDataset = async () => {
      if (initialDatasetId && initialDatasetId !== 'empty') {
        try {
          const datasets = await loadDatasets();
          const dataset = datasets.find(d => d.id === initialDatasetId);
          if (dataset) {
            setCurrentDataset(dataset);
            console.log('📱 Loaded current dataset:', dataset.name);
          }
        } catch (error) {
          console.error('Error loading current dataset:', error);
        }
      }
    };

    loadCurrentDataset();
  }, [initialDatasetId]);

  // Also add this function to save state when user switches datasets or performs actions
  const updateChatState = async (newParams: any) => {
    try {
      await AsyncStorage.setItem('last_chat_state', JSON.stringify(newParams));
    } catch (error) {
      console.error('Error updating chat state:', error);
    }
  };

  // Get initial dataset from navigation params

  useEffect(() => {
    debugStoredDatasets();
  }, []);
  const debugNewDatasetState = () => {
    console.log('🔥 CURRENT NEW DATASET STATE:', {
      name: newDataset.name,
      nameLength: newDataset.name?.length || 0,
      nameType: typeof newDataset.name,
      description: newDataset.description,
      files: newDataset.files.length,
      fileType: newDataset.fileType
    });
  };
  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };
  const createUntitledDataset = async () => {
    try {
      const untitledDataset: Dataset = {
        id: `untitled-${Date.now()}`,
        name: 'Untitled Dataset',
        description: 'Auto-created dataset from chat',
        fileUrl: 'placeholder',
        fileType: 'document',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        userId: auth.currentUser?.uid || '',
        originalFileName: 'chat-session.txt'
      };

      // Save to local storage
      const existingDatasets = await loadDatasets();
      const updatedDatasets = [untitledDataset, ...existingDatasets];
      await saveDatasets(updatedDatasets);

      // Save to Firebase if authenticated
      if (auth.currentUser?.uid) {
        try {
          await uploadDatasetRemote(untitledDataset);
        } catch (error) {
          console.log('Failed to save to Firebase:', error.message);
        }
      }

      // Update current dataset
      setCurrentDataset(untitledDataset);

      console.log('✅ Created untitled dataset:', untitledDataset.id);
      return untitledDataset.id;
    } catch (error) {
      console.error('❌ Failed to create untitled dataset:', error);
      return null;
    }
  };

  const handleDatasetSelect = (dataset: Dataset) => {
    setCurrentDataset(dataset);
    console.log('Selected dataset:', dataset.name);

    // If it's the same dataset, just update the current dataset without navigation
    if (currentDataset?.id === dataset.id) {
      return; // Just update the state, don't navigate
    }

    // Only navigate if it's a different dataset
    (navigation as any).reset({
      index: 0,
      routes: [
        {
          name: 'Chat',
          params: {
            imageUrl: dataset.fileUrl,
            datasetId: dataset.id,
            datasetType: dataset.fileType === 'image' ? 'Image' : 'CSV',
            originalFileName: dataset.originalFileName || dataset.name
          }
        }
      ]
    });
  };


  const handleModalFilePick = async (type: 'image' | 'document') => {
    setNewDataset(prev => ({ ...prev, fileType: type }));

    if (type === 'document') {
      try {
        const file = await pickFile();
        if (file) {
          const selectedFile = {
            uri: file.uri,
            fileName: file.name || 'document.txt',
            type: file.type || 'text/plain',
          };
          setNewDataset(prev => ({
            ...prev,
            files: [selectedFile],
            fileType: 'document',
          }));
        }
      } catch (error) {
        console.error('File picker error:', error);
        Alert.alert('Error', 'Failed to select file');
      }
    } else {
      // For images, use your existing camera/gallery picker
      setShowFilePicker(true);
    }
  };
  // Enhanced save function for exit scenarios
  const handleExitSave = async () => {
    if (isExiting || messages.length === 0) return;

    setIsExiting(true);
    try {
      const chatData = {
        messages,
        history: chatHistory,
        hasAnalyzed: true,
        updatedAt: new Date().toISOString(),
      };

      // Always save locally first
      await saveChat(datasetId, chatData);

      // Then try to save remotely if authenticated
      if (auth.currentUser?.uid) {
        await saveChatToFirebase(datasetId, chatData);
      }
    } catch (error) {
      console.error('Failed to save during exit:', error);
    } finally {
      setIsExiting(false);
    }
  };
  const handleModalImageSelected = async (source: 'camera' | 'gallery') => {
    setShowFilePicker(false);

    try {
      const image = await pickImage(source);
      if (image) {
        const selectedFile = {
          uri: image.uri,
          fileName: image.fileName || `image_${Date.now()}.jpg`,
          type: image.type || 'image/jpeg',
        };
        setNewDataset(prev => ({
          ...prev,
          files: [selectedFile],
          fileType: 'image',
        }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select image');
    }
  };
  const testStorageDirectly = async () => {
    try {
      console.log('🧪 Testing storage directly...');

      // Create a test dataset with hardcoded values
      const testDataset = {
        id: 'test-123',
        name: 'HARDCODED TEST NAME',
        description: 'Test description',
        fileUrl: 'test-url',
        fileType: 'document' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        userId: '',
        originalFileName: 'test.txt'
      };

      console.log('🧪 Creating test dataset:', testDataset);

      // Save it directly
      const existingDatasets = await loadDatasets();
      const updatedDatasets = [testDataset, ...existingDatasets];
      await saveDatasets(updatedDatasets);

      console.log('🧪 Test dataset saved, checking what was actually stored...');

      // Load it back and check
      const reloadedDatasets = await loadDatasets();
      console.log('🧪 Reloaded datasets:', reloadedDatasets.map(d => ({
        id: d.id,
        name: d.name,
        nameLength: d.name?.length || 0
      })));

      Alert.alert('Storage Test', `Found ${reloadedDatasets.length} datasets. Check console for details.`);

    } catch (error) {
      console.error('🧪 Storage test failed:', error);
      Alert.alert('Storage Test Failed', error.message);
    }
  };

  const uploadModalDataset = async () => {
    // Validate inputs first
    console.log('🚀 uploadModalDataset called');
    console.log('🚀 newDataset.name:', `"${newDataset.name}"`);
    console.log('🚀 newDataset.name length:', newDataset.name?.length || 0);
    console.log('🚀 newDataset.name type:', typeof newDataset.name);
    console.log('🚀 Full newDataset:', JSON.stringify(newDataset, null, 2));

    if (!newDataset.name || !newDataset.name.trim()) {
      Alert.alert('Error', 'Please enter a dataset name');
      return;
    }

    if (newDataset.files.length === 0) {
      console.log('❌ Validation failed - no name');
      Alert.alert('Error', 'Please select at least one file');
      return;
    }

    if (!newDataset.fileType) {
      Alert.alert('Error', 'Please select a file type');
      return;
    }

    try {
      setUploading(true);
      const file = newDataset.files[0];

      // CRITICAL: Extract the actual user input name
      const userInputName = newDataset.name.trim();

      console.log('🔥 USER INPUT NAME:', userInputName); // Debug log
      console.log('🔥 NEW DATASET STATE:', newDataset); // Debug log

      // Create meaningful ID based on the name
      const sanitizedName = userInputName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const uniqueId = `${sanitizedName}-${Date.now()}`;

      if (newDataset.fileType === 'document') {
        const dataset: Dataset = {
          id: uniqueId,
          name: userInputName, // ✅ CRITICAL: Use the actual user input
          description: newDataset.description.trim() || '',
          fileUrl: file.uri,
          fileType: 'document',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          userId: auth.currentUser?.uid || '',
          originalFileName: file.fileName
        };

        console.log('🔥 CREATING DATASET:', dataset); // Debug log

        // Save dataset to storage
        const savedDatasets = await loadDatasets();
        const updatedDatasets = [dataset, ...savedDatasets];

        console.log('🔥 SAVING DATASETS:', updatedDatasets.map(d => ({ id: d.id, name: d.name }))); // Debug log

        await saveDatasets(updatedDatasets);

        console.log('✅ Dataset saved successfully to storage'); // Debug log

        // ✅ CRITICAL: Save to Firebase for document datasets too
        if (auth.currentUser?.uid) {
          try {
            await uploadDatasetRemote(dataset);
            console.log('✅ Dataset saved to Firebase');
          } catch (error) {
            console.log('⚠️ Failed to save dataset to Firebase:', error.message);
            // Continue anyway - local save worked
          }
        } else {
          console.log('⚠️ User not authenticated, skipping Firebase save');
        }

        // Close modal and clear form BEFORE navigation
        setShowWelcomeModal(false);
        setNewDataset({
          name: '',
          description: '',
          files: [],
          fileType: '',
          allowMultiple: false
        });

        // Navigate to chat with the new dataset
        (navigation as any).reset({
          index: 0,
          routes: [{
            name: 'Chat',
            params: {
              imageUrl: file.uri,
              datasetId: dataset.id,
              originalFileName: file.fileName,
              datasetType: 'document'
            }
          }]
        });
      } else if (newDataset.fileType === 'image') {
        // Handle image upload to Firebase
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
          name: userInputName, // ✅ CRITICAL: Use the actual user input
          description: newDataset.description.trim() || '',
          fileUrl: downloadURL,
          fileType: 'image',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          userId: auth.currentUser?.uid || '',
          originalFileName: file.fileName
        };

        console.log('🔥 CREATING IMAGE DATASET:', dataset); // Debug log

        // Save dataset
        const savedDatasets = await loadDatasets();
        const updatedDatasets = [dataset, ...savedDatasets];

        console.log('🔥 SAVING IMAGE DATASETS:', updatedDatasets.map(d => ({ id: d.id, name: d.name }))); // Debug log

        await saveDatasets(updatedDatasets);

        // Save to Firebase if user is authenticated
        if (auth.currentUser?.uid) {
          try {
            await uploadDatasetRemote(dataset);
            console.log('✅ Dataset saved to Firebase');
          } catch (error) {
            console.log('⚠️ Failed to save dataset to Firebase:', error.message);
            // Continue anyway - local save worked
          }
        }
        console.log('✅ Image dataset saved successfully'); // Debug log

        // Close modal and clear form BEFORE navigation
        setShowWelcomeModal(false);
        setNewDataset({
          name: '',
          description: '',
          files: [],
          fileType: '',
          allowMultiple: false
        });

        // Navigate to chat with the new dataset
        (navigation as any).reset({
          index: 0,
          routes: [{
            name: 'Chat',
            params: {
              imageUrl: downloadURL,
              datasetId: dataset.id
            }
          }]
        });
      }

    } catch (error) {
      console.error('❌ Upload failed:', error);
      Alert.alert('Error', error.message || 'Failed to upload dataset');
    } finally {
      setUploading(false);
    }
  };
  const debugStoredDatasets = async () => {
    try {
      const stored = await loadDatasets();
      console.log('🔍 STORED DATASETS DEBUG:', stored.map(d => ({
        id: d.id,
        name: d.name,
        nameLength: d.name?.length || 0,
        nameType: typeof d.name,
        fullDataset: d
      })));
    } catch (error) {
      console.error('❌ Debug storage error:', error);
    }
  };

  const getCurrentDatasetName = () => {
    if (currentDataset?.name) {
      return currentDataset.name;
    }
    if (initialDatasetId === 'empty' || !initialDatasetId) {
      return 'Untitled Dataset';
    }
    return 'Loading...';
  };
  const isEmptyState = () => {
    return initialDatasetId === 'empty' || !initialDatasetId || !currentDataset;
  };


  const isImage = (url: string) => {
    return /\.(jpeg|jpg|png|gif|webp|bmp|tiff|png)$/i.test(url);
  };
 const handleAttachmentClick = () => {
  Alert.alert(
    "Add File",
    "Choose how you want to add files",
    [
      {
        text: "Camera",
        onPress: () => openCamera(setAttachedFiles), // ✅ Pass setAttachedFiles
      },
      {
        text: "Gallery",
        onPress: () => openGallery(setAttachedFiles), // ✅ Pass setAttachedFiles
      },
      {
        text: "Documents",
        onPress: () => openDocumentPicker(setAttachedFiles), // ✅ Pass setAttachedFiles
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]
  );
};
  const removeAttachedFile = (fileId: string) => {
    setAttachedFiles(prev => prev.filter(file => file.id !== fileId));
  };
 
  useEffect(() => {
    // Scroll to bottom when messages change
    const timer = setTimeout(() => {
      if (scrollViewRef.current) {
        scrollViewRef.current.scrollToEnd({ animated: true });
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [messages]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        // Fire and forget the save operation
        handleExitSave().catch(() => { });
        return false; // Must return synchronously
      }
    );
    return () => backHandler.remove();
  }, [messages, chatHistory]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      // For beforeRemove, we need to prevent navigation until save completes
      // Create our own "prevention" logic
      let isPrevented = false;

      const prevent = () => {
        isPrevented = true;
      };

      const saveAndNavigate = async () => {
        await handleExitSave();
        if (!isPrevented) {
          navigation.dispatch(e.data.action);
        }
      };

      // Start the save process
      saveAndNavigate().catch(() => {
        // On error, allow navigation anyway
        navigation.dispatch(e.data.action);
      });

      // Prevent default navigation by not calling e.data.action immediately
      // This is our custom prevention mechanism
      prevent();
    });

    return unsubscribe;
  }, [navigation, messages, chatHistory]);

  useEffect(() => {
    const handleAppStateChange = async (nextAppState: string) => {
      if (nextAppState === 'background') {
        await handleExitSave();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [messages, chatHistory]);

  // REPLACE your useEffect that loads saved chat with this improved version:

  useEffect(() => {
    const loadSavedChat = async () => {
      console.log("🔍 Loading saved chat for dataset:", datasetId);
      setIsLoading(true);

      try {
        // 1. FIRST: Try to load existing chat
        const savedChat = await loadChat(datasetId);

        console.log("📂 Saved chat data:", {
          exists: !!savedChat,
          hasMessages: savedChat?.messages?.length > 0,
          hasAnalyzed: savedChat?.hasAnalyzed,
          messageCount: savedChat?.messages?.length || 0
        });

        // 2. CRITICAL: If we have a saved chat with messages, load it and STOP
        if (savedChat && savedChat.messages && savedChat.messages.length > 0) {
          console.log("✅ Found existing chat - loading from cache, skipping analysis");

          setMessages(savedChat.messages);
          setChatHistory(savedChat.history || []);
          setIsLoading(false);

          // 🔥 CRITICAL: Early return to prevent re-analysis
          return;
        }

        // 3. Only analyze if NO saved chat exists
        console.log("📝 No existing chat found - starting fresh analysis");

        // Skip analysis for empty or placeholder URLs
        if (!imageUrl || imageUrl === '' || imageUrl === 'placeholder') {
          setIsLoading(false);
          return;
        }

        const systemMessage = {
          role: 'system',
          content: 'You are a helpful document and data analyzer. You can process any file type and provide appropriate analysis based on the content and format.'
        };

        setMessages([{
          text: 'Preparing analysis...',
          isUser: false,
          isSending: true
        }]);
        setChatHistory([systemMessage]);

        if (imageUrl.startsWith('/') || imageUrl.startsWith('file://')) {
          const filePath = imageUrl.replace('file://', '');
          const fileExists = await RNFS.exists(filePath);

          if (!fileExists) {
            console.error("❌ File no longer exists at path:", filePath);
            setMessages([{
              text: 'Error: The file is no longer available. Please re-upload the file.',
              isUser: false,
              isError: true
            }]);
            setIsLoading(false);
            return;
          }
        }

        const isActuallyImage = imageUrl.match(/\.(jpe?g|png|gif|bmp|webp|svg|tiff?)(\?|$)/i) &&
          !imageUrl.startsWith('content://') &&
          !imageUrl.startsWith('file://');

        const isActuallyFile = !isActuallyImage;

        if (isActuallyImage) {
          console.log("🖼️ Analyzing as image:", imageUrl);
          await analyzeImage(imageUrl, [systemMessage]);
        } else {
          console.log("📄 Analyzing as file:", imageUrl);

          const fileName = (route.params as any)?.originalFileName ||
            imageUrl?.split('/').pop()?.split('?')[0] ||
            'document.txt';

          const file = {
            uri: imageUrl,
            name: fileName,
            type: 'application/octet-stream'
          };

          console.log("📄 Created file object:", file);
          await analyzeFile(file, [systemMessage]);
        }

      } catch (error) {
        console.error('❌ Analysis failed:', error);
        setMessages([{
          text: `Analysis failed: ${error.message}`,
          isUser: false,
          isError: true
        }]);
      } finally {
        setIsLoading(false);
      }
    };

    // Only run if we have a datasetId
    if (datasetId && datasetId !== 'empty') {
      loadSavedChat();
    } else {
      setIsLoading(false);
    }
  }, [datasetId, imageUrl]); // Only depend on datasetId and imageUrl

  // ALSO ADD this helper function to check saved chat status:
  const checkSavedChatStatus = async () => {
    try {
      const savedChat = await loadChat(datasetId);
      console.log("🔍 Chat status check:", {
        datasetId,
        hasSavedChat: !!savedChat,
        messageCount: savedChat?.messages?.length || 0,
        hasAnalyzed: savedChat?.hasAnalyzed,
        lastUpdated: savedChat?.updatedAt
      });
    } catch (error) {
      console.error("❌ Error checking chat status:", error);
    }
  };
  const analyzeImage = async (imageUrl: string, history: any[]) => {
    // Validate inputs
    if (!imageUrl) {
      setMessages([{
        text: "No image provided for analysis.",
        isUser: false,
        isError: true,
      }]);
      return;
    }

    // Check image format
    const isUrl = imageUrl.startsWith('http') || imageUrl.startsWith('file');
    const isBase64 = imageUrl.startsWith('data:image');

    if (!isUrl && !isBase64) {
      setMessages([{
        text: "Invalid image format. Must be a URL or Base64.",
        isUser: false,
        isError: true,
      }]);
      return;
    }

    setIsAnalyzing(true);

    try {
      // Prepare the payload with professional financial chart analysis prompt
      const payload = {
        model: 'gpt-4o',
        messages: [
          ...history,
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: ChartAnalysisPrompt() // 🔥 Using the professional prompt
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl,
                  detail: 'auto'
                }
              }
            ]
          }
        ],
        max_tokens: 2000
      };

      console.log('[DEBUG] Sending financial chart analysis to OpenAI:', {
        model: payload.model,
        messageCount: payload.messages.length,
        imageUrl: imageUrl.substring(0, 50) + '...' // Log partial URL
      });

      // Make the API request
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,

        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || `API request failed with status ${response.status}`);
      }

      const data = await response.json();
      const analysis = data.choices[0]?.message?.content;

      if (!analysis) {
        throw new Error('Received empty analysis from API');
      }

      // Update chat state
      const newMessages = [{
        text: analysis,
        isUser: false,
        isAnalysis: true
      }];

      const newHistory = [
        ...history,
        payload.messages[payload.messages.length - 1], // Last user message
        { role: 'assistant', content: analysis }
      ];

      setMessages(newMessages);
      setChatHistory(newHistory);

      // Save the analyzed chat
      const chatData = {
        messages: newMessages,
        history: newHistory,
        hasAnalyzed: true,
        updatedAt: new Date().toISOString()
      };

      await saveChat(datasetId, chatData);

    } catch (error) {
      console.error('Financial chart analysis error:', error);

      const errorMessage = error instanceof Error
        ? error.message
        : 'Unknown error occurred during analysis';

      setMessages(prev => [...prev, {
        text: `Analysis failed: ${errorMessage}`,
        isUser: false,
        isError: true
      }]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Fixed file reading function for React Native
  const readFileContent = async (file: ReactNativeFile): Promise<string> => {
    try {
      console.log('[FileRead] Starting to read file:', file.uri);

      // Check if it's a URL (Firebase Storage URL)
      if (file.uri.startsWith('http://') || file.uri.startsWith('https://')) {
        console.log('[FileRead] Detected URL - fetching from remote source');

        const response = await fetch(file.uri);

        if (!response.ok) {
          throw new Error(`Failed to fetch file: ${response.status}`);
        }

        // ✅ UNIVERSAL CONTENT READING
        const content = await response.text(); // Universal - works for most files

        if (content.length === 0) {
          throw new Error('File content is empty');
        }

        console.log('[FileRead] File reading successful!');
        return content;
      }

      // Handle local files
      let filePath = file.uri;

      // For Android content URIs
      if (filePath.startsWith('content://')) {
        const fileName = file.name || `document_${Date.now()}.file`;
        const destPath = `${RNFS.CachesDirectoryPath}/${fileName}`;

        await RNFS.copyFile(filePath, destPath);
        filePath = destPath;
      }

      // ✅ UNIVERSAL FILE READING
      try {
        // Try UTF8 first (works for text files)
        const content = await RNFS.readFile(filePath, 'utf8');
        return content;
      } catch (textError) {
        // If UTF8 fails, try base64 (works for binary files)
        const content = await RNFS.readFile(filePath, 'base64');
        return content;
      }

    } catch (error) {
      console.error('[FileRead] Error:', error);
      throw new Error(`Failed to read file: ${error.message}`);
    }
  };
  const analyzeFile = async (file: ReactNativeFile, history: any[]) => {
    console.log('🔍 Starting enhanced file analysis:', file.name);
    setIsAnalyzing(true);

    // Detect if it's a PDF for special handling
    const isPDF = file.name?.toLowerCase().endsWith('.pdf') || file.type?.includes('pdf');

    try {
      // Try up to 2 attempts for PDFs, 1 for other files
      const maxAttempts = isPDF ? 2 : 1;
      let lastError;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          console.log(`🔄 Attempt ${attempt}/${maxAttempts} for ${file.name}`);

          const result = await performAnalysis(file, history, attempt, isPDF);

          // Check if we got a good result
          if (isGoodAnalysisResult(result, isPDF)) {
            console.log(`✅ Analysis successful on attempt ${attempt}`);
            return result;
          } else if (attempt < maxAttempts) {
            console.log(`⚠️ Attempt ${attempt} gave limited results, retrying...`);
            await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds before retry
            continue;
          } else {
            // Last attempt but poor result - still return it
            console.log(`⚠️ Final attempt completed with limited results`);
            return result;
          }

        } catch (error) {
          console.log(`❌ Attempt ${attempt} failed:`, error.message);
          lastError = error;

          if (attempt < maxAttempts) {
            console.log(`🔄 Retrying in 3 seconds...`);
            await new Promise(resolve => setTimeout(resolve, 3000));
          }
        }
      }

      // If all attempts failed, throw the last error
      throw lastError;

    } catch (error) {
      console.error('❌ All analysis attempts failed:', error);

      const errorMessage = `Analysis failed: ${error.message}`;
      const errorMessages = [{ text: errorMessage, isUser: false, isError: true }];

      setMessages(errorMessages);

      // Don't throw error if it's just an auth issue during save
      if (error.message !== 'User not authenticated') {
        throw error;
      }

    } finally {
      setIsAnalyzing(false);
    }
  };

  // Helper function to check if analysis result is good
  const isGoodAnalysisResult = (result: string, isPDF: boolean): boolean => {
    if (!result || result.length < 50) return false;

    if (isPDF) {
      // For PDFs, check if we got actual content or just error messages
      const badIndicators = [
        'text extraction from the PDF did not work',
        'resulted in unreadable content',
        'might be encrypted',
        'use a non-standard encoding',
        'couldn\'t process'
      ];

      return !badIndicators.some(indicator =>
        result.toLowerCase().includes(indicator.toLowerCase())
      );
    }

    // For other files, any substantial result is good
    return result.length > 100;
  };

  // Main analysis function
  const performAnalysis = async (file: ReactNativeFile, history: any[], attempt: number, isPDF: boolean) => {
    // Step 1: Upload file to OpenAI
    const fileId = await uploadFileToOpenAI(file);
    console.log('✅ File uploaded:', fileId);

    // Step 2: Create thread
    const threadRes = await fetch('https://api.openai.com/v1/threads', {
      method: 'POST',
      headers: {
       Authorization: `Bearer ${OPENAI_API_KEY}`,

        'Content-Type': 'application/json',
        'OpenAI-Beta': 'assistants=v2'
      },
      body: JSON.stringify({})
    });

    if (!threadRes.ok) {
      throw new Error(`Thread creation failed: ${await threadRes.text()}`);
    }

    const thread = await threadRes.json();
    const threadId = thread.id;

    // Step 3: Create enhanced analysis prompt based on file type and attempt
    const analysisPrompt = createEnhancedPrompt(file, attempt, isPDF);
    console.log('analysissss' + analysisPrompt);
    // Step 4: Add message with file
    const messageRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/messages`, {
      method: 'POST',
      headers: {
       Authorization: `Bearer ${OPENAI_API_KEY}`,

        'Content-Type': 'application/json',
        'OpenAI-Beta': 'assistants=v2'
      },
      body: JSON.stringify({
        role: 'user',
        content: analysisPrompt,
        attachments: [
          {
            file_id: fileId,
            tools: [{ type: 'code_interpreter' }]
          }
        ]
      })
    });

    if (!messageRes.ok) {
      throw new Error(`Message creation failed: ${await messageRes.text()}`);
    }

    // Step 5: Run assistant
    const runRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/runs`, {
      method: 'POST',
      headers: {
       Authorization: `Bearer ${OPENAI_API_KEY}`,

        'Content-Type': 'application/json',
        'OpenAI-Beta': 'assistants=v2'
      },
      body: JSON.stringify({
        assistant_id: 'asst_Ntc80oMfMDpw9gmE0ZrCv3vd'
      })
    });

    if (!runRes.ok) {
      throw new Error(`Run creation failed: ${await runRes.text()}`);
    }

    const run = await runRes.json();
    const runId = run.id;

    // Step 6: Poll for completion with longer timeout for PDFs
    let status = 'queued';
    let pollCount = 0;
    const maxPolls = isPDF ? 150 : 80; // 3.75 minutes for PDFs, 2 minutes for others

    while (status !== 'completed' && status !== 'failed' && pollCount < maxPolls) {
      pollCount++;
      console.log(`🔄 Polling ${pollCount}/${maxPolls}: ${status}`);

      await new Promise(res => setTimeout(res, 1500));

      const statusRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/runs/${runId}`, {
        headers: {
         Authorization: `Bearer ${OPENAI_API_KEY}`,

          'OpenAI-Beta': 'assistants=v2'
        }
      });

      if (!statusRes.ok) {
        throw new Error(`Status check failed: ${await statusRes.text()}`);
      }

      const statusData = await statusRes.json();
      status = statusData.status;
    }

    if (pollCount >= maxPolls) {
      throw new Error('Analysis timed out - please try again');
    }

    if (status === 'failed') {
      throw new Error('Analysis failed - please try again');
    }

    // Step 7: Get results
    const messagesRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/messages`, {
      headers: {
       Authorization: `Bearer ${OPENAI_API_KEY}`,

        'OpenAI-Beta': 'assistants=v2'
      }
    });

    if (!messagesRes.ok) {
      throw new Error(`Messages fetch failed: ${await messagesRes.text()}`);
    }

    const messagesData = await messagesRes.json();
    const lastMessage = messagesData.data?.find(m => m.role === 'assistant');

    if (!lastMessage) {
      throw new Error('No analysis result found');
    }

    const analysis = lastMessage.content[0]?.text?.value || 'Analysis completed but no content returned.';

    console.log('✅ Analysis completed successfully');

    // Step 8: Save results
    const newMessages = [{ text: analysis, isUser: false, isAnalysis: true }];
    const newHistory = [...history, { role: 'assistant', content: analysis }];

    setMessages(newMessages);
    setChatHistory(newHistory);

    // Save to storage
    const chatData = {
      messages: newMessages,
      history: newHistory,
      hasAnalyzed: true,
      updatedAt: new Date().toISOString()
    };

    // Save locally first (always works)
    await saveChat(datasetId, chatData);



    return analysis;
  };
  const uploadFileToOpenAI = async (file: ReactNativeFile): Promise<string> => {
    console.log('📤 Uploading file to OpenAI:', file.name);

    try {
      let filePath = file.uri;

      // Handle Android content URIs
      if (filePath.startsWith('content://')) {
        const fileName = file.name || `file_${Date.now()}`;
        const destPath = `${RNFS.CachesDirectoryPath}/${fileName}`;
        await RNFS.copyFile(filePath, destPath);
        filePath = destPath;
      }

      // Ensure proper file extension and MIME type
      let fileName = file.name || 'document.txt';
      let mimeType = file.type || 'application/octet-stream';

      // Fix common MIME type issues
      if (fileName.endsWith('.pdf') && mimeType === 'application/octet-stream') {
        mimeType = 'application/pdf';
      }
      if (fileName.endsWith('.csv') && mimeType === 'application/octet-stream') {
        mimeType = 'text/csv';
      }

      const formData = new FormData();
      const fileUri = Platform.OS === 'android' && !filePath.startsWith('file://')
        ? 'file://' + filePath
        : filePath;

      formData.append('file', {
        uri: fileUri,
        type: mimeType,
        name: fileName,
      } as any);
      formData.append('purpose', 'assistants');

      const response = await fetch('https://api.openai.com/v1/files', {
        method: 'POST',
        headers: {
         Authorization: `Bearer ${OPENAI_API_KEY}`,

        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upload failed (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Upload successful:', data.id);

      // ✅ CRITICAL: Store the file_id for future messages
      setUploadedFileId(data.id);

      return data.id;

    } catch (error) {
      console.error('❌ Upload failed:', error);
      throw error;
    }
  };
  const createThreadForChat = async (): Promise<string> => {
    try {
      const response = await fetch('https://api.openai.com/v1/threads', {
        method: 'POST',
        headers: {
         Authorization: `Bearer ${OPENAI_API_KEY}`,

          'Content-Type': 'application/json',
          'OpenAI-Beta': 'assistants=v2'
        },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        throw new Error(`Thread creation failed: ${await response.text()}`);
      }

      const thread = await response.json();
      const newThreadId = thread.id;

      // ✅ CRITICAL: Store thread ID for future use
      setThreadId(newThreadId);

      return newThreadId;
    } catch (error) {
      console.error('Error creating thread:', error);
      throw error;
    }
  };
  const handleRetry = async (index: number) => {
    // Find the user message that caused this error (should be right before the error message)
    const userMessageIndex = index - 1;
    const userMessage = messages[userMessageIndex];

    if (!userMessage || !userMessage.isUser) {
      console.error('Could not find user message for retry');
      return;
    }

    const updatedMessages = [...messages];
    updatedMessages[index] = {
      ...updatedMessages[index],
      isError: false,
      isSending: true,
      text: 'Retrying...'
    };
    setMessages(updatedMessages);

    try {
      // Rebuild chat history excluding error messages
      const chatHistoryForRetry = [];
      for (let i = 0; i < userMessageIndex; i++) {
        const msg = messages[i];
        if (msg.isUser) {
          chatHistoryForRetry.push({ role: 'user', content: msg.text });
        } else if (!msg.isError) {
          chatHistoryForRetry.push({ role: 'assistant', content: msg.text });
        }
      }

      // Add the user message we're retrying
      chatHistoryForRetry.push({ role: 'user', content: userMessage.text });

      const payload = {
        model: 'gpt-4o',
        messages: chatHistoryForRetry,
        max_tokens: 1000,
      };

      // Add timeout for network issues
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,

        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Request failed');
      }

      const json = await response.json();
      const reply = json.choices?.[0]?.message?.content || 'No response from AI';

      // Replace error message with successful response
      const finalMessages = [...messages];
      finalMessages[index] = {
        text: reply,
        isUser: false,
        isSent: true,
        isError: false,
        isSending: false
      };
      setMessages(finalMessages);

      // Update chat history
      const newHistory = [...chatHistoryForRetry, { role: 'assistant', content: reply }];
      setChatHistory(newHistory);

      // Save locally
      const chatData = {
        messages: finalMessages,
        history: newHistory,
        hasAnalyzed: true,
        updatedAt: new Date().toISOString(),
      };
      await saveChat(datasetId, chatData);

    } catch (error) {
      console.error('Retry failed:', error);

      // Handle different error types
      let errorMessage = 'Still having trouble. Try again?';
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          errorMessage = 'Request timed out. Please check your internet connection and try again.';
        } else if (error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
          errorMessage = 'No internet connection. Please check your network and try again.';
        } else {
          errorMessage = error.message || 'Still having trouble. Try again?';
        }
      }

      const finalMessages = [...messages];
      finalMessages[index] = {
        ...finalMessages[index],
        isError: true,
        isSending: false,
        text: errorMessage
      };
      setMessages(finalMessages);
    }
  };

  const handleSuggestion = (suggestion: string) => {
    sendMessage(suggestion);
  };

  // ADD THESE 2 HELPER FUNCTIONS ABOVE YOUR sendMessage FUNCTION

  const uploadFileForAttachment = async (file: any) => {
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      type: file.type,
      name: file.name,
    } as any);
    formData.append('purpose', 'assistants');

    const response = await fetch('https://api.openai.com/v1/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`File upload failed: ${await response.text()}`);
    }

    const result = await response.json();
    return result.id;
  };

  const analyzeWithAssistant = async (fileId: string, userMessage: string) => {
    // Create thread
    const threadRes = await fetch('https://api.openai.com/v1/threads', {
      method: 'POST',
      headers: {
       Authorization: `Bearer ${OPENAI_API_KEY}`,

        'Content-Type': 'application/json',
        'OpenAI-Beta': 'assistants=v2'
      },
      body: JSON.stringify({})
    });

    const thread = await threadRes.json();
    const threadId = thread.id;

    // Add message with file
    const messageRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/messages`, {
      method: 'POST',
      headers: {
       Authorization: `Bearer ${OPENAI_API_KEY}`,

        'Content-Type': 'application/json',
        'OpenAI-Beta': 'assistants=v2'
      },
      body: JSON.stringify({
        role: 'user',
        content: userMessage || 'Please analyze this file and provide comprehensive insights about any data, charts, or content.',
        attachments: [
          {
            file_id: fileId,
            tools: [{ type: 'code_interpreter' }]
          }
        ]
      })
    });

    // Run assistant
    const runRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/runs`, {
      method: 'POST',
      headers: {
       Authorization: `Bearer ${OPENAI_API_KEY}`,

        'Content-Type': 'application/json',
        'OpenAI-Beta': 'assistants=v2'
      },
      body: JSON.stringify({
        assistant_id: 'asst_Ntc80oMfMDpw9gmE0ZrCv3vd'
      })
    });

    const run = await runRes.json();
    const runId = run.id;

    // Poll for completion
    let status = 'queued';
    let pollCount = 0;
    const maxPolls = 80;

    while (status !== 'completed' && status !== 'failed' && pollCount < maxPolls) {
      pollCount++;
      await new Promise(res => setTimeout(res, 1500));

      const statusRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/runs/${runId}`, {
        headers: {
         Authorization: `Bearer ${OPENAI_API_KEY}`,

          'OpenAI-Beta': 'assistants=v2'
        }
      });

      const statusData = await statusRes.json();
      status = statusData.status;
    }

    if (status !== 'completed') {
      throw new Error('Analysis timed out or failed');
    }

    // Get results
    const messagesRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/messages`, {
      headers: {
       Authorization: `Bearer ${OPENAI_API_KEY}`,

        'OpenAI-Beta': 'assistants=v2'
      }
    });

    const messagesData = await messagesRes.json();
    const lastMessage = messagesData.data?.find(m => m.role === 'assistant');

    return lastMessage?.content[0]?.text?.value || 'Analysis completed but no content returned.';
  };
  const handleFilePickerOpen = () => {
    setShowFilePicker(!showFilePicker);
  }

 // Replace your sendMessage function in ChatScreen with this fixed version:

const sendMessage = async (text?: string) => {
    if (isWaitingForResponse) {
    console.log('⚠️ Already waiting for response, ignoring send request');
    return;
  }
  if (isEmptyState() && messages.length === 0) {
    const newDatasetId = await createUntitledDataset();
    if (newDatasetId) {
      (navigation as any).setParams({ datasetId: newDatasetId });
    }
  }

  const savedDatasets = await loadDatasets();
  const updatedDatasets = savedDatasets.map(dataset => {
    if (dataset.id === datasetId) {
      return { ...dataset, updatedAt: new Date().toISOString() };
    }
    return dataset;
  });
  await saveDatasets(updatedDatasets);

  const messageToSend = text || input.trim();

  if (!messageToSend && attachedFiles.length === 0) return;
   setIsWaitingForResponse(true);

  try {
    const userMessage = {
      text: messageToSend,
      isUser: true,
      isSending: true,
      attachments: attachedFiles.length > 0 ? [...attachedFiles] : undefined
    };

    setMessages(prev => [...prev, userMessage]);
    if (!text) setInput('');

    // HANDLE FILE ATTACHMENTS (when new files are attached)
    if (attachedFiles.length > 0) {
      try {
        const file = attachedFiles[0];

        if (isImageFile(file)) {
          const base64Image = await convertImageToBase64(file.uri);
          cleanupFileUrls(attachedFiles);
          setAttachedFiles([]);
          await analyzeAttachedImage(base64Image, messageToSend);
          return;
        } else {
          const fileForAnalysis = {
            uri: file.uri,
            name: file.name,
            type: file.type
          };
          cleanupFileUrls(attachedFiles);
          setAttachedFiles([]);
          await analyzeAttachedFile(fileForAnalysis, messageToSend, {
            threadId,
            datasetId,
            setMessages,
            setChatHistory,
            setThreadId,
            messages,
            chatHistory,
            uploadFileToOpenAI,
            saveChat: async (id, data) => {
              await saveChat(id, data);
              if (auth.currentUser?.uid) {
                try {
                  await saveChatToFirebase(id, data);
                } catch (error) {
                  console.log('Firebase save failed:', error.message);
                }
              }
            }
          });
          return;
        }
      } catch (error) {
        console.error('File analysis failed:', error);
        cleanupFileUrls(attachedFiles);
        setAttachedFiles([]);

        setMessages(prev => [
          ...prev.filter(m => !m.isSending),
          {
            text: messageToSend,
            isUser: true,
            isSent: true,
            attachments: userMessage.attachments
          },
          {
            text: `Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            isUser: false,
            isError: true
          }
        ]);
        return;
      }
    } else {
      // HANDLE REGULAR TEXT MESSAGES (follow-up messages)
      console.log('🔄 Handling regular text message');
      console.log('🔄 Current threadId:', threadId);
      console.log('🔄 Current uploadedFileId:', uploadedFileId);

      // ✅ FIX: Try Assistant API first if we have context, otherwise use Chat API
      if (uploadedFileId && threadId) {
        try {
          console.log('🤖 Using Assistant API with existing context');
          
          // Add message to existing thread
          const messageRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/messages`, {
            method: 'POST',
            headers: {
             Authorization: `Bearer ${OPENAI_API_KEY}`,

              'Content-Type': 'application/json',
              'OpenAI-Beta': 'assistants=v2'
            },
            body: JSON.stringify({
              role: 'user',
              content: messageToSend,
              attachments: [
                {
                  file_id: uploadedFileId,
                  tools: [{ type: 'code_interpreter' }]
                }
              ]
            })
          });

          if (!messageRes.ok) {
            throw new Error(`Message creation failed: ${await messageRes.text()}`);
          }

          // Run assistant
          const runRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/runs`, {
            method: 'POST',
            headers: {
             Authorization: `Bearer ${OPENAI_API_KEY}`,

              'Content-Type': 'application/json',
              'OpenAI-Beta': 'assistants=v2'
            },
            body: JSON.stringify({
              assistant_id: 'asst_Ntc80oMfMDpw9gmE0ZrCv3vd'
            })
          });

          if (!runRes.ok) {
            throw new Error(`Run creation failed: ${await runRes.text()}`);
          }

          const run = await runRes.json();
          const runId = run.id;

          // Poll for completion
          let status = 'queued';
          let pollCount = 0;
          const maxPolls = 60;

          while (status !== 'completed' && status !== 'failed' && pollCount < maxPolls) {
            pollCount++;
            await new Promise(res => setTimeout(res, 1500));

            const statusRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/runs/${runId}`, {
              headers: {
               Authorization: `Bearer ${OPENAI_API_KEY}`,

                'OpenAI-Beta': 'assistants=v2'
              }
            });

            if (!statusRes.ok) {
              throw new Error(`Status check failed: ${await statusRes.text()}`);
            }

            const statusData = await statusRes.json();
            status = statusData.status;
          }

          if (status === 'completed') {
            // Get the response
            const messagesRes = await fetch(`https://api.openai.com/v1/threads/${threadId}/messages`, {
              headers: {
               Authorization: `Bearer ${OPENAI_API_KEY}`,

                'OpenAI-Beta': 'assistants=v2'
              }
            });

            if (!messagesRes.ok) {
              throw new Error(`Messages fetch failed: ${await messagesRes.text()}`);
            }

            const messagesData = await messagesRes.json();
            const lastMessage = messagesData.data?.find(m => m.role === 'assistant');
            const reply = lastMessage?.content[0]?.text?.value || 'No response from assistant';

            console.log('✅ Assistant API response received:', reply.substring(0, 100) + '...');

            // Check for chart data
            const chartData = extractChartDataFromResponse(reply, messageToSend);

            if (chartData) {
              const newMessages = [
                ...messages.filter(m => !m.isSending),
                {
                  text: messageToSend,
                  isUser: true,
                  isSent: true,
                  attachments: userMessage.attachments
                },
                {
                  text: reply.replace(/\*\*CHART_DATA_START\*\*.*?\*\*CHART_DATA_END\*\*/s, '').trim(),
                  isUser: false,
                  chartData: chartData
                }
              ];

              const newHistory = [
                ...chatHistory,
                { role: 'user', content: messageToSend },
                { role: 'assistant', content: reply }
              ];

              setMessages(newMessages);
              setChatHistory(newHistory);

              const chatData = {
                messages: newMessages,
                history: newHistory,
                hasAnalyzed: true,
                updatedAt: new Date().toISOString(),
              };

              await saveChat(datasetId, chatData);
              return;
            }

            // Regular message handling (no chart)
            const newMessages = [
              ...messages.filter(m => !m.isSending),
              {
                text: messageToSend,
                isUser: true,
                isSent: true,
                attachments: userMessage.attachments
              },
              { text: reply, isUser: false }
            ];

            const newHistory = [
              ...chatHistory,
              { role: 'user', content: messageToSend },
              { role: 'assistant', content: reply }
            ];

            setMessages(newMessages);
            setChatHistory(newHistory);

            const chatData = {
              messages: newMessages,
              history: newHistory,
              hasAnalyzed: true,
              updatedAt: new Date().toISOString(),
            };

            await saveChat(datasetId, chatData);
            return;

          } else {
            throw new Error(`Assistant request failed with status: ${status}`);
          }

        } catch (assistantError) {
          console.log('⚠️ Assistant API failed, falling back to Chat API:', assistantError);
          // Fall through to regular Chat API below
        }
      }

      // ✅ Fallback to regular Chat API (when no file context or Assistant API fails)
      console.log('🔄 Using Chat API fallback');
      
      const updatedHistory = [
        ...chatHistory,
        {
          role: 'system',
          content: generateChartSystemPrompt()
        },
        { role: 'user', content: messageToSend }
      ];

      const payload = {
        model: 'gpt-4o',
        messages: updatedHistory,
        max_tokens: 1000,
      };

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,

        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Request failed');
      }

      const json = await response.json();
      const reply = json.choices?.[0]?.message?.content || 'No response from AI';

      console.log('✅ Chat API response received:', reply.substring(0, 100) + '...');

      // Check for chart data
      const chartData = extractChartDataFromResponse(reply, messageToSend);

      if (chartData) {
        const newMessages = [
          ...messages.filter(m => !m.isSending),
          {
            text: messageToSend,
            isUser: true,
            isSent: true,
            attachments: userMessage.attachments
          },
          {
            text: reply.replace(/\*\*CHART_DATA_START\*\*.*?\*\*CHART_DATA_END\*\*/s, '').trim(),
            isUser: false,
            chartData: chartData
          }
        ];

        const newHistory = [
          ...chatHistory,
          { role: 'user', content: messageToSend },
          { role: 'assistant', content: reply }
        ];

        setMessages(newMessages);
        setChatHistory(newHistory);

        const chatData = {
          messages: newMessages,
          history: newHistory,
          hasAnalyzed: true,
          updatedAt: new Date().toISOString(),
        };

        await saveChat(datasetId, chatData);
        return;
      }

      // Regular message handling (no chart)
      const newMessages = [
        ...messages.filter(m => !m.isSending),
        {
          text: messageToSend,
          isUser: true,
          isSent: true,
          attachments: userMessage.attachments
        },
        { text: reply, isUser: false }
      ];

      const newHistory = [
        ...chatHistory,
        { role: 'user', content: messageToSend },
        { role: 'assistant', content: reply }
      ];

      setMessages(newMessages);
      setChatHistory(newHistory);

      const chatData = {
        messages: newMessages,
        history: newHistory,
        hasAnalyzed: true,
        updatedAt: new Date().toISOString(),
      };

      await saveChat(datasetId, chatData);
    }

  } catch (error) {
    console.error('❌ SEND MESSAGE ERROR:', error);

    const errorMessage = error instanceof Error ? error.message : 'Network request failed';

    if (attachedFiles.length > 0) {
      cleanupFileUrls(attachedFiles);
      setAttachedFiles([]);
    }

    setMessages(prev => [
      ...prev.filter(m => !m.isSending),
      {
        text: messageToSend,
        isUser: true,
        isSent: true,
        attachments: attachedFiles.length > 0 ? [...attachedFiles] : undefined
      },
      {
        text: errorMessage,
        isUser: false,
        isError: true
      }
    ]);
  } finally {
    setIsWaitingForResponse(false);
  }
};
  // For analyzing attached images without restarting chat
  const analyzeAttachedImage = async (base64Image: string, userMessage: string) => {
    try {
      console.log('📸 Analyzing attached image...');

      // 🔥 CASE LOGIC: Check if user typed anything
      const hasUserMessage = userMessage && userMessage.trim().length > 0;

      let messageContent = [];

      if (hasUserMessage) {
        // 🔹 CASE 2: User typed something - use their message directly
        console.log('📝 Case 2: User has custom question about the chart');
        messageContent.push({
          type: 'text',
          text: userMessage
        });
      } else {
        // 🔹 CASE 1: No user message - use automatic analysis prompt
        console.log('🤖 Case 1: Automatic chart analysis (no user message)');
        messageContent.push({
          type: 'text',
          text: ChartAnalysisPrompt() // Your professional 10-point prompt
        });
      }

      // Add the image
      messageContent.push({
        type: 'image_url',
        image_url: {
          url: base64Image,
          detail: 'auto'
        }
      });

      // Prepare the payload
      const payload = {
        model: 'gpt-4o',
        messages: [
          ...chatHistory, // Use existing chat history
          {
            role: 'user',
            content: messageContent
          }
        ],
        max_tokens: 2000
      };

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,

        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Image analysis failed');
      }

      const data = await response.json();
      const analysis = data.choices[0]?.message?.content;

      if (!analysis) {
        throw new Error('No analysis received');
      }

      // 🔥 IMPORTANT: ADD to existing messages, don't replace them
      const newMessages = [
        ...messages.filter(m => !m.isSending), // Keep existing messages
        {
          text: hasUserMessage ? userMessage : 'Analyze this chart', // Show appropriate user message
          isUser: true,
          isSent: true,
          attachments: [{ // Show the attached image
            id: 'attached-image',
            name: 'chart-image.jpg',
            type: 'image',
            url: base64Image
          }]
        },
        {
          text: analysis,
          isUser: false,
          isAnalysis: true
        }
      ];

      const newHistory = [
        ...chatHistory, // Keep existing history
        { role: 'user', content: hasUserMessage ? userMessage : 'Please analyze this financial chart' },
        { role: 'assistant', content: analysis }
      ];

      setMessages(newMessages);
      setChatHistory(newHistory);

      // Save the updated chat
      const chatData = {
        messages: newMessages,
        history: newHistory,
        hasAnalyzed: true,
        updatedAt: new Date().toISOString()
      };

      await saveChat(datasetId, chatData);

    } catch (error) {
      console.error('Attached image analysis failed:', error);

      // Add error message to existing chat
      setMessages(prev => [
        ...prev.filter(m => !m.isSending),
        {
          text: userMessage ? userMessage : 'Analyze this image',
          isUser: true,
          isSent: true
        },
        {
          text: `Image analysis failed: ${error.message}`,
          isUser: false,
          isError: true
        }
      ]);
    }finally {
    setIsWaitingForResponse(false);
  }
  };
    // For analyzing attached files without restarting chat
const analyzeAttachedFile = async (
  file: any,
  userMessage: string,
  dependencies: AnalyzeFileDependencies
) => {
  const {
    threadId,
    datasetId,
    setMessages,
    setChatHistory,
    setThreadId,
    messages,
    chatHistory,
    uploadFileToOpenAI,
    saveChat
  } = dependencies;
    try {
      console.log('📄 Analyzing attached file...');

      // 🔥 CASE LOGIC: Check if user typed anything
      const hasUserMessage = userMessage && userMessage.trim().length > 0;

      // Upload file to OpenAI
      const fileId = await uploadFileToOpenAI(file);

      // Create or reuse thread
      let currentThreadId = threadId;
      if (!currentThreadId) {
        const threadRes = await fetch('https://api.openai.com/v1/threads', {
          method: 'POST',
          headers: {
           Authorization: `Bearer ${OPENAI_API_KEY}`,

            'Content-Type': 'application/json',
            'OpenAI-Beta': 'assistants=v2'
          },
          body: JSON.stringify({})
        });
        const thread = await threadRes.json();
        currentThreadId = thread.id;
        setThreadId(currentThreadId);
      }

      // Create analysis prompt based on case
      let analysisPrompt;

      if (hasUserMessage) {
        // 🔹 CASE 2: User typed something - use their message directly
        console.log('📝 Case 2: User has custom question about the file');
        analysisPrompt = hasUserMessage;
      } else {
        // 🔹 CASE 1: No user message - use automatic analysis prompt
        console.log('🤖 Case 1: Automatic file analysis (no user message)');
        analysisPrompt = `Please provide comprehensive analysis of the uploaded content:

1. **Chart Analysis** (if charts/graphs are present):
  - Identify chart types and data structure
  - Analyze trends, patterns, and key insights
  - Highlight significant data points and outliers
  - Provide actionable recommendations

2. **Data Organization** (if raw data is present):
  - Present data in clear, organized format
  - Summarize key variables and statistics
  - Suggest appropriate visualizations
  - Identify important patterns or relationships

3. **Content Summary** (for any other content):
  - Extract and organize key information
  - Present findings in structured format
  - Highlight important points

Please provide thorough analysis regardless of file type.`;
      }

      // Add message with file
      await fetch(`https://api.openai.com/v1/threads/${currentThreadId}/messages`, {
        method: 'POST',
        headers: {
         Authorization: `Bearer ${OPENAI_API_KEY}`,

          'Content-Type': 'application/json',
          'OpenAI-Beta': 'assistants=v2'
        },
        body: JSON.stringify({
          role: 'user',
          content: analysisPrompt,
          attachments: [{
            file_id: fileId,
            tools: [{ type: 'code_interpreter' }]
          }]
        })
      });

      // Run assistant
      const runRes = await fetch(`https://api.openai.com/v1/threads/${currentThreadId}/runs`, {
        method: 'POST',
        headers: {
         Authorization: `Bearer ${OPENAI_API_KEY}`,

          'Content-Type': 'application/json',
          'OpenAI-Beta': 'assistants=v2'
        },
        body: JSON.stringify({
          assistant_id: 'asst_Ntc80oMfMDpw9gmE0ZrCv3vd'
        })
      });

      const run = await runRes.json();
      const runId = run.id;

      // Poll for completion
      let status = 'queued';
      let pollCount = 0;
      const maxPolls = 80;

      while (status !== 'completed' && status !== 'failed' && pollCount < maxPolls) {
        pollCount++;
        await new Promise(res => setTimeout(res, 1500));

        const statusRes = await fetch(`https://api.openai.com/v1/threads/${currentThreadId}/runs/${runId}`, {
          headers: {
           Authorization: `Bearer ${OPENAI_API_KEY}`,

            'OpenAI-Beta': 'assistants=v2'
          }
        });

        const statusData = await statusRes.json();
        status = statusData.status;
      }

      if (status !== 'completed') {
        throw new Error('File analysis timed out');
      }

      // Get results
      const messagesRes = await fetch(`https://api.openai.com/v1/threads/${currentThreadId}/messages`, {
        headers: {
         Authorization: `Bearer ${OPENAI_API_KEY}`,

          'OpenAI-Beta': 'assistants=v2'
        }
      });

      const messagesData = await messagesRes.json();
      const lastMessage = messagesData.data?.find(m => m.role === 'assistant');
      const analysis = lastMessage?.content[0]?.text?.value || 'Analysis completed';

      // 🔥 IMPORTANT: ADD to existing messages, don't replace them
      const newMessages = [
        ...messages.filter(m => !m.isSending), // Keep existing messages
        {
          text: hasUserMessage ? hasUserMessage : 'Analyze this file', // Show appropriate user message
          isUser: true,
          isSent: true,
          attachments: [{ // Show the attached file
            id: 'attached-file',
            name: file.name,
            type: file.type,
            url: file.uri
          }]
        },
        {
          text: analysis,
          isUser: false,
          isAnalysis: true
        }
      ];

      const newHistory = [
        ...chatHistory, // Keep existing history
        { role: 'user', content: hasUserMessage ? hasUserMessage : 'Please analyze this file' },
        { role: 'assistant', content: analysis }
      ];

      setMessages(newMessages);
      setChatHistory(newHistory);

      // Save the updated chat
      const chatData = {
        messages: newMessages,
        history: newHistory,
        hasAnalyzed: true,
        updatedAt: new Date().toISOString()
      };

      await saveChat(datasetId, chatData);

    } catch (error) {
      console.error('Attached file analysis failed:', error);

      // Add error message to existing chat
      setMessages(prev => [
        ...prev.filter(m => !m.isSending),
        {
          text: userMessage ? userMessage : 'Analyze this file',
          isUser: true,
          isSent: true
        },
        {
          text: `File analysis failed: ${error.message}`,
          isUser: false,
          isError: true
        }
      ]);
    }finally {
    setIsWaitingForResponse(false);
  }
  };
  if (isLoading) {
    return (
      <View style={styles.fullScreenLoader}>
        <Text style={styles.loadingText}>Loading your chart...</Text>
      </View>
    );
  }
const handleSourceSelected = (source: 'camera' | 'gallery' | 'files', multiple?: boolean) => {
  setShowFilePicker(false); // Close the picker first

  // Call the appropriate function based on user selection
  switch (source) {
    case 'camera':
      openCamera(setAttachedFiles); // ✅ Pass setAttachedFiles
      break;
    case 'gallery':
      openGallery(setAttachedFiles); // ✅ Pass setAttachedFiles
      break;
    case 'files':
      openDocumentPicker(setAttachedFiles); // ✅ Pass setAttachedFiles
      break;
  }
};
  const handleFilePickerCancel = () => {
    setShowFilePicker(false);
  };
  const handleEditMessage = (messageText: string, messageIndex: number) => {
    console.log('🔵 EDIT HANDLER CALLED!');
    console.log('🔵 Text to edit:', messageText);
    console.log('🔵 Index:', messageIndex);

    // 1. Put the message text back in the input field
    setInput(messageText);

    // 2. Remove the original message and its AI response
    setMessages(prev => {
      const newMessages = [...prev];

      // Find the AI response after this user message
      let itemsToRemove = 1; // At least remove the user message
      if (messageIndex + 1 < newMessages.length && !newMessages[messageIndex + 1].isUser) {
        itemsToRemove = 2; // Remove user message + AI response
      }

      newMessages.splice(messageIndex, itemsToRemove);
      console.log('🔵 Removed', itemsToRemove, 'messages');
      return newMessages;
    });

    // 3. Update chat history
    setChatHistory(prev => {
      if (prev.length >= 2) {
        return prev.slice(0, -2); // Remove last user + AI exchange
      }
      return prev;
    });

    console.log('🔵 Edit setup complete - user can now modify and send');
  };

  const handleCopyMessage = (messageText: string) => {
    console.log('🔵 Message copied:', messageText);
  };

  const handleFilePick = async (type: 'image' | 'document', multiple: boolean = false) => {
    setPickerType(type);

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

        setSelectedFiles(selectedFiles);
      } catch (error) {
        console.error('File picker error:', error);
        Alert.alert('Error', 'Failed to select file(s)');
      }
    } else {
      // For images, show the source picker (camera/gallery)
      setShowFilePicker(true);
    }
  };
  return (
    <><KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.outline }]}>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={toggleSidebar}
          activeOpacity={0.7}
        >
          <Icon name="menu" size={24} color={colors.text} />
        </TouchableOpacity>

        {imageUrl && !isEmptyState() && (
          <Image source={{ uri: imageUrl }} style={styles.thumbnail} />
        )}

        <View style={styles.titleContainer}>
          <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
            {getCurrentDatasetName()}
          </Text>
          {isEmptyState() && (
            <Text style={[styles.emptyStateSubtitle, { color: colors.secondaryText }]}>
              Ready to analyze your data
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => (navigation as any).navigate('Settings')}
        >
          <Icon name="settings" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>
      {/* Suggested Actions */}
      <View style={[styles.suggestionsContainer, { backgroundColor: colors.background }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.suggestionsScrollContainer]}
        >
          {['Summary', 'Key Insights', 'Data Table', 'Export CSV'].map((action) => (
            <TouchableOpacity
              key={action}
              style={[
                styles.suggestionPill,
                action === 'Export CSV' && { marginRight: 16 }, { backgroundColor: colors.accent }
              ]}
              onPress={() => handleSuggestion(action)}
            >
              <Text style={[styles.suggestionText, { color: colors.text }]}>{action}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Chat Messages */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[styles.messagesContainer, { backgroundColor: colors.background }]}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        onLayout={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >

    {/* Messages - Fixed version */}
{messages.map((msg, idx) => (
  <View key={idx} style={styles.messageContainer}>
    {msg.isUser ? (
      <>
        <ChatBubble
          message={msg}
          isUser={msg.isUser}
          messageIndex={idx}
          onEdit={handleEditMessage}
          onCopy={handleCopyMessage}
        />
        {msg.attachments && msg.attachments.length > 0 && (
          <View style={[styles.messageAttachments, { backgroundColor: colors.accent }]}>
            {msg.attachments.map(file => (
              <View key={file.id} style={styles.messageAttachment}>
                {isImageFile(file) ? (
                  <Image
                    source={{ uri: file.url }}
                    style={[styles.messageAttachmentImage, { backgroundColor: colors.accent }]}
                  />
                ) : (
                  <View style={[styles.messageAttachmentFile, { backgroundColor: colors.surface }]}>
                    <Ionicons name="document" size={16} color="#666" />
                    <Text style={[styles.messageAttachmentText, { color: colors.text }]}>
                      {file.name} ({formatFileSize(file.size)})
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </>
    ) : (
      <View>
        {msg.isError ? (
          <AIChatBubble
            message={msg}
            onRetry={() => handleRetry(idx)}
          />
        ) : msg.chartData ? (
          <View>
            {/* Show AI text response if it exists */}
            {msg.text && msg.text.trim() && (
              <AIChatBubble message={{ ...msg, chartData: undefined }} />
            )}

            {/* Render appropriate chart based on type */}
            {msg.chartData.type === 'pie' && (
              <PieChartComponent data={msg.chartData.data} />
            )}
            {msg.chartData.type === 'bar' && (
              <BarChartComponent data={msg.chartData.data} />
            )}
            {msg.chartData.type === 'line' && (
              <LineChartComponent data={msg.chartData.data} />
            )}
            {msg.chartData.type === 'stacked' && (
              <StackedBarChartComponent data={msg.chartData.data} />
            )}

            {/* Show message for unsupported chart types */}
            {!['pie', 'bar', 'line', 'stacked'].includes(msg.chartData.type) && (
              <View style={[styles.chartPreview, { backgroundColor: colors.surface }]}>
                <Text style={[styles.mockChartText, { color: colors.secondaryText }]}>
                  Chart detected but type not supported: {msg.chartData.type}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <>
            <AIChatBubble message={msg} />
            {idx === messages.length - 1 && !msg.isError && (
              <View style={styles.suggestions}>
                {['Show trend', 'Compare metrics', 'Predict values'].map((suggestion) => (
                  <TouchableOpacity
                    key={suggestion}
                    style={[styles.suggestionButton, { backgroundColor: colors.accent }]}
                    onPress={() => handleSuggestion(suggestion)}
                  >
                    <Text style={[styles.suggestionButtonText, { color: colors.text }]}>
                      {suggestion}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}
      </View>
    )}
  </View>
))}
{/* Loading bubble for waiting response */}
{isWaitingForResponse && (
  <LoadingBubble colors={colors} />
)}
{isAnalyzing && (
  <View style={styles.analyzingContainer}>
    <Text style={styles.analyzingText}>Analyzing your chart...</Text>
  </View>
)}
      </ScrollView>
      {/* File attachments preview */}
      {attachedFiles.length > 0 && (
        <View style={[styles.attachmentPreview, { backgroundColor: colors.surface }]}>
          <Text style={[styles.attachmentCount, { backgroundColor: colors.surface }]}>
            {attachedFiles.length} file(s) attached
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {attachedFiles.map(file => (
              <View key={file.id} style={styles.attachmentItem}>
                {isImageFile(file) ? (
                  <Image
                    source={{ uri: file.url }}
                    style={styles.attachmentImage} />
                ) : (
                  <View style={styles.attachmentFileIcon}>
                    <Ionicons name="document" size={20} color={colors.accent} />
                  </View>
                )}
                <View style={styles.attachmentInfo}>
                  <Text style={styles.attachmentName} numberOfLines={1}>
                    {file.name}
                  </Text>
                  <Text style={styles.attachmentSize}>
                    {formatFileSize(file.size)}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => removeAttachedFile(file.id)}
                  style={styles.removeButton}
                >
                  <Ionicons name="close-circle" size={20} color="#ff4444" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      )}
      {/* Input Area */}
      <View style={[styles.inputContainer, { backgroundColor: colors.background }]}>
        <TouchableOpacity
          style={[styles.attachButton, { backgroundColor: colors.background }]}
          onPress={handleFilePickerOpen}
        >
          <Ionicons name="attach" size={24} color={colors.accent} />
        </TouchableOpacity>

        <TextInput
          style={[styles.input, { backgroundColor: colors.surface }, { color: colors.text }]}
          value={input}
          onChangeText={setInput}
          placeholder="Ask about trends, predictions..."
          placeholderTextColor={colors.secondaryText}
          multiline
          editable={!isAnalyzing} />

        <TouchableOpacity
          style={[styles.sendButton, { backgroundColor: colors.background }]}
          onPress={() => sendMessage()}
        >
          <Ionicons
            name="send"
            size={24}
            color={colors.accent}
            style={  isAnalyzing || isWaitingForResponse || (!input.trim() && attachedFiles.length === 0) ? { opacity: 0.5 } : null} // ✅ Visual feedback
          />
        </TouchableOpacity>
      </View>

      <FileSourcePicker
        visible={showFilePicker}
        fileType="document"
        allowMultiple={true}
        onSelect={handleSourceSelected}
        onCancel={handleFilePickerCancel} />

      <FileSourcePicker
        visible={showFilePicker}
        fileType="document"
        allowMultiple={true}
        onSelect={handleSourceSelected}
        onCancel={handleFilePickerCancel} />

      {/* ADD THIS SIDEBAR COMPONENT HERE */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onDatasetSelect={handleDatasetSelect}
        currentDatasetId={currentDataset?.id}
        navigation={navigation} />

    </KeyboardAvoidingView><Modal
      visible={showWelcomeModal}
      animationType="slide"
      transparent={false}
      onRequestClose={() => setShowWelcomeModal(false)}
    >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.outline }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Welcome to Chart AI! 🎉</Text>
            <TouchableOpacity onPress={() => setShowWelcomeModal(false)}>
              <Icon name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={[styles.welcomeText, { color: colors.text }]}>
              Create your first dataset to start analyzing charts and data!
            </Text>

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
                  onPress={() => handleModalFilePick('image')}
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

            {/* Show selected files */}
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
                      onPress={() => setNewDataset(prev => ({ ...prev, files: [] }))}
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
              style={[styles.saveButton, { backgroundColor: colors.accent }, uploading && styles.saveButtonDisabled]}
              onPress={uploadModalDataset}
              disabled={uploading}
            >
              <Text style={styles.saveButtonText}>
                {uploading ? 'Creating Dataset...' : 'Create Dataset'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.skipButton, { backgroundColor: colors.surface, borderColor: colors.outline }]}
              onPress={() => setShowWelcomeModal(false)}
            >
              <Text style={[styles.skipButtonText, { color: colors.text }]}>Skip for Now</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>

        {/* File Source Picker for Images */}
        <FileSourcePicker
          visible={showFilePicker}
          fileType="image"
          allowMultiple={false}
          onSelect={(source) => {
            if (source === 'files') return; // Ignore files option for images
            handleModalImageSelected(source as 'camera' | 'gallery');
          }}
          onCancel={() => setShowFilePicker(false)}
        />
      </Modal></>
  );
};
export default ChatScreen;
