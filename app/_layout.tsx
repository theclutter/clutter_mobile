import { useCallback, useEffect, useState } from "react";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import { useFonts } from "expo-font";
import { ArchivoBlack_400Regular } from "@expo-google-fonts/archivo-black";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { queryClient } from "@/lib/query-client";
import { routeForNotification } from "@/lib/push";
import { AuthProvider, useAuth } from "@/auth/session";
import { ToastProvider } from "@/components/screen";
import { AnimatedSplash } from "@/components/animated-splash";
import { colors } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);
// Short fade: the animated splash underneath shows the identical frame, so the hand-over is seamless.
SplashScreen.setOptions({ duration: 150, fade: true });

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ ArchivoBlack_400Regular, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <ToastProvider>
                <StatusBar style="dark" />
                <AppStack />
              </ToastProvider>
            </AuthProvider>
          </QueryClientProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function AppStack() {
  const { ready } = useAuth();
  // The native splash is hidden by <AnimatedSplash>, which plays over the app until it is ready.
  const [splashDone, setSplashDone] = useState(false);
  const finishSplash = useCallback(() => setSplashDone(true), []);

  // Tapping a push notification opens the listing (or inbox) it is about.
  useEffect(() => {
    const open = (response: Notifications.NotificationResponse | null) => {
      const route = routeForNotification(response?.notification.request.content.data as Record<string, unknown> | undefined);
      if (route) router.push(route as never);
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) open(last);
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, []);

  return (
    <>
      {ready && <AppRoutes />}
      {!splashDone && <AnimatedSplash ready={ready} onFinish={finishSplash} />}
    </>
  );
}

function AppRoutes() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: "slide_from_right" }}>
      <Stack.Screen name="index" options={{ animation: "none" }} />
      <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
      <Stack.Screen name="welcome" options={{ animation: "fade" }} />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
      <Stack.Screen name="report" options={{ presentation: "transparentModal", animation: "slide_from_bottom", contentStyle: { backgroundColor: "transparent" } }} />
      <Stack.Screen name="listing/[id]/enquire" options={{ presentation: "transparentModal", animation: "slide_from_bottom", contentStyle: { backgroundColor: "transparent" } }} />
      <Stack.Screen name="setup" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
