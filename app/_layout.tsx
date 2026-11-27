import React, { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppStore } from '../src/store/authStore';

export default function RootLayout() {
  const refreshSessionIfNeeded = useAppStore(
    state => state.refreshSessionIfNeeded
  );
  const isAuthenticated = useAppStore(state => state.isAuthenticated);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active' && isAuthenticated) {
          refreshSessionIfNeeded();
        }
      }
    );
    return () => subscription.remove();
  }, [isAuthenticated, refreshSessionIfNeeded]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="wallet/transactions" />
        <Stack.Screen name="more/my-details" />
        <Stack.Screen name="more/completed-orders" />
        <Stack.Screen name="orders/[id]/index" />
        <Stack.Screen name="orders/[id]/modification" />
      </Stack>
    </SafeAreaProvider>
  );
}
