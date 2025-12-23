import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Font from 'expo-font';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, View, Text } from 'react-native';

// Screens
import SplashScreen from './src/screens/SplashScreen';
import PhoneLoginScreen from './src/screens/PhoneLoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import OtpVerifyScreen from './src/screens/OtpVerifyScreen';
import HomeScreen from './src/screens/HomeScreen';
import BluetoothLobbyScreen from './src/screens/BluetoothLobbyScreen';
import OnlineLobbyScreen from './src/screens/OnlineLobbyScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import GameScreen from './src/screens/GameScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    loadFonts();
  }, []);

  const loadFonts = async () => {
    try {
      // Try to load Figtree font if available
      // Note: Add Figtree font files to assets/fonts/ directory
      // For now, we'll use system fonts
      // await Font.loadAsync({
      //   'Figtree-Regular': require('./assets/fonts/Figtree-Regular.ttf'),
      //   'Figtree-Medium': require('./assets/fonts/Figtree-Medium.ttf'),
      //   'Figtree-SemiBold': require('./assets/fonts/Figtree-SemiBold.ttf'),
      //   'Figtree-Bold': require('./assets/fonts/Figtree-Bold.ttf'),
      // });
    } catch (error) {
      console.log('Font loading error (using system fonts):', error);
    } finally {
      setFontsLoaded(true);
    }
  };

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: '#0F0F0F' },
            }}
          >
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="PhoneLogin" component={PhoneLoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            {/* OTP screen temporarily disabled - using PIN login now */}
            {/* <Stack.Screen name="OtpVerify" component={OtpVerifyScreen} /> */}
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="BluetoothLobby" component={BluetoothLobbyScreen} />
            <Stack.Screen name="OnlineLobby" component={OnlineLobbyScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Game" component={GameScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0F0F0F',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
});

