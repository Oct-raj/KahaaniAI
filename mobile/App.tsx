import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StoreProvider } from "./lib/useStore.tsx";
import { ThemeProvider, useTheme } from "./lib/theme.tsx";
import RootNavigator from "./navigation/RootNavigator.tsx";

function StatusBarForTheme() {
  const theme = useTheme();
  return <StatusBar style={theme.bg === "#161513" ? "light" : "dark"} backgroundColor={theme.surface} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ThemeProvider>
          <StatusBarForTheme />
          <RootNavigator />
        </ThemeProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
