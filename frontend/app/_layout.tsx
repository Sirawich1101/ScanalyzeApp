import { useFonts } from "expo-font";
import * as Linking from "expo-linking";
import { Stack, useRootNavigationState, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef, useState } from "react";

import { LanguageProvider } from "@/lib/i18n";
import { resolveLocalLaunch } from "@/lib/startup";
import { markStartup } from "@/lib/startupMetrics";
import { AppearanceProvider } from "@/lib/theme/AppearanceProvider";

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const router = useRouter();
  const navigation = useRootNavigationState();
  const [fontsLoaded, fontError] = useFonts({
    "Anuphan-Regular": require("../assets/fonts/Anuphan-Regular.ttf"),
    "Anuphan-Medium": require("../assets/fonts/Anuphan-Medium.ttf"),
    "Anuphan-SemiBold": require("../assets/fonts/Anuphan-SemiBold.ttf"),
    "Anuphan-Bold": require("../assets/fonts/Anuphan-Bold.ttf"),
  });
  const [launch, setLaunch] = useState<Awaited<ReturnType<typeof resolveLocalLaunch>> | null>(null);
  const [fontDeadlineReached, setFontDeadlineReached] = useState(false);
  const revealed = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void resolveLocalLaunch(Linking.getInitialURL).then(route => { if (!cancelled) setLaunch(route); });
    const timer = setTimeout(() => setFontDeadlineReached(true), 2500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) markStartup("fonts");
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (!launch || !navigation?.key || !(fontsLoaded || fontError || fontDeadlineReached) || revealed.current) return;
    revealed.current = true;
    // Stack is already mounted. Navigate locally; network refresh happens inside screens.
    router.replace(launch);
    requestAnimationFrame(() => {
      void SplashScreen.hideAsync().then(() => markStartup("ui-visible")).catch(() => {});
    });
  }, [launch, navigation?.key, fontsLoaded, fontError, fontDeadlineReached, router]);

  return (
    <LanguageProvider>
      <AppearanceProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="adjust-goals" options={{ presentation: "transparentModal", animation: "fade" }} />
          <Stack.Screen name="add-to-meal-log" options={{ presentation: "transparentModal", animation: "fade" }} />
        </Stack>
      </AppearanceProvider>
    </LanguageProvider>
  );
}
