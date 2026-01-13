// src/services/storage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { storage, firestore } from '../../firebaseConfig';
import { auth, db } from '../../firebaseConfig';
import { Dataset } from './types';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  serverTimestamp,
  deleteDoc,
  updateDoc,
} from 'firebase/firestore';

// Keys for AsyncStorage
const STORAGE_KEYS = {
  DATASETS: '@datasets',
  CHATS: '@chats'
};
export const DeleteDataset = async (datasetId: string): Promise<void> => {
  try {
    // 1. Get current datasets
    const allDatasets = await loadDatasets();
    
    // 2. Verify dataset exists before deletion
    const datasetExists = allDatasets.some(d => d.id === datasetId);
    if (!datasetExists) {
      console.warn('Dataset not found for deletion:', datasetId);
      return;
    }

    // 3. Update local storage first (for instant UI response)
    const updatedDatasets = allDatasets.filter(d => d.id !== datasetId);
    await AsyncStorage.setItem('@datasets', JSON.stringify(updatedDatasets));

    // 4. Sync with Firestore
    const uid = auth.currentUser?.uid;
    if (uid) {
      const datasetRef = doc(db, 'users', uid, 'datasets', datasetId);
      await deleteDoc(datasetRef);
      console.log('Firestore deletion successful for:', datasetId);
    }
  } catch (error) {
    console.error('Complete deletion failed:', error);
    throw error;
  }
};
const filterValidDatasets = (datasets: any[]): Dataset[] => {
  return datasets.filter(dataset => {
    // Must have a valid name (not empty, not just whitespace)
    const hasValidName = dataset.name && dataset.name.trim().length > 0;
    // Must have a valid id
    const hasValidId = dataset.id && dataset.id.trim().length > 0;
    // Must not be a welcome/default dataset
    const isNotWelcome = dataset.id !== 'welcome' && dataset.datasetType !== 'welcome';
    
    return hasValidName && hasValidId && isNotWelcome;
  });
};
// In your storage.ts file
export const renameDataset = async (datasetId: string, newName: string) => {
  try {
    console.log('try to rename');
    const allDatasets = await loadDatasets();
    const updatedDatasets = allDatasets.map(d => 
      d.id === datasetId ? { ...d, name: newName } : d
    );
    await saveDatasets(updatedDatasets);

    // Update Firestore
    const uid = auth.currentUser?.uid;
    if (uid) {
      const datasetRef = doc(db, 'users', uid, 'datasets', datasetId);
      await updateDoc(datasetRef, { 
        name: newName,
        updatedAt: serverTimestamp() 
      });
    }

    return updatedDatasets;
  } catch (error) {
    console.error('Error renaming dataset:', error);
    throw error;
  }
};

// Save datasets
export const saveDatasets = async (datasetsToSave: Dataset[]) => {
  try {
    // 1. Load existing datasets
    const existingDatasets = await loadDatasets();
    
    // 2. Create a map for quick lookup
    const existingMap = new Map(existingDatasets.map(d => [d.id, d]));
    
    // 3. Update the map with new datasets
    datasetsToSave.forEach(newDataset => {
      existingMap.set(newDataset.id, newDataset);
    });
    
    // 4. Convert back to array and filter invalid datasets
    const mergedDatasets = Array.from(existingMap.values());
    const validDatasets = filterValidDatasets(mergedDatasets);
    
    // 5. Save the merged list
    await AsyncStorage.setItem(STORAGE_KEYS.DATASETS, JSON.stringify(validDatasets));
    
    console.log('💾 Saved datasets:', validDatasets.map(d => d.name));
  } catch (error) {
    console.error('Failed to save datasets', error);
    throw error;
  }
};
// Load datasets
export const loadDatasets = async (): Promise<Dataset[]> => {
  try {
    const datasets = await AsyncStorage.getItem(STORAGE_KEYS.DATASETS);
    const parsedDatasets = datasets ? JSON.parse(datasets) : [];
    
    // Filter out invalid datasets when loading
    const validDatasets = filterValidDatasets(parsedDatasets);
    console.log('📂 Loading datasets:', validDatasets.map(d => ({ id: d.id, name: d.name })));
    
    // If we filtered out invalid datasets, save the cleaned version
    if (validDatasets.length !== parsedDatasets.length) {
      console.log('🧹 Cleaned invalid datasets, saving updated list');
      await AsyncStorage.setItem(STORAGE_KEYS.DATASETS, JSON.stringify(validDatasets));
    }
    
    return validDatasets;
  } catch (error) {
    console.error('Failed to load datasets', error);
    return [];
  }
};
// Save chat history for a dataset
export const saveChat = async (datasetId: string, chatData: any) => {
  try {
    console.log('💾 Saving chat for dataset:', datasetId);
    console.log('💾 Chat data being saved:', {
      messageCount: chatData.messages?.length || 0,
      hasAnalyzed: chatData.hasAnalyzed,
      updatedAt: chatData.updatedAt
    });
    
    // Save with consistent key format
    await AsyncStorage.setItem(`chat_${datasetId}`, JSON.stringify(chatData));
    console.log('✅ Chat saved successfully for dataset:', datasetId);
  } catch (error) {
    console.error('❌ Local save failed:', error);
    throw error;
  }
};

