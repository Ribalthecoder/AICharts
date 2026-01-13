import React, {createContext, useContext, useEffect, useState} from 'react';
import {Appearance} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const lightColors = {
  background: '#fafafa',
 surface: '#f1f1f1ff',
 outline: '#f8f8f8',
 card: '#f8f8f8',
 text: '#2d2d2d',
  secondaryText: '#787878ff',
 accent: '#4ED5A4',
 btnText:'#1a1a1a',
 overlay:'#e4e4e488',
errorcolor:"#c60606ff",
chatMessageText: '#2d2d2d',
lightgrey:'#999999',
};

export const darkColors = {
 background: '#121212',
 surface: '#2c2c2c',
 outline: '#3c3c3c',
 card: '#1e1e1e',
 text: '#f5f5f5',
  secondaryText: '#f5f5f583',
 accent: '#4ED5A4',
 btnText:'#1a1a1a',
 overlay:'#747474c4',
 errorcolor:"#d32f2f",
 chatMessageText: '#62d862',
 lightgrey:'#999999',
};

export type ThemeColors = typeof lightColors;

interface ThemeContextValue {
 colors: ThemeColors;
 dark: boolean;
 toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: lightColors,
  dark: false,
  toggleTheme: () => { }
  
});

export const ThemeProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
 const systemScheme = Appearance.getColorScheme();
 const [dark, setDark] = useState(systemScheme === 'dark');
 const [colors, setColors] = useState<ThemeColors>(dark ? darkColors : lightColors);

 useEffect(() => {
  AsyncStorage.getItem('theme').then(stored => {
   if (stored) {
    const isDark = stored === 'dark';
    setDark(isDark);
    setColors(isDark ? darkColors : lightColors);
   }
  });
 }, []);

 const toggleTheme = async () => {
  const newDark = !dark;
  setDark(newDark);
  setColors(newDark ? darkColors : lightColors);
  console.log('switching');
  await AsyncStorage.setItem('theme', newDark ? 'dark' : 'light');
 };

 return (
  <ThemeContext.Provider value={{colors, dark, toggleTheme}}>
   {children}
  </ThemeContext.Provider>
 );
};

export const useTheme = () => useContext(ThemeContext);