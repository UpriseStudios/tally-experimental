
import React from "react";

import { ThemeProvider } from "./ThemeContext";
import { ConnectedAccountsProvider } from "./ConnectedAccountsContext";
import { EntitlementsProvider } from "./EntitlementsContext";
import { WellnessProvider } from "./WellnessContext";

interface AppProviderProps {
  children: React.ReactNode;
}

/**
 * A master provider that composes all of the app's context providers.
 * This cleans up the root layout and centralizes context management.
 */
export function AppProvider({ children }: AppProviderProps) {
  return (
    <ThemeProvider>
      <EntitlementsProvider>
        <ConnectedAccountsProvider>
          <WellnessProvider>
            {children}
          </WellnessProvider>
        </ConnectedAccountsProvider>
      </EntitlementsProvider>
    </ThemeProvider>
  );
}
