import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useCallback, useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SplashTutorial } from "@/components/SplashTutorial";
import { AuthProvider, useAuth } from "@/hooks/useAuth";

SplashScreen.preventAutoHideAsync();

const SPLASH_KEY = "@pronounce:splashSeen";
const VOICE_SKIP_KEY = "@pronounce:voiceSkipped";
const queryClient = new QueryClient();

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [voiceSkipped, setVoiceSkipped] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(VOICE_SKIP_KEY).then((val) =>
      setVoiceSkipped(!!val)
    );
  }, []);

  useEffect(() => {
    if (loading || voiceSkipped === null) return;
    const inAuthScreen = segments[0] === "auth";
    const inOnboarding = segments[0] === "voice-onboarding";

    if (!user && !inAuthScreen) {
      router.replace("/auth");
    } else if (
      user &&
      !user.elevenLabsVoiceId &&
      !inOnboarding &&
      !voiceSkipped
    ) {
      router.replace("/voice-onboarding");
    } else if (
      user &&
      (user.elevenLabsVoiceId || voiceSkipped) &&
      (inAuthScreen || inOnboarding)
    ) {
      router.replace("/(tabs)");
    }
  }, [user, loading, segments, voiceSkipped]);

  return <>{children}</>;
}

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
      <Stack.Screen name="auth" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="voice-onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="scenarios" options={{ headerShown: false }} />
      <Stack.Screen name="scanner" options={{ headerShown: false }} />
      <Stack.Screen name="vault" options={{ headerShown: false }} />
      <Stack.Screen name="pdf-vault" options={{ headerShown: false }} />
      <Stack.Screen name="training" options={{ headerShown: false }} />
      <Stack.Screen name="voice-clone" options={{ headerShown: false }} />
    </Stack>
  );
}

function AppContent() {
  const [splashDone, setSplashDone] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(SPLASH_KEY).then((val) => {
      setSplashDone(!!val);
    });
  }, []);

  const handleSplashDone = useCallback(async () => {
    await AsyncStorage.setItem(SPLASH_KEY, "1");
    setSplashDone(true);
  }, []);

  if (splashDone === null) return null;

  if (!splashDone) {
    return <SplashTutorial onDone={handleSplashDone} />;
  }

  return (
    <AuthGate>
      <RootLayoutNav />
    </AuthGate>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <GestureHandlerRootView>
              <KeyboardProvider>
                <AppContent />
              </KeyboardProvider>
            </GestureHandlerRootView>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
