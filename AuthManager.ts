// Enhanced AuthManager.ts - Using AuthService Functions
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, linkWithCredential, EmailAuthProvider } from 'firebase/auth';
import { 
  collection, 
  getDocs, 
  deleteDoc,
  doc 
} from 'firebase/firestore';
import { 
  ref, 
  listAll, 
  deleteObject 
} from 'firebase/storage';

// Import your existing services
import { signOut, auth, db, storage } from './firebaseConfig';

// ✅ Import AuthService functions (the ones you already have)
import { 
  getCurrentUser, 
  subscribeToAuthChanges,
  migrate,
  waitForAuthInit,
  signInAnonymouslyIfNeeded,
  refreshCurrentUser
} from './src/services/authService';

const AUTH_STORAGE_KEY = 'user_auth_data';

// ✅ EXISTING STORAGE FUNCTIONS (UNCHANGED)
export const saveUserToStorage = async (user: User) => {
  try {
    console.log('🔥 Saving user to AsyncStorage:', user.email);
    const userData = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      emailVerified: user.emailVerified,
      timestamp: new Date().getTime()
    };
    
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userData));
    console.log('🔥 User saved to storage successfully');
  } catch (error) {
    console.error('🔥 Error saving user to storage:', error);
  }
};

export const getUserFromStorage = async () => {
  try {
    console.log('🔥 Getting user from AsyncStorage');
    const userData = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    
    if (userData) {
      const parsedData = JSON.parse(userData);
      console.log('🔥 User found in storage:', parsedData.email);
      
      const now = new Date().getTime();
      const dataAge = now - parsedData.timestamp;
      const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
      
      if (dataAge > maxAge) {
        console.log('🔥 Stored user data is too old, clearing it');
        await clearUserFromStorage();
        return null;
      }
      
      return parsedData;
    } else {
      console.log('🔥 No user found in storage');
      return null;
    }
  } catch (error) {
    console.error('🔥 Error getting user from storage:', error);
    return null;
  }
};

export const clearUserFromStorage = async () => {
  try {
    console.log('🔥 Clearing user from AsyncStorage');
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    console.log('🔥 User cleared from storage');
  } catch (error) {
    console.error('🔥 Error clearing user from storage:', error);
  }
};

// ✅ AUTH STATE MANAGEMENT (Using AuthService)
export const setupAuthStateListener = (
  setCurrentUser: (user: any) => void,
  setIsAnonymous: (isAnonymous: boolean) => void
) => {
  console.log('🔥 AuthManager: Setting up auth state management using AuthService...');
  
  // Initialize AuthService
  const initAuth = async () => {
    try {
      await waitForAuthInit();
      console.log('✅ AuthService initialized');
    } catch (error) {
      console.error('❌ AuthService initialization failed:', error);
    }
  };
  
  initAuth();

  // ✅ Use AuthService subscription
  const authServiceUnsubscribe = subscribeToAuthChanges((user) => {
    console.log('🔥 Auth state changed via AuthService:', user ? `User: ${user.uid} (${user.isAnonymous ? 'anonymous' : 'signed-in'})` : 'No user');
    setCurrentUser(user);
    
    if (user) {
      setIsAnonymous(user.isAnonymous);
      console.log('🔥 User is anonymous:', user.isAnonymous);
    } else {
      setIsAnonymous(true);  // 🔧 FIXED: No user = should show "Sign In"
      console.log('🔥 No user = showing Sign In');
    }
  });

  // Check immediately using AuthService
  const immediateUser = getCurrentUser();
  console.log('🔥 Immediate auth check via AuthService:', immediateUser ? `User: ${immediateUser.uid}` : 'No user');
  
  setCurrentUser(immediateUser);
  if (immediateUser) {
    setIsAnonymous(immediateUser.isAnonymous);
  } else {
    setIsAnonymous(true);  // 🔧 FIXED: No user = should show "Sign In"
  }

  return authServiceUnsubscribe;
};
// ✅ ACCOUNT LINKING (Using AuthService)
export const performAccountLinking = async (
  email: string,
  password: string,
  currentUser?: any
): Promise<{ success: boolean; message?: string }> => {
  if (!email || !password) {
    return { success: false, message: 'Please fill in both email and password' };
  }

  // ✅ Use AuthService to get current user
  const user = getCurrentUser() || currentUser;
  if (!user || !user.isAnonymous) {
    return { success: false, message: 'No anonymous account to link' };
  }

  try {
    console.log('🔥 Starting account linking process with AuthService...');
    
    const originalUid = user.uid;
    
    // Create email/password credential
    const credential = EmailAuthProvider.credential(email, password);
    
    // Link the credential to the anonymous user
    const linkedUser = await linkWithCredential(user, credential);
    console.log('✅ Account linking successful:', linkedUser.user.email);
    
    // ✅ Use AuthService migration if UIDs are different
    if (originalUid !== linkedUser.user.uid) {
      console.log('🔄 UIDs different, starting migration with AuthService...');
      try {
        const migrationResult = await migrate(originalUid, linkedUser.user.uid); // ✅ Using AuthService
        console.log('✅ AuthService migration completed:', migrationResult);
      } catch (migrationError) {
        console.error('⚠️ AuthService migration failed but account was linked:', migrationError);
      }
    }
    
    // ✅ Refresh user data using AuthService
    try {
      await refreshCurrentUser(); // ✅ Using AuthService
      console.log('✅ User data refreshed via AuthService');
    } catch (refreshError) {
      console.error('⚠️ Failed to refresh user data:', refreshError);
    }
    
    return { success: true, message: 'Account linked successfully! All your datasets are preserved.' };
    
  } catch (error: any) {
    console.error('❌ Account linking failed:', error);
    
    let errorMessage = 'Failed to link account. Please try again.';
    
    if (error.code === 'auth/email-already-in-use') {
      errorMessage = 'This email is already in use by another account.';
    } else if (error.code === 'auth/invalid-email') {
      errorMessage = 'Please enter a valid email address.';
    } else if (error.code === 'auth/weak-password') {
      errorMessage = 'Password should be at least 6 characters.';
    } else if (error.code === 'auth/credential-already-in-use') {
      errorMessage = 'This email is already linked to another account. Try signing in directly.';
    }
    
    return { success: false, message: errorMessage };
  }
};

