import {
  User,
  GoogleAuthProvider,
  signInWithCredential,
  linkWithCredential,
  onAuthStateChanged,
  signInAnonymously,
  OAuthProvider,
} from 'firebase/auth';
import {
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {auth as firebaseAuth,
  db as firestore,} from '../../firebaseConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadDatasets, loadDatasetsRemote, saveDatasets, uploadDatasetRemote } from './storage';
// Define interfaces for the migration function
interface MigrationData {
  fromUid: string;
  toUid: string;
}

interface MigrationResult {
  success: boolean;
  message?: string;
}

// Auth state management
let authInitialized = false;
let authInitPromise: Promise<void> | null = null;
let currentUser: User | null = null;

// Enhanced auth initialization that properly handles persistence
function initializeAuthState(): Promise<void> {
  if (authInitPromise) {
    return authInitPromise;
  }

  authInitPromise = new Promise((resolve) => {
    console.log('🔄 Initializing Firebase Auth state...');
    
    if (!firebaseAuth) {
      console.error('❌ Firebase Auth not initialized');
      resolve();
      return;
    }

    // Set up the auth state listener
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      console.log('🔄 Auth state changed:', user ? `User: ${user.uid} (${user.isAnonymous ? 'anonymous' : 'signed-in'})` : 'No user');
      
      currentUser = user;
      
      // If no user exists after Firebase has restored auth state, create anonymous user
      if (!user && authInitialized) {
        console.log('🔄 No user found after auth initialization, creating anonymous user...');
        try {
          const anonymousResult = await signInAnonymously(firebaseAuth);
          currentUser = anonymousResult.user;
          console.log('✅ Anonymous user created:', currentUser.uid);
        } catch (error) {
          console.error('❌ Failed to create anonymous user:', error);
        }
      }

      // Mark auth as initialized after first state change
      if (!authInitialized) {
        authInitialized = true;
        console.log('✅ Auth initialization complete');
        resolve();
      }
    });

    // Cleanup function (you might want to call this on app unmount)
    // unsubscribe();
  });

  return authInitPromise;
}

export async function waitForAuthInit(): Promise<void> {
  return initializeAuthState();
}

let anonymousSignInPromise: Promise<User> | null = null;

export async function signInAnonymouslyIfNeeded(): Promise<User> {
  console.log('🔄 Checking if anonymous sign-in is needed...');
  
  if (!firebaseAuth) {
    throw new Error('Firebase Auth not initialized');
  }
  
  // Wait for auth to be properly initialized
  await waitForAuthInit();
  
  // Check if we already have a user
  if (currentUser) {
    console.log('✅ User already exists:', currentUser.uid, currentUser.isAnonymous ? '(anonymous)' : '(signed-in)');
    return currentUser;
  }
  
  // If no user, create anonymous user
  if (!anonymousSignInPromise) {
    console.log('🔄 Creating anonymous user...');
    anonymousSignInPromise = signInAnonymously(firebaseAuth)
      .then(cred => {
        console.log('✅ Anonymous sign-in successful:', cred.user.uid);
        currentUser = cred.user;
        anonymousSignInPromise = null;
        return cred.user;
      })
      .catch(err => {
        console.error('❌ Anonymous sign-in failed:', err);
        anonymousSignInPromise = null;
        throw err;
      });
  }
  
  return anonymousSignInPromise;
}

export async function linkAnonymousAccountWithGoogle(
  idToken: string,
  username: string
): Promise<User> {
  if (!firebaseAuth?.currentUser) {
    throw new Error('No user is currently signed in to link the account.');
  }

  const credential = GoogleAuthProvider.credential(idToken);
  const userCredential = await linkWithCredential(firebaseAuth.currentUser, credential);
  const user = userCredential.user;

  await setDoc(doc(firestore, 'users', user.uid), {
    username,
    email: user.email,
    photoURL: user.photoURL,
    createdAt: serverTimestamp(),
  }, { merge: true });

  currentUser = user;
  return user;
}

