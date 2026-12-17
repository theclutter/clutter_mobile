import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { colors } from "@/theme";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }),
});

/**
 * Asks for permission (once) and returns this device's Expo push token, or null when the person
 * declines, the app runs in a simulator, or no EAS project id is configured yet.
 */
export async function getPushToken(): Promise<string | null> {
  if (!Device.isDevice || Platform.OS === "web") return null;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "theclutter",
      importance: AndroidImportance.HIGH,
      lightColor: colors.lime,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  let granted = current.granted;
  if (!granted && current.canAskAgain) granted = (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return null;
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null;
  }
}

/** The route a notification should open, from the data the API attaches to it. */
export function routeForNotification(data: Record<string, unknown> | undefined): string | null {
  if (!data) return null;
  const text = (key: string) => (typeof data[key] === "string" ? (data[key] as string) : undefined);
  const listingId = text("listingId");
  const screen = text("screen");
  if (screen === "enquiry" && listingId) {
    const params = new URLSearchParams({ listingId });
    for (const key of ["buyerName", "buyerPhone", "message", "whatsappUrl", "telUrl"]) {
      const value = text(key);
      if (value) params.set(key, value);
    }
    return `/enquiry?${params.toString()}`;
  }
  if (screen === "confirm" && listingId) return `/listing/${listingId}/confirm`;
  if (screen === "my-listings") return `/(tabs)/my-listings${text("tab") ? `?tab=${text("tab")}` : ""}`;
  if (listingId) return `/listing/${listingId}`;
  if (screen === "account" || data.type === "ACCOUNT_STATUS") return "/(tabs)/profile";
  return "/notifications";
}