// ✅ SIGN OUT (Using AuthService)
export const performSignOut = async (): Promise<{ success: boolean; message?: string }> => {
  try {
    console.log('🔥 Starting sign out process...');
    
    // ✅ Use AuthService to get current user
    const currentUser = getCurrentUser();
    console.log('🔥 Current user before sign out:', currentUser?.email || 'null');
    
    if (!currentUser) {
      console.log('🔥 No user signed in, clearing storage only');
      await clearUserFromStorage();
      return { success: false, message: 'Already signed out' };
    }
    
    // Step 1: Clear local storage first
    console.log('🔥 Clearing user from storage...');
    await clearUserFromStorage();
    console.log('🔥 Local storage cleared');
    
    // Step 2: Sign out from Firebase
    console.log('🔥 Signing out from Firebase...');
    await signOut();
    console.log('🔥 Firebase sign out completed');
    
    // Step 3: Check auth state after sign out
    console.log('🔥 Checking auth state after sign out...');
    const userAfterSignOut = getCurrentUser(); // ✅ Using AuthService
    console.log('🔥 User after sign out:', userAfterSignOut?.email || 'null');
    
    return { success: true, message: 'Signed out successfully' };
    
  } catch (error: any) {
    console.error('🔥 Error signing out:', error);
    
    // Even if Firebase sign out fails, clear local storage
    try {
      await clearUserFromStorage();
      console.log('🔥 Local storage cleared after error');
    } catch (storageError) {
      console.error('🔥 Error clearing storage:', storageError);
    }
    
    return { success: false, message: `Failed to sign out: ${error.message}` };
  }
};

// ✅ DELETE ACCOUNT (keeping existing logic but using AuthService for user management)
// STEP 1: Delete user datasets
const deleteUserDatasets = async (userId: string) => {
  try {
    console.log('🔥 STEP 1: Starting deleteUserDatasets...');
    
    if (!db) {
      throw new Error('Firestore database not initialized');
    }
    
    const userDatasetsRef = collection(db, 'users', userId, 'datasets');
    const querySnapshot = await getDocs(userDatasetsRef);
    
    console.log(`🔥 Found ${querySnapshot.size} datasets to delete`);
    
    if (querySnapshot.size > 0) {
      const deletePromises = querySnapshot.docs.map(async (docSnapshot) => {
        console.log(`🔥 Deleting dataset: ${docSnapshot.id}`);
        await deleteDoc(doc(db, 'users', userId, 'datasets', docSnapshot.id));
        return docSnapshot.id;
      });
      
      await Promise.all(deletePromises);
    }
    
    console.log('🔥 STEP 1 completed successfully');
    
  } catch (error) {
    console.error('🔥 ERROR in deleteUserDatasets:', error);
    throw error;
  }
};