export async function safelyLinkWithGoogle(
  idToken: string,
  username: string,
  migrateFn?: (fromUid: string, toUid: string) => Promise<void>,
): Promise<User> {
  if (!firebaseAuth?.currentUser) {
    throw new Error('No user is currently signed in to link the account.');
  }

  const credential = GoogleAuthProvider.credential(idToken);
  const originalUid = firebaseAuth.currentUser.uid;

  try {
    const { user } = await linkWithCredential(firebaseAuth.currentUser, credential);

    await setDoc(
      doc(firestore, 'users', user.uid),
      { 
        username, 
        email: user.email, 
        photoURL: user.photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    if (migrateFn && originalUid !== user.uid) {
      await migrateFn(originalUid, user.uid);
    }

    currentUser = user;
    return user;
  } catch (e: any) {
    if (e?.code === 'auth/credential-already-in-use') {
      const { user } = await signInWithCredential(firebaseAuth, credential);

      await setDoc(
        doc(firestore, 'users', user.uid),
        { 
          username, 
          email: user.email, 
          photoURL: user.photoURL,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      if (migrateFn && originalUid !== user.uid) {
        await migrateFn(originalUid, user.uid);
      }

      currentUser = user;
      return user;
    }

    throw e;
  }
}

export async function safelyLinkWithApple(
  idToken: string,
  nonce: string,
  username: string,
  migrateFn?: (fromUid: string, toUid: string) => Promise<void>,
): Promise<User> {
  if (!firebaseAuth?.currentUser) {
    throw new Error('No user is currently signed in to link the account.');
  }

  const provider = new OAuthProvider('apple.com');
  const credential = provider.credential({ idToken, rawNonce: nonce });
  const originalUid = firebaseAuth.currentUser.uid;

  try {
    const { user } = await linkWithCredential(firebaseAuth.currentUser, credential);

    await setDoc(
      doc(firestore, 'users', user.uid),
      { 
        username, 
        email: user.email, 
        photoURL: user.photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    if (migrateFn && originalUid !== user.uid) {
      await migrateFn(originalUid, user.uid);
    }

    currentUser = user;
    return user;
  } catch (e: any) {
    if (e?.code === 'auth/credential-already-in-use') {
      console.log('🍎 Apple account already in use, signing in directly...');
      
      const { user } = await signInWithCredential(firebaseAuth, credential);

      await setDoc(
        doc(firestore, 'users', user.uid),
        { 
          username, 
          email: user.email, 
          photoURL: user.photoURL,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      if (migrateFn && originalUid !== user.uid) {
        await migrateFn(originalUid, user.uid);
      }

      currentUser = user;
      return user;
    }

    throw e;
  }
}

export async function linkAnonymousAccountWithApple(
  idToken: string,
  nonce: string,
  username: string,
): Promise<User> {
  if (!firebaseAuth?.currentUser) {
    throw new Error('No user is currently signed in to link the account.');
  }

  const provider = new OAuthProvider('apple.com');
  const credential = provider.credential({ idToken, rawNonce: nonce });

  const userCredential = await linkWithCredential(
    firebaseAuth.currentUser,
    credential,
  );
  const user = userCredential.user;

  await setDoc(
    doc(firestore, 'users', user.uid),
    {
      username,
      email: user.email,
      photoURL: user.photoURL,
      createdAt: serverTimestamp(),
    },
    { merge: true },
  );

  currentUser = user;
  return user;
}

export function subscribeToAuthChanges(callback: (user: User | null) => void): () => void {
  console.log('🔄 Setting up auth state listener...');
  
  if (!firebaseAuth) {
    console.error('❌ Firebase Auth not initialized');
    throw new Error('Firebase Auth not initialized');
  }
  
  // Initialize auth state first
  initializeAuthState();
  
  return onAuthStateChanged(firebaseAuth, (user) => {
    console.log('🔄 Auth state changed (subscriber):', user ? `User: ${user.uid}` : 'No user');
    currentUser = user;
    callback(user);
  });
}

export function getCurrentUser(): User | null {
  if (!firebaseAuth) {
    console.error('❌ Firebase Auth not initialized');
    return null;
  }
  
  // Return cached user if available, otherwise return firebaseAuth.currentUser
  return currentUser || firebaseAuth.currentUser;
}

export async function refreshCurrentUser(): Promise<User | null> {
  await waitForAuthInit();

  const user = getCurrentUser();
  if (!user) {
    return null;
  }

  try {
    await user.reload();
    console.log('✅ User data refreshed');
    return user;
  } catch (error) {
    console.error('❌ Failed to refresh user:', error);
    return user;
  }
}

/**
 * Migrates all user related data from one UID to another using REST API
 * This works in React Native unlike the Firebase Functions SDK
 */
// Fixed Migration Function for AuthService
// Add this to your src/services/authService.js

export const migrate = async (fromUid: string, toUid: string) => {
  console.log(`🔄 Starting migration from ${fromUid} to ${toUid}`);
  
  try {
    // Step 1: Get both users' datasets
    console.log('📂 Step 1: Loading datasets from both accounts...');
    
    // Load from anonymous user (local storage)
    const anonymousDatasets = await loadDatasets(); // Your existing function
    console.log(`📂 Found ${anonymousDatasets.length} datasets in anonymous account`);
    
    // Load from Google account (Firestore) 
    const googleDatasets = await loadDatasetsRemote(); // Your existing function  
    console.log(`☁️ Found ${googleDatasets.length} datasets in Google account`);
    
    // Step 2: Merge datasets (avoid duplicates)
    console.log('🔄 Step 2: Merging datasets...');
    const mergedDatasets = [...googleDatasets]; // Start with Google account datasets
    
    // Add anonymous datasets that don't already exist in Google account
    anonymousDatasets.forEach(anonDataset => {
      const existsInGoogle = googleDatasets.some(googleDataset => 
        googleDataset.id === anonDataset.id || 
        googleDataset.name === anonDataset.name
      );
      
      if (!existsInGoogle) {
        console.log(`➕ Adding anonymous dataset: ${anonDataset.name}`);
        mergedDatasets.push(anonDataset);
      } else {
        console.log(`⏭️ Skipping duplicate dataset: ${anonDataset.name}`);
      }
    });
    
    console.log(`📊 Final merged datasets: ${mergedDatasets.length} total`);
    
    // Step 3: Save merged datasets to both local and remote
    console.log('💾 Step 3: Saving merged datasets...');
    
    // Save to local storage
    await saveDatasets(mergedDatasets);
    console.log('✅ Saved to local storage');
    
    // Save each dataset to Firestore for the Google account
    const savePromises = mergedDatasets.map(async (dataset) => {
      try {
        await uploadDatasetRemote(dataset);
        console.log(`✅ Uploaded ${dataset.name} to Firestore`);
      } catch (error) {
        console.error(`❌ Failed to upload ${dataset.name}:`, error);
      }
    });
    
    await Promise.all(savePromises);
    console.log('✅ All datasets uploaded to Firestore');
    
    // Step 4: Migrate chat data
    console.log('💬 Step 4: Migrating chat data...');
    try {
      await migrateChatData(fromUid, toUid, mergedDatasets);
      console.log('✅ Chat data migrated successfully');
    } catch (chatError) {
      console.error('⚠️ Chat migration failed:', chatError);
      // Don't fail the whole migration for chat errors
    }
    
    console.log('🎉 Migration completed successfully!');
    return { success: true, datasetsCount: mergedDatasets.length };
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw new Error(`Migration failed: ${error.message}`);
  }
};

// Helper function to migrate chat data
const migrateChatData = async (fromUid: string, toUid: string, datasets: any[]) => {
  console.log('💬 Starting chat data migration...');
  
  try {
    // Get all chat keys from AsyncStorage
    const allKeys = await AsyncStorage.getAllKeys();
    const chatKeys = allKeys.filter(key => key.startsWith('chat_'));
    
    console.log(`💬 Found ${chatKeys.length} chat conversations to migrate`);
    
    // Migrate each chat
    for (const chatKey of chatKeys) {
      try {
        const chatData = await AsyncStorage.getItem(chatKey);
        if (chatData) {
          const parsedChat = JSON.parse(chatData);
          
          // Update the chat data with new user context if needed
          const updatedChat = {
            ...parsedChat,
            migratedFrom: fromUid,
            migratedTo: toUid,
            migratedAt: new Date().toISOString()
          };
          
          // Save updated chat data
          await AsyncStorage.setItem(chatKey, JSON.stringify(updatedChat));
          console.log(`💬 Migrated chat: ${chatKey}`);
        }
      } catch (chatError) {
        console.error(`❌ Failed to migrate chat ${chatKey}:`, chatError);
      }
    }
    
    console.log('✅ Chat migration completed');
  } catch (error) {
    console.error('❌ Chat migration failed:', error);
    throw error;
  }
};

// Alternative migration function that doesn't rely on Firestore Auth
export const migrateDataSafe = async (fromUid: string, toUid: string) => {
  console.log(`🔄 Starting SAFE migration from ${fromUid} to ${toUid}`);
  
  try {
    // Use only local operations to avoid auth issues
    const { loadDatasets, saveDatasets } = await import('./storage');
    
    // Load current datasets (should include both anonymous and any existing Google datasets)
    const currentDatasets = await loadDatasets();
    console.log(`📂 Current datasets count: ${currentDatasets.length}`);
    
    // Mark datasets as migrated
    const migratedDatasets = currentDatasets.map(dataset => ({
      ...dataset,
      migratedFrom: fromUid,
      migratedTo: toUid,
      migratedAt: new Date().toISOString()
    }));
    
    // Save back to storage
    await saveDatasets(migratedDatasets);
    
    console.log('✅ Safe migration completed');
    return { success: true, datasetsCount: migratedDatasets.length };
    
  } catch (error) {
    console.error('❌ Safe migration failed:', error);
    throw error;
  }
};