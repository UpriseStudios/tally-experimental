import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import colors from "@/constants/colors";
import { ConnectedAccountsProvider } from "@/contexts/ConnectedAccountsContext";
import { EntitlementsProvider } from "@/contexts/EntitlementsContext";
import { WellnessProvider } from "@/contexts/WellnessContext";
import ErrorBoundary from "@/components/ErrorBoundary";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack 
      screenOptions={{ 
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen 
        name="bank-connection" 
        options={{ 
          presentation: 'modal',
          headerShown: false,
        }} 
      />
      <Stack.Screen 
        name="bank-sync" 
        options={{ presentation: 'modal', headerShown: false }} 
      />
      <Stack.Screen 
        name="annual-wrapped" 
        options={{ 
          presentation: 'fullScreenModal',
          headerShown: false,
          animation: 'fade',
        }} 
      />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <EntitlementsProvider>
          <ConnectedAccountsProvider>
          <WellnessProvider>
            <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
              <StatusBar style="light" />
              <RootLayoutNav />
            </GestureHandlerRootView>
          </WellnessProvider>
        </ConnectedAccountsProvider>
        </EntitlementsProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