// Load chat history for a dataset
export const loadChat = async (datasetId: string) => {
  try {
    console.log('📂 Loading chat for dataset:', datasetId);
    
    // Load with consistent key format
    const chatDataString = await AsyncStorage.getItem(`chat_${datasetId}`);
    
    if (!chatDataString) {
      console.log('📂 No saved chat found for dataset:', datasetId);
      return null;
    }
    
    const chatData = JSON.parse(chatDataString);
    
    console.log('📂 Loaded chat data:', {
      messageCount: chatData.messages?.length || 0,
      hasAnalyzed: chatData.hasAnalyzed,
      updatedAt: chatData.updatedAt
    });
    
    return chatData;
  } catch (error) {
    console.error('❌ Failed to load chat for dataset:', datasetId, error);
    return null;
  }
};
// Helper to load all chats (if needed)
export const loadAllChats = async () => {
  try {
    // Get all keys from AsyncStorage
    const allKeys = await AsyncStorage.getAllKeys();
    
    // Filter for chat keys
    const chatKeys = allKeys.filter(key => key.startsWith('chat_'));
    
    // Load all chat data
    const chatEntries = await AsyncStorage.multiGet(chatKeys);
    
    const allChats = {};
    chatEntries.forEach(([key, value]) => {
      if (value) {
        const datasetId = key.replace('chat_', '');
        allChats[datasetId] = JSON.parse(value);
      }
    });
    
    return allChats;
  } catch (error) {
    console.error('❌ Failed to load all chats', error);
    return {};
  }
};
// -------- Firestore helpers ---------

export const uploadDatasetRemote = async (dataset: any) => {
  try {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      console.warn('❌ No authenticated user - cannot upload to Firebase');
      return;
    }

    // Validate dataset
    if (!dataset.name || dataset.name.trim().length === 0) {
      console.warn('⚠️ Skipping upload of dataset with empty name');
      return;
    }

    console.log(`☁️ Uploading dataset "${dataset.name}" to Firebase for user: ${uid}`);

    const ref = doc(collection(db, 'users', uid, 'datasets'), dataset.id);
    await setDoc(ref, { 
      ...dataset, 
      userId: uid, // Ensure correct user ID
      updatedAt: serverTimestamp() 
    });

    console.log(`✅ Successfully uploaded dataset: ${dataset.name}`);
  } catch (error) {
    console.error(`❌ Failed to upload dataset:`, error);
    throw error;
  }
};
// Add this debugging function to check what's actually stored:
export const debugChatStorage = async (datasetId: string) => {
  try {
    console.log('🔍 DEBUG: Checking storage for dataset:', datasetId);
    
    // Check all storage keys
    const allKeys = await AsyncStorage.getAllKeys();
    console.log('🔍 All AsyncStorage keys:', allKeys);
    
    // Check for our specific chat key
    const chatKey = `chat_${datasetId}`;
    const chatData = await AsyncStorage.getItem(chatKey);
    
    console.log('🔍 Chat key:', chatKey);
    console.log('🔍 Chat data exists:', !!chatData);
    
    if (chatData) {
      const parsed = JSON.parse(chatData);
      console.log('🔍 Parsed chat data:', {
        messageCount: parsed.messages?.length || 0,
        hasAnalyzed: parsed.hasAnalyzed,
        updatedAt: parsed.updatedAt
      });
    }
    
    return chatData;
  } catch (error) {
    console.error('🔍 Debug storage error:', error);
    return null;
  }
};
// ✅ FIXED: Load remote datasets with filtering
export const loadDatasetsRemote = async (): Promise<Dataset[]> => {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  
  try {
    const snapshot = await getDocs(collection(db, 'users', uid, 'datasets'));
    const remoteDatasets = snapshot.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name || '',
        description: data.description || '',
        fileUrl: data.fileUrl || '',
        fileType: data.fileType || 'document',
        updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        userId: uid,
        originalFileName: data.originalFileName || data.name || ''
      };
    });
    
    // Filter out invalid datasets from remote as well
    const validRemoteDatasets = filterValidDatasets(remoteDatasets);
    console.log('☁️ Loading remote datasets:', validRemoteDatasets.map(d => ({ id: d.id, name: d.name })));
    
    return validRemoteDatasets;
  } catch (error) {
    console.error('Error loading remote datasets:', error);
    return [];
  }
};

export const saveChatRemote = async (datasetId: string, chatData: any) => {
  try {
    const cleanChatData = {
      messages: chatData.messages || [],
      history: chatData.history || [],
      hasAnalyzed: chatData.hasAnalyzed || false,
      updatedAt: chatData.updatedAt || new Date().toISOString(),
      // Additional fields with null checks
      ...(chatData.chartData && { chartData: chatData.chartData }),
      ...(chatData.analysisType && { analysisType: chatData.analysisType }),
    };

    const sanitizedData = JSON.parse(JSON.stringify(cleanChatData, (key, value) => 
      value === undefined ? null : value
    ));

    const userId = auth.currentUser?.uid;
    if (!userId) {
      console.log('User not authenticated - saving locally only');
      return; // Skip remote save but don't throw error
    }

    const docRef = doc(firestore, 'users', userId, 'datasets', datasetId);
    await setDoc(docRef, sanitizedData, { merge: true });
    console.log('✅ Chat saved to Firestore successfully');
  } catch (error) {
    if (error.message !== 'User not authenticated') {
      console.error('❌ Error saving chat to Firestore:', error);
      throw error;
    }
  }
};
export const loadRemoteChat = async (datasetId: string) => {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  
  // Option 1: Loading from dataset document
  const datasetRef = doc(db, 'users', uid, 'datasets', datasetId);
  const snap = await getDoc(datasetRef);
  return snap.exists() ? snap.data().chatData : null;
};
export const saveChatToFirebase = async (datasetId: string, chatData: any) => {
  try {
    if (!auth.currentUser?.uid) {
      console.log('⚠️ User not authenticated, skipping Firebase save');
      return;
    }
    
    await saveChatRemote(datasetId, chatData);
    console.log('☁️ Saved chat to Firebase for dataset:', datasetId);
  } catch (error) {
    console.log('Remote save skipped:', error.message);
    // Don't throw error - this is for exit save
  }
};