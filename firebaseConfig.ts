// firebase.ts - Compatible with your Firebase version
import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import { getFirestore } from 'firebase/firestore';
import { initializeAuth, getAuth, connectAuthEmulator } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// Your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyApBrwym9F85aCSoZh6pMVU14KeMk_ChY8",
  authDomain: "aicharts-c84af.firebaseapp.com",
  projectId: "aicharts-c84af",
  storageBucket: "aicharts-c84af.firebasestorage.app", 
  messagingSenderId: "437881663726",
  appId: "1:437881663726:web:4d266a9b73b33de2ed03ff",
  measurementId: "G-BCB7BPK66L"
};

console.log('🔥 Initializing Firebase app');
const app = initializeApp(firebaseConfig);
const storage = getStorage(app);
const db = getFirestore(app);
export const firestore = getFirestore(app);

// Initialize auth without explicit persistence (let Firebase handle it automatically)
let firebaseAuth;
try {
  console.log('🔥 Initializing Firebase Auth');
  firebaseAuth = initializeAuth(app);
  console.log('🔥 Firebase Auth initialized successfully');
} catch (error: any) {
  console.log('🔥 Auth already initialized, getting existing instance');
  firebaseAuth = getAuth(app);
}

// Export auth
export const auth = firebaseAuth;

// Force Firebase to use AsyncStorage by setting up auth state persistence manually
const setupAuthPersistence = async () => {
  try {
    console.log('🔥 Setting up manual auth persistence');
    
    // Force Firebase to initialize auth state
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Check if there's a current user
    const currentUser = auth.currentUser;
    console.log('🔥 Current user on startup:', currentUser?.email || 'null');
    
    // Test AsyncStorage access
    try {
      await AsyncStorage.setItem('firebase_test', 'test_value');
      const testValue = await AsyncStorage.getItem('firebase_test');
      await AsyncStorage.removeItem('firebase_test');
      console.log('🔥 AsyncStorage is accessible:', testValue === 'test_value');
    } catch (storageError) {
      console.error('🔥 AsyncStorage access failed:', storageError);
    }
    
    // Check all AsyncStorage keys
    const keys = await AsyncStorage.getAllKeys();
    const firebaseKeys = keys.filter(key => 
      key.toLowerCase().includes('firebase') || 
      key.toLowerCase().includes('auth')
    );
    
    console.log('🔥 Total AsyncStorage keys:', keys.length);
    console.log('🔥 Firebase-related keys:', firebaseKeys.length);
    
    if (firebaseKeys.length > 0) {
      console.log('🔥 Firebase keys found:', firebaseKeys);
    } else {
      console.log('🔥 No Firebase keys found in AsyncStorage');
    }
    
  } catch (error) {
    console.error('🔥 Error setting up auth persistence:', error);
  }
};

// Run setup
setupAuthPersistence();

// Helper functions
export const getCurrentUser = () => {
  const user = auth.currentUser;
  console.log('🔥 getCurrentUser called, user:', user?.email || 'null');
  return user;
};

export const isUserAuthenticated = () => {
  const authenticated = auth.currentUser !== null;
  console.log('🔥 isUserAuthenticated called, result:', authenticated);
  return authenticated;
};

export const signOut = async () => {
  try {
    console.log('🔥 Signing out user');
    await auth.signOut();
    
    console.log('🔥 User signed out successfully');
  } catch (error) {
    console.error('🔥 Error signing out:', error);
    throw error;
  }
};

export { app, storage, db };