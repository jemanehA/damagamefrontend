import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { theme } from '../config/theme';

export default function SplashScreen() {
  const navigation = useNavigation();
  const { checkAuth, isAuthenticated, isLoading } = useAuthStore();

  useEffect(() => {
    const init = async () => {
      await checkAuth();
    };

    init();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      setTimeout(() => {
        if (isAuthenticated) {
          navigation.navigate('Home' as never);
        } else {
          navigation.navigate('PhoneLogin' as never);
        }
      }, 1500);
    }
  }, [isAuthenticated, isLoading]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ethiopian Dama</Text>
      <ActivityIndicator size="large" color={theme.colors.primary} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: theme.typography.fontSize.xxl,
    color: theme.colors.primary,
    fontWeight: 'bold',
    marginBottom: theme.spacing.xl,
  },
  loader: {
    marginTop: theme.spacing.lg,
  },
});

