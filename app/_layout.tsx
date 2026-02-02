
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useRootNavigationState } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AsyncStorage from '@react-native-async-storage/async-storage';

import { theme } from "@/constants/theme";
import { ConnectedAccountsProvider } from "@/contexts/ConnectedAccountsContext";
import { EntitlementsProvider } from "@/contexts/EntitlementsContext";
import { WellnessProvider } from "@/contexts/WellnessContext";
import ErrorBoundary from "@/components/ErrorBoundary";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function AppLayout() {
  const router = useRouter();
  const navState = useRootNavigationState();

  useEffect(() => {
    if (!navState?.key) return; // Wait for navigation to be ready.

    const checkOnboarding = async () => {
      try {
        const hasOnboarded = await AsyncStorage.getItem('hasOnboarded');
        if (!hasOnboarded) {
          router.replace('/(onboarding)/welcome');
        }
      } catch (error) {
        console.error('Failed to check onboarding status', error);
      } finally {
        SplashScreen.hideAsync();
      }
    };

    checkOnboarding();
  }, [navState?.key]);

  return (
    <Stack 
      screenOptions={{ 
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.text,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(onboarding)/welcome" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
      <Stack.Screen name="(onboarding)/restore" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
      <Stack.Screen name="bank-connection" options={{ presentation: 'modal', headerShown: false }} />
      <Stack.Screen name="bank-sync" options={{ presentation: 'modal', headerShown: false }} />
      <Stack.Screen name="annual-wrapped" options={{ presentation: 'fullScreenModal', headerShown: false, animation: 'fade' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <EntitlementsProvider>
          <ConnectedAccountsProvider>
            <WellnessProvider>
              <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.background }}>
                <StatusBar style="light" />
                <AppLayout />
              </GestureHandlerRootView>
            </WellnessProvider>
          </ConnectedAccountsProvider>
        </EntitlementsProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
