import { Stack } from "expo-router";
import { colors } from "@/theme";

/** Two-step account setup after sign-up: verify the phone, then name, photo and area. */
export default function SetupLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: "slide_from_right", gestureEnabled: false }} />;
}
