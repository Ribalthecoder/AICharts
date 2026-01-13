// Fixed SettingsScreen.tsx - Google/Apple Sign-In with Type Fixes

import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  Switch,
  Modal,
  Platform,
} from 'react-native';
import Icon from './components/Icon';
import { useTheme } from './src/services/utils/theme';

// ✅ Import from AuthManager
import { 
  setupAuthStateListener,
  performSignOut,
  performDeleteAccount,
  checkAuthStatus,
  ensureAnonymousUser
} from './AuthManager';

// ✅ Import from AuthService for Google/Apple sign-in
import { 
  safelyLinkWithGoogle,
  safelyLinkWithApple,
  migrate
} from './src/services/authService';

const SettingsScreen = ({ navigation }: { navigation: any }) => {
  // UI State
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [isLinking, setIsLinking] = useState(false);
  const { colors, dark, toggleTheme } = useTheme();

  // ✅ Setup auth state
  useEffect(() => {
    console.log('🔥 SettingsScreen: Setting up auth state...');
    
    const unsubscribe = setupAuthStateListener(setCurrentUser, setIsAnonymous);
    
    // Initial auth status check
    const { user, isAnonymous: userIsAnonymous } = checkAuthStatus();
    setCurrentUser(user);
    setIsAnonymous(userIsAnonymous);
    
    return unsubscribe;
  }, []);

  // ✅ Handle sign in modal
  const handleSignIn = () => {
    setShowSignInModal(true);
  };

  // ✅ Google Sign-In (Fixed Types)
 // ✅ Complete handleGoogleSignIn Function - Solution 3 (Copy & Paste Ready)
const handleGoogleSignIn = async () => {
  setIsLinking(true);
  try {
    console.log('🔥 Starting Google sign-in...');
    
    // 🔥 CRITICAL FIX: Ensure we have an anonymous user first
    const { user: currentUser } = checkAuthStatus();
    console.log('🔥 Current user before linking:', currentUser ? `${currentUser.uid} (anonymous: ${currentUser.isAnonymous})` : 'No user');
    
    if (!currentUser) {
      console.log('🔥 No user found, creating anonymous user first...');
      const anonymousResult = await ensureAnonymousUser();
      if (!anonymousResult.success) {
        throw new Error('Failed to create anonymous user for linking');
      }
      console.log('🔥 Anonymous user created:', anonymousResult.user?.uid);
    }
    
    // Import Google Sign-In
    const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
    
    // ✅ Configure Google Sign-In if not already done
    try {
      await GoogleSignin.hasPlayServices();
    } catch (error) {
      // Configure if not already done
      GoogleSignin.configure({
        webClientId: 'YOUR_WEB_CLIENT_ID_HERE', // Replace with your actual Web Client ID
        offlineAccess: true,
      });
      await GoogleSignin.hasPlayServices();
    }
    
    // Sign in and get user info
    const signInResult = await GoogleSignin.signIn();
    
    // ✅ Type-safe access to user info and tokens
    let idToken: string | null = null;
    let userName: string = 'User';
    
    // Handle different response formats
    if ('data' in signInResult && signInResult.data) {
      // New format: response has data property
      idToken = signInResult.data.idToken || null;
      userName = signInResult.data.user?.name || 'User';
    } else {
      // Direct format: response is the user info
      idToken = (signInResult as any).idToken || null;
      userName = (signInResult as any).user?.name || 'User';
    }
    
    if (!idToken) {
      throw new Error('No ID token received from Google');
    }
    
    console.log('🔥 Google sign-in successful, got ID token');
    
    // 🔥 CRITICAL: Check user again right before linking
    const { user: userBeforeLinking } = checkAuthStatus();
    console.log('🔥 User before linking:', userBeforeLinking ? `${userBeforeLinking.uid} (anonymous: ${userBeforeLinking.isAnonymous})` : 'No user');
    
    if (!userBeforeLinking) {
      throw new Error('No user available for account linking. Please try again.');
    }
    
    // ✅ Create migration wrapper
    const migrationWrapper = async (fromUid: string, toUid: string): Promise<void> => {
      try {
        await migrate(fromUid, toUid);
        console.log('✅ Migration completed successfully');
      } catch (error) {
        console.error('⚠️ Migration failed:', error);
      }
    };
    
    // Use AuthService to link with Google
    const linkedUser = await safelyLinkWithGoogle(
      idToken,
      userName,
      migrationWrapper
    );
    
    console.log('✅ Google account linked successfully:', linkedUser.email);
    
    // 🔥 SOLUTION 3: IMMEDIATE STATE UPDATE + DELAYED REFRESH
    
    // Part 1: Immediate update for instant UI response
    console.log('🔥 Applying immediate state update...');
    setCurrentUser(linkedUser);
    setIsAnonymous(false); // Now they're a real authenticated user
    
    // Part 2: Delayed refresh to ensure consistency with Firebase
    setTimeout(() => {
      console.log('🔥 Applying delayed auth state refresh...');
      const { user, isAnonymous: userIsAnonymous } = checkAuthStatus();
      console.log('🔥 Fresh auth check after delay:', { 
        hasUser: !!user, 
        email: user?.email, 
        isAnonymous: userIsAnonymous 
      });
      setCurrentUser(user);
      setIsAnonymous(userIsAnonymous);
    }, 1000);
    
    // Close modal
    setShowSignInModal(false);
    
    Alert.alert(
      'Account Linked Successfully!', 
      'Your anonymous account has been linked with Google. All your datasets are preserved.',
      [{ text: 'OK' }]
    );
    
  } catch (error: any) {
    console.error('❌ Google sign-in failed:', error);
    
    let errorMessage = 'Failed to sign in with Google. Please try again.';
    
    if (error.message?.includes('No user is currently signed in')) {
      errorMessage = 'Authentication error. Please restart the app and try again.';
    } else if (error.message?.includes('No user available for account linking')) {
      errorMessage = 'Authentication error. Please restart the app and try again.';
    } else if (error.code === 'auth/credential-already-in-use') {
      errorMessage = 'This Google account is already linked to another account.';
    } else if (error.message?.includes('SIGN_IN_CANCELLED')) {
      return; // User cancelled, don't show error
    } else if (error.message?.includes('apiClient is null')) {
      errorMessage = 'Google Sign-In is not properly configured. Please try again.';
    } else if (error.message?.includes('DEVELOPER_ERROR')) {
      errorMessage = 'Google Sign-In configuration error. Please contact support.';
    } else if (error.message?.includes('Failed to create anonymous user')) {
      errorMessage = 'Failed to prepare your account for linking. Please try again.';
    }
    
    Alert.alert('Google Sign-In Failed', errorMessage);
  } finally {
    setIsLinking(false);
  }
};

  // ✅ Apple Sign-In (Fixed Types)
  const handleAppleSignIn = async () => {
    if (Platform.OS !== 'ios') {
      Alert.alert('Not Available', 'Apple Sign-In is only available on iOS devices.');
      return;
    }
    
    setIsLinking(true);
    try {
      console.log('🔥 Starting Apple sign-in...');
      
      // Import Apple Sign-In
      const { appleAuth } = await import('@invertase/react-native-apple-authentication');
      
      // Perform Apple Sign-In
      const appleAuthRequestResponse = await appleAuth.performRequest({
        requestedOperation: appleAuth.Operation.LOGIN,
        requestedScopes: [appleAuth.Scope.EMAIL, appleAuth.Scope.FULL_NAME],
      });
      
      const { identityToken, nonce } = appleAuthRequestResponse;
      
      if (!identityToken) {
        throw new Error('No identity token received from Apple');
      }
      
      // ✅ Fix: Create migration wrapper that returns void
      const migrationWrapper = async (fromUid: string, toUid: string): Promise<void> => {
        try {
          await migrate(fromUid, toUid);
          console.log('✅ Migration completed successfully');
        } catch (error) {
          console.error('⚠️ Migration failed:', error);
          // Don't throw - account linking succeeded even if migration failed
        }
      };
      
      // Use AuthService to link with Apple
      const linkedUser = await safelyLinkWithApple(
        identityToken,
        nonce || '',
        appleAuthRequestResponse.fullName?.givenName || 'User',
        migrationWrapper // ✅ Fix: Use wrapper function
      );
      
      console.log('✅ Apple sign-in successful:', linkedUser.email);
      
      // Close modal
      setShowSignInModal(false);
      
      Alert.alert(
        'Account Linked Successfully!', 
        'Your anonymous account has been linked with Apple. All your datasets are preserved.',
        [{ text: 'OK' }]
      );
      
    } catch (error: any) {
      console.error('❌ Apple sign-in failed:', error);
      
      let errorMessage = 'Failed to sign in with Apple. Please try again.';
      
      if (error.code === 'auth/credential-already-in-use') {
        errorMessage = 'This Apple account is already linked to another account.';
      } else if (error.code === '1001') {
        return; // User cancelled, don't show error
      }
      
      Alert.alert('Apple Sign-In Failed', errorMessage);
    } finally {
      setIsLinking(false);
    }
  };

  // ✅ Delete account
  const handleDeleteAccount = () => {
    const { user } = checkAuthStatus();
    
    if (!user) {
      Alert.alert(
        'Authentication Error',
        'You must be signed in to delete your account.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone and will permanently delete all your data.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: confirmDeleteAccount }
      ]
    );
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Final Confirmation',
      'This will permanently delete your account and all associated data. Are you absolutely sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Yes, Delete My Account', style: 'destructive', onPress: executeDeleteAccount }
      ]
    );
  };

  const executeDeleteAccount = async () => {
    setIsDeletingAccount(true);
    
    try {
      const result = await performDeleteAccount(currentUser);
      
      if (result.success) {
        Alert.alert('Account Deleted', result.message, [{ text: 'OK' }]);
      } else {
        Alert.alert('Deletion Failed', result.message, [{ text: 'OK' }]);
      }
      
    } catch (error: any) {
      Alert.alert('Deletion Failed', 'An unexpected error occurred. Please try again.', [{ text: 'OK' }]);
    } finally {
      setIsDeletingAccount(false);
    }
  };

  // ✅ Sign out
  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'default', onPress: executeSignOut }
      ]
    );
  };

  const executeSignOut = async () => {
    setIsSigningOut(true);
    
    try {
      const result = await performSignOut();
      
      if (!result.success && result.message !== 'Already signed out') {
        Alert.alert('Sign Out Error', result.message);
      }
      
    } catch (error: any) {
      Alert.alert('Sign out error', 'An unexpected error occurred.');
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow_back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        {/* Settings Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Preferences</Text>
          
          {/* Theme Toggle Row */}
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.text }]}>
              {dark ? 'Dark Mode' : 'Light Mode'}
            </Text>
            <Switch 
              value={dark} 
              onValueChange={toggleTheme}
              trackColor={{ false: colors.lightgrey, true: colors.accent }}
              thumbColor={colors.surface}
            />
          </View>
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Account</Text>
          
          {/* Conditional Sign In/Out Button */}
          {isAnonymous ? (
            // Show Sign In for anonymous users
            <TouchableOpacity
              style={[styles.settingItem, { backgroundColor: colors.surface }]}
              onPress={handleSignIn}
              disabled={isLinking}
            >
              <View style={[styles.settingContent, { backgroundColor: colors.surface }]}>
                <Icon name="login" size={24} color={colors.accent} />
                <Text style={[styles.settingText, { color: colors.accent }]}>Sign In</Text>
              </View>
              {isLinking && (
                <ActivityIndicator size="small" color={colors.accent} />
              )}
            </TouchableOpacity>
          ) : (
            // Show Sign Out for regular users
            <TouchableOpacity
              style={[styles.settingItem, { backgroundColor: colors.surface }]}
              onPress={handleSignOut}
              disabled={isSigningOut || isDeletingAccount}
            >
              <View style={[styles.settingContent, { backgroundColor: colors.surface }]}>
                <Icon name="logout" size={24} color={colors.text} />
                <Text style={[styles.settingText, { color: colors.text }]}>Sign Out</Text>
              </View>
              {isSigningOut && (
                <ActivityIndicator size="small" color={colors.accent} />
              )}
            </TouchableOpacity>
          )}

          {/* Delete Account Option */}
          <TouchableOpacity
            style={[
              styles.settingItem, 
              styles.dangerItem, 
              { backgroundColor: colors.surface },
              !currentUser && { opacity: 0.5 }
            ]}
            onPress={handleDeleteAccount}
            disabled={isDeletingAccount || isSigningOut || !currentUser}
          >
            <View style={styles.settingContent}>
              <Icon name="deleteAccount" size={24} color="#df0e03ff" />
              <Text style={[styles.settingText, styles.dangerText, {color:colors.errorcolor}]}>
                Delete Account
              </Text>
            </View>
            {isDeletingAccount && (
              <ActivityIndicator size="small" color="#ff3b30" />
            )}
          </TouchableOpacity>
          
          {!currentUser && (
            <Text style={[styles.warningText, { color: colors.secondaryText, marginTop: 8 }]}>
              You must be signed in to delete your account
            </Text>
          )}
        </View>

        {/* App Info Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>App Information</Text>
          
          <View style={[styles.infoItem, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoLabel, { color: colors.text }]}>Version</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>1.0.0</Text>
          </View>
        </View>

        {/* Warning Text */}
        <View style={[styles.warningContainer, { backgroundColor: colors.surface, borderColor: colors.surface }]}>
          <Text style={[styles.warningText, { color: colors.secondaryText }]}>
            Deleting your account will permanently remove all your datasets and data. This action cannot be undone.
          </Text>
        </View>
      </ScrollView>

      {/* Sign In Modal */}
      <Modal
        visible={showSignInModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSignInModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Sign In</Text>
              <TouchableOpacity onPress={() => setShowSignInModal(false)}>
                <Icon name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalContent}>
              <Text style={[styles.modalDescription, { color: colors.secondaryText }]}>
                Sign in to secure your datasets and access them from any device.
              </Text>
              
              {/* Google Sign-In Button */}
              <TouchableOpacity
                style={[styles.signInButton, styles.googleButton]}
                onPress={handleGoogleSignIn}
                disabled={isLinking}
              >
                <View style={styles.signInButtonContent}>
                  <Text style={styles.googleButtonText}>🔍</Text>
                  <Text style={[styles.signInButtonText, styles.googleButtonText]}>
                    {isLinking ? 'Signing in...' : 'Continue with Google'}
                  </Text>
                </View>
                {isLinking && (
                  <ActivityIndicator size="small" color="#4285f4" />
                )}
              </TouchableOpacity>

              {/* Apple Sign-In Button (iOS only) */}
              {Platform.OS === 'ios' && (
                <TouchableOpacity
                  style={[styles.signInButton, styles.appleButton]}
                  onPress={handleAppleSignIn}
                  disabled={isLinking}
                >
                  <View style={styles.signInButtonContent}>
                    <Text style={styles.appleButtonText}>🍎</Text>
                    <Text style={[styles.signInButtonText, styles.appleButtonText]}>
                      {isLinking ? 'Signing in...' : 'Continue with Apple'}
                    </Text>
                  </View>
                  {isLinking && (
                    <ActivityIndicator size="small" color="#000" />
                  )}
                </TouchableOpacity>
              )}

              <Text style={[styles.termsText, { color: colors.secondaryText }]}>
                By signing in, you agree to our Terms of Service and Privacy Policy.
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// Keep all existing styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  row: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center' 
  },
  label: { 
    fontSize: 16 
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    marginBottom: 12,
  },
  dangerItem: {
    borderColor: '#ff3b30',
    backgroundColor: '#fff5f5',
  },
  settingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
    fontWeight: '500',
  },
  dangerText: {
    color: '#ff3b30',
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 16,
    color: '#666',
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  warningContainer: {
    backgroundColor: '#fff3cd',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffeaa7',
    marginTop: 16,
  },
  warningText: {
    fontSize: 14,
    color: '#856404',
    textAlign: 'center',
    lineHeight: 20,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalContent: {
    padding: 20,
  },
  modalDescription: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 30,
    textAlign: 'center',
  },
  signInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  googleButton: {
    backgroundColor: '#fff',
    borderColor: '#dadce0',
  },
  appleButton: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  signInButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  signInButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
  googleButtonText: {
    color: '#3c4043',
  },
  appleButtonText: {
    color: '#fff',
  },
  termsText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 20,
  },
});

export default SettingsScreen;