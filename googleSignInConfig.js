import { GoogleSignin } from '@react-native-google-signin/google-signin';

export const configureGoogleSignIn = () => {
  GoogleSignin.configure({
    webClientId: '437881663726-44hrt11okusmtmtnue3o8kgjchltghd7.apps.googleusercontent.com', // Replace with your actual ID
    offlineAccess: true,
    hostedDomain: '',
    forceCodeForRefreshToken: true,
  });
};