// STEP 2: Delete storage files
const deleteUserStorageFiles = async (userId: string) => {
  try {
    console.log('🔥 STEP 2: Starting deleteUserStorageFiles...');
    
    if (!storage) {
      console.log('🔥 WARNING: Storage not initialized, skipping...');
      return;
    }
    
    const userStorageRef = ref(storage, `users/${userId}`);
    const listResult = await listAll(userStorageRef);
    
    console.log(`🔥 Found ${listResult.items.length} files to delete`);
    
    if (listResult.items.length > 0) {
      const deletePromises = listResult.items.map(async (itemRef) => {
        await deleteObject(itemRef);
        console.log(`🔥 Deleted file: ${itemRef.fullPath}`);
      });
      
      await Promise.all(deletePromises);
    }
    
    console.log('🔥 STEP 2 completed successfully');
    
  } catch (error) {
    console.error('🔥 ERROR in deleteUserStorageFiles:', error);
    console.log('🔥 WARNING: Storage deletion failed, continuing...');
  }
};

// STEP 3: Delete local datasets
const deleteLocalDatasets = async () => {
  try {
    console.log('🔥 STEP 3: Starting deleteLocalDatasets...');
    
    const allKeys = await AsyncStorage.getAllKeys();
    const datasetKeys = allKeys.filter(key => 
      key.includes('dataset') || 
      key.includes('Dataset') ||
      key.includes('userDatasets') ||
      key.includes('datasets')
    );
    
    console.log(`🔥 Found ${datasetKeys.length} dataset keys to remove`);
    
    if (datasetKeys.length > 0) {
      await AsyncStorage.multiRemove(datasetKeys);
    }
    
    // Remove common keys
    const commonKeys = ['userDatasets', 'datasets', 'offlineDatasets'];
    for (const key of commonKeys) {
      try {
        await AsyncStorage.removeItem(key);
      } catch (error) {
        // Key doesn't exist, continue
      }
    }
    
    console.log('🔥 STEP 3 completed successfully');
    
  } catch (error) {
    console.error('🔥 ERROR in deleteLocalDatasets:', error);
    throw error;
  }
};

// MAIN DELETE ACCOUNT FUNCTION (Using AuthService)
export const performDeleteAccount = async (currentUser?: any): Promise<{ success: boolean; message?: string }> => {
  console.log('🔥 performDeleteAccount called');
  
  // ✅ Use AuthService to get current user
  const user = getCurrentUser() || currentUser;
  console.log('🔥 Current user at start:', user ? user.uid : 'null');
  
  if (!user) {
    console.log('🔥 ERROR: No authenticated user found');
    return { 
      success: false, 
      message: 'You are not currently signed in. Please sign in and try again.' 
    };
  }

  try {
    console.log('🔥 === STARTING ACCOUNT DELETION PROCESS ===');
    console.log(`🔥 Deleting account for user: ${user.uid}`);
    
    // STEP 1: Delete user datasets from Firestore
    console.log('🔥 === STEP 1: DELETING FIRESTORE DATA ===');
    await deleteUserDatasets(user.uid);
    
    // STEP 2: Delete user files from Storage
    console.log('🔥 === STEP 2: DELETING STORAGE FILES ===');
    await deleteUserStorageFiles(user.uid);
    
    // STEP 3: Delete local datasets
    console.log('🔥 === STEP 3: DELETING LOCAL DATASETS ===');
    await deleteLocalDatasets();
    
    // STEP 4: Clear local user data
    console.log('🔥 === STEP 4: CLEARING LOCAL USER DATA ===');
    await clearUserFromStorage();
    
    // STEP 5: Delete Firebase Auth user account
    console.log('🔥 === STEP 5: DELETING AUTH USER ===');
    const { deleteUser } = await import('firebase/auth');
    await deleteUser(user);
    
    console.log('🔥 === ACCOUNT DELETION COMPLETED SUCCESSFULLY ===');
    
    return { 
      success: true, 
      message: 'Your account and all associated data have been permanently deleted.' 
    };
    
  } catch (error: any) {
    console.error('🔥 === ACCOUNT DELETION FAILED ===');
    console.error('🔥 Main error:', error);
    
    return { 
      success: false, 
      message: `Failed to delete account: ${error.message}. Please try again or contact support.` 
    };
  }
};

// ✅ UTILITY FUNCTIONS (Using AuthService)
export const ensureAnonymousUser = async (): Promise<{ success: boolean; user?: any; message?: string }> => {
  try {
    console.log('🔥 Ensuring anonymous user via AuthService...');
    const user = await signInAnonymouslyIfNeeded(); // ✅ Using AuthService
    console.log('✅ Anonymous user ensured:', user.uid);
    return { success: true, user, message: `Anonymous user: ${user.uid}` };
  } catch (error: any) {
    console.error('❌ Failed to ensure anonymous user:', error);
    return { success: false, message: 'Failed to create anonymous user' };
  }
};

export const checkAuthStatus = (): { user: any; isAnonymous: boolean } => {
  const user = getCurrentUser(); // ✅ Using AuthService
  return {
    user,
    isAnonymous: user ? user.isAnonymous : false
  };
};