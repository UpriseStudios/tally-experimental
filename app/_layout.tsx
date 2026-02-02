import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useRootNavigationState } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTheme } from "@/contexts/ThemeContext";
import { AppProvider } from "@/contexts/AppProvider";
import ErrorBoundary from "@/components/ErrorBoundary";
import { initializeDB } from "@/db";
import { BudgetGoalsProvider } from "@/contexts/BudgetGoalsContext";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function AppLayout() {
  const router = useRouter();
  const navState = useRootNavigationState();
  
  // This useEffect handles the redirection after the app is initialized
  useEffect(() => {
    if (!navState?.key) return;

    const checkOnboarding = async () => {
      try {
        const hasOnboarded = await AsyncStorage.getItem('hasOnboarded');
        if (!hasOnboarded) {
          router.replace('/(onboarding)/welcome');
        }
      } catch (error) {
        console.error('Failed to check onboarding status', error);
      } finally {
        // Hide the splash screen once we're done
        SplashScreen.hideAsync();
      }
    };

    checkOnboarding();
  }, [navState?.key]);

  // ThemedRoot renders the actual UI, so we can get theme from context here
  const { theme } = useTheme();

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
      <Stack.Screen name="(onboarding)/name" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
      <Stack.Screen name="(onboarding)/restore" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
      <Stack.Screen name="bank-connection" options={{ presentation: 'modal', headerShown: false }} />
      <Stack.Screen name="bank-sync" options={{ presentation: 'modal', headerShown: false }} />
      <Stack.Screen name="annual-wrapped" options={{ presentation: 'fullScreenModal', headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="add-goal" options={{ presentation: 'modal', title: 'Add Goal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        // Initialize the database and run migrations
        await initializeDB();
      } catch (e) {
        console.error("Fatal error during app initialization:", e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  if (!appIsReady) {
    return null; // Keep showing the native splash screen
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppProvider>
          <BudgetGoalsProvider>
            <ThemedRoot />
          </BudgetGoalsProvider>
        </AppProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

function ThemedRoot() {
  const { theme, isDark } = useTheme();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <AppLayout />
    </GestureHandlerRootView>
  );
}
