// Fixed App.tsx - Clean Imports and Navigation Setup

import React, { useEffect, useState, useRef } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';
import { enableScreens } from 'react-native-screens';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { onAuthStateChanged, User, signInAnonymously } from 'firebase/auth';
import { auth } from './firebaseConfig';
import { getUserFromStorage, clearUserFromStorage, saveUserToStorage } from './AuthManager';
import { Provider as PaperProvider } from 'react-native-paper';
import { LogBox, View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
// Screen imports
import HomeScreen from './HomeScreen';      
import ChatScreen from './ChatScreen';
import SignInScreen from './SignInScreen';
import SettingsScreen from './SettingsScreen';
import OnboardingScreen1 from './Onboarding/OnboardingScreen1';
import OnboardingScreen2 from './Onboarding/OnboardingScreen2';
import OnboardingScreen3 from './Onboarding/OnboardingScreen3';
import OnboardingScreen4 from './Onboarding/OnboardingScreen4';
import OnboardingScreen5 from './Onboarding/OnboardingScreen5';
import OnboardingScreen6 from './Onboarding/OnboardingScreen6';
import OnboardingScreen7 from './Onboarding/OnboardingScreen7';
import OnboardingScreen8 from './Onboarding/OnboardingScreen8';
import OnboardingScreen9 from './Onboarding/OnboardingScreen9';
import WelcomeScreen from './components/WelcomeScreen';
import { ThemeProvider } from './src/services/utils/theme';

// Text encoding polyfill
import 'text-encoding';
if (typeof global.TextEncoder === 'undefined') {
  global.TextEncoder = require('text-encoding').TextEncoder;
}
if (typeof global.TextDecoder === 'undefined') {
  global.TextDecoder = require('text-encoding').TextDecoder;
}

LogBox.ignoreLogs([
  'Setting a timer',
  'AsyncStorage has been extracted',
]);

enableScreens();

// Define Chat params type
type ChatParams = {
  imageUrl?: string;
  datasetId?: string;
  datasetType?: string;
  userId?: string;
  showCreateModal?: boolean;
};

// Navigation types
export type RootStackParamList = {
  SignIn: undefined;
  Home: undefined;
  Settings: undefined;
  Welcome: {
    onComplete?: (params: ChatParams) => Promise<void>;
  };
  Chat: ChatParams;
  Onboarding: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList>('Chat');
  const [initialChatParams, setInitialChatParams] = useState<ChatParams>({});
  const [currentOnboardingScreen, setCurrentOnboardingScreen] = useState(0);

  // Navigation ref
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);

  const LoadingScreen: React.FC = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#7C3AED" />
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );

  // Function to save last chat state
  const saveLastChatState = async (chatParams: ChatParams): Promise<void> => {
    try {
      await AsyncStorage.setItem('last_chat_state', JSON.stringify(chatParams));
    } catch (error) {
      console.error('Error saving last chat state:', error);
    }
  };

  // Function to get last chat state
  const getLastChatState = async (): Promise<ChatParams | null> => {
    try {
      const lastChatState = await AsyncStorage.getItem('last_chat_state');
      if (lastChatState) {
        return JSON.parse(lastChatState) as ChatParams;
      }
      return null;
    } catch (error) {
      console.error('Error getting last chat state:', error);
      return null;
    }
  };

  // Initialize Google Sign-In
  useEffect(() => {
    console.log('🔥 Configuring Google Sign-In...');
    GoogleSignin.configure({
      webClientId: '437881663726-44hrt11okusmtmtnue3o8kgjchltghd7.apps.googleusercontent.com',
      offlineAccess: true,
      hostedDomain: '',
      forceCodeForRefreshToken: true,
    });
    console.log('✅ Google Sign-In configured');
  }, []);

  // Main initialization effect
  useEffect(() => {
    let authUnsubscribe: (() => void) | null = null;
    console.log('✅ App.tsx - auth object:', auth);

    // Set up auth state listener
    authUnsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        if (firebaseUser) {
          try {
            await saveUserToStorage(firebaseUser);
            setUser(firebaseUser);
          } catch (error) {
            console.error('Error saving user:', error);
          }
        } else {
          const storedUser = await getUserFromStorage();
          if (!storedUser) {
            setUser(null);
            await clearUserFromStorage();
          }
        }
      },
      (error) => {
        console.error('Auth state change error:', error);
      }
    );

    const initializeApp = async (): Promise<void> => {
      try {
        // Check if onboarding was completed
        const onboardingCompleted = await AsyncStorage.getItem('onboarding_completed');
        
        // Check if welcome was completed (user created first dataset)
        const welcomeCompleted = await AsyncStorage.getItem('welcome_completed');
        
        if (!onboardingCompleted) {
          console.log('📱 First time user - showing onboarding');
          setShowOnboarding(true);
          setIsInitializing(false);
          return;
        }

        if (!welcomeCompleted) {
          console.log('👋 Onboarding done but no dataset created - showing welcome');
          setShowWelcome(true);
          setIsInitializing(false);
          return;
        }

        // User has completed both onboarding and welcome
        // Try to get last chat state
        const lastChatState = await getLastChatState();
        
        if (lastChatState && lastChatState.datasetId) {
          console.log('🔄 Returning user - opening last chat:', lastChatState.datasetId);
          setInitialRoute('Chat');
          setInitialChatParams(lastChatState);
        } else {
          console.log('🏠 No last chat found - opening default chat');
          setInitialRoute('Chat');
          setInitialChatParams({
            imageUrl: '',
            datasetId: 'empty',
            datasetType: 'empty'
          });
        }

        // Handle user authentication
        const currentUser = auth.currentUser;
        if (currentUser) {
          await saveUserToStorage(currentUser);
          setUser(currentUser);
        } else {
          const storedUser = await getUserFromStorage();
          if (storedUser) {
            const mockUser = {
              uid: storedUser.uid,
              email: storedUser.email,
              displayName: storedUser.displayName,
              photoURL: storedUser.photoURL,
              emailVerified: storedUser.emailVerified,
            } as User;
            setUser(mockUser);
          }
        }

        setIsInitializing(false);

      } catch (error) {
        console.error('Error initializing app:', error);
        setIsInitializing(false);
      }
    };

    initializeApp();

    return () => {
      if (authUnsubscribe) {
        authUnsubscribe();
      }
    };
  }, []);

  // Auth check effect
  useEffect(() => {
    if (!showOnboarding && !showWelcome && !isInitializing && !user) {
      const checkAuth = async (): Promise<void> => {
        const currentUser = auth.currentUser;

        if (currentUser && !user) {
          await saveUserToStorage(currentUser);
          setUser(currentUser);
        }
      };

      checkAuth();

      const interval = setInterval(checkAuth, 2000);
      const timeout = setTimeout(() => {
        clearInterval(interval);
      }, 10000);

      return () => {
        clearInterval(interval);
        clearTimeout(timeout);
      };
    }
  }, [showOnboarding, showWelcome, isInitializing, user]);

  // Onboarding handlers
  const handleOnboardingNext = (): void => {
    if (currentOnboardingScreen < 8) {
      setCurrentOnboardingScreen(currentOnboardingScreen + 1);
    } else {
      handleOnboardingComplete();
    }
  };

  const handleOnboardingBack = (): void => {
    if (currentOnboardingScreen > 0) {
      setCurrentOnboardingScreen(currentOnboardingScreen - 1);
    }
  };

  const handleOnboardingSkip = (): void => {
    handleOnboardingComplete();
  };

  const handleOnboardingComplete = async (): Promise<void> => {
    try {
      console.log('🔥 Onboarding complete, starting anonymous sign-in...');
      await AsyncStorage.setItem('onboarding_completed', 'true');
      
      const result = await signInAnonymously(auth);
      console.log('✅ Anonymous sign-in successful:', result.user.uid);
      
      setUser(result.user);
      setShowOnboarding(false);
      setShowWelcome(true); // Show welcome screen after onboarding
      
    } catch (error) {
      console.error('❌ Error during onboarding complete flow:', error);
      setShowOnboarding(false);
      setShowWelcome(true); // Fallback to welcome screen
    }
  };

  // Function to handle welcome completion (when user creates first dataset)
  const handleWelcomeComplete = async (chatParams: ChatParams): Promise<void> => {
    try {
      await AsyncStorage.setItem('welcome_completed', 'true');
      await saveLastChatState(chatParams);
      setShowWelcome(false);
      setInitialRoute('Chat');
      setInitialChatParams(chatParams);
      
      // Navigate to chat screen immediately
      if (navigationRef.current) {
        navigationRef.current.reset({
          index: 0,
          routes: [{ name: 'Chat', params: chatParams }],
        });
      }
    } catch (error) {
      console.error('Error completing welcome:', error);
    }
  };

  // Render loading screen
  if (isInitializing) {
    return (
      <SafeAreaProvider>
        <ThemeProvider>
          <PaperProvider>
            <LoadingScreen />
          </PaperProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    );
  }

  // Render onboarding screens
  if (showOnboarding) {
    return (
      <SafeAreaProvider>
        <ThemeProvider>
          <PaperProvider>
            {currentOnboardingScreen === 0 && (
              <OnboardingScreen1
                onNext={handleOnboardingNext}
                onSkip={handleOnboardingSkip}
              />
            )}
            {currentOnboardingScreen === 1 && (
              <OnboardingScreen2
                onNext={handleOnboardingNext}
                onSkip={handleOnboardingSkip}
                onBack={handleOnboardingBack}
              />
            )}
            {currentOnboardingScreen === 2 && (
              <OnboardingScreen3
                onNext={handleOnboardingNext}
                onSkip={handleOnboardingSkip}
                onBack={handleOnboardingBack}
              />
            )}
            {currentOnboardingScreen === 3 && (
              <OnboardingScreen4
                onNext={handleOnboardingNext}
                onSkip={handleOnboardingSkip}
                onBack={handleOnboardingBack}
              />
            )}
            {currentOnboardingScreen === 4 && (
              <OnboardingScreen5
                onNext={handleOnboardingNext}
                onSkip={handleOnboardingSkip}
                onBack={handleOnboardingBack}
              />
            )}
            {currentOnboardingScreen === 5 && (
              <OnboardingScreen6
                onNext={handleOnboardingNext}
                onSkip={handleOnboardingSkip}
                onBack={handleOnboardingBack}
              />
            )}
            {currentOnboardingScreen === 6 && (
              <OnboardingScreen7
                onNext={handleOnboardingNext}
                onSkip={handleOnboardingSkip}
                onBack={handleOnboardingBack}
              />
            )}
            {currentOnboardingScreen === 7 && (
              <OnboardingScreen8
                onNext={handleOnboardingNext}
                onSkip={handleOnboardingSkip}
                onBack={handleOnboardingBack}
              />
            )}
            {currentOnboardingScreen === 8 && (
              <OnboardingScreen9
                onNext={handleOnboardingComplete}
                onSkip={handleOnboardingSkip}
                onBack={handleOnboardingBack}
              />
            )}
          </PaperProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    );
  }

  // Main app navigation
  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <PaperProvider>
          <NavigationContainer ref={navigationRef}>
            <Stack.Navigator 
              screenOptions={{ headerShown: false }}
              initialRouteName={showWelcome ? 'Welcome' : initialRoute}
            >
              <Stack.Screen 
                name="Chat"
                component={ChatScreen}
                options={{ gestureEnabled: false }}
                initialParams={initialChatParams}
              />
              <Stack.Screen name="Home" component={HomeScreen} />
              <Stack.Screen name="Settings" component={SettingsScreen} />
              <Stack.Screen 
                name="Welcome" 
                component={WelcomeScreen}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </PaperProvider>
      </SafeAreaProvider>
    </ThemeProvider>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#7C3AED',
    fontWeight: '500',
  },
});

export default App;