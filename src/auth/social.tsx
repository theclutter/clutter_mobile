import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import * as AppleAuthentication from "expo-apple-authentication";
import { errorMessage, post } from "@/api/client";
import { colors, fonts, radius, spacing } from "@/theme";
import { Text } from "@/components/ui";
import type { SignInResult } from "@/types";
import { useAuth } from "./session";

WebBrowser.maybeCompleteAuthSession();

const googleIds = {
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || undefined,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined,
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
};
const googleConfigured = Boolean(Platform.select({ android: googleIds.androidClientId, ios: googleIds.iosClientId, default: googleIds.webClientId }));

/**
 * "Continue with Google / Apple", as in the Figma. Google appears once its client IDs are set in
 * .env; Apple appears on iOS devices that support it. Both exchange the provider's ID token for a
 * theclutter session.
 */
export function SocialButtons({ onSignedIn, onError }: { onSignedIn: () => void; onError: (message: string) => void }) {
  const [appleAvailable, setAppleAvailable] = useState(false);
  useEffect(() => {
    if (Platform.OS === "ios") AppleAuthentication.isAvailableAsync().then(setAppleAvailable).catch(() => undefined);
  }, []);

  if (!googleConfigured && !appleAvailable) return null;
  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <Text variant="small">or continue with</Text>
        <View style={styles.line} />
      </View>
      {googleConfigured ? <GoogleButton onSignedIn={onSignedIn} onError={onError} /> : null}
      {appleAvailable ? <AppleButton onSignedIn={onSignedIn} onError={onError} /> : null}
    </View>
  );
}

function GoogleButton({ onSignedIn, onError }: { onSignedIn: () => void; onError: (message: string) => void }) {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [request, , promptAsync] = Google.useIdTokenAuthRequest(googleIds);

  async function start() {
    setBusy(true);
    try {
      const response = await promptAsync();
      if (response.type === "error") throw new Error("Google sign-in didn't finish. Please try again.");
      if (response.type !== "success") return;
      const idToken = response.params.id_token ?? response.authentication?.idToken;
      if (!idToken) throw new Error("Google didn't return your account. Please try again.");
      await signIn(await post<SignInResult>("/auth/google", { idToken }));
      onSignedIn();
    } catch (error) {
      onError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return <SocialButton label={busy ? "Signing in…" : "Continue with Google"} icon="logo-google" disabled={!request || busy} onPress={() => void start()} />;
}

function AppleButton({ onSignedIn, onError }: { onSignedIn: () => void; onError: (message: string) => void }) {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      });
      if (!credential.identityToken) throw new Error("Apple didn't return your account. Please try again.");
      const result = await post<SignInResult>("/auth/apple", {
        identityToken: credential.identityToken,
        fullName: credential.fullName ? { givenName: credential.fullName.givenName, familyName: credential.fullName.familyName } : null,
      });
      await signIn(result);
      onSignedIn();
    } catch (error) {
      if ((error as { code?: string }).code !== "ERR_REQUEST_CANCELED") onError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return <SocialButton label={busy ? "Signing in…" : "Continue with Apple"} icon="logo-apple" disabled={busy} onPress={() => void start()} />;
}

function SocialButton({ label, icon, onPress, disabled }: { label: string; icon: "logo-google" | "logo-apple"; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.social, pressed && { backgroundColor: colors.surfaceMuted }, disabled && { opacity: 0.6 }]}
    >
      <Ionicons name={icon} size={20} color={icon === "logo-google" ? "#DB4437" : "#000"} />
      <Text style={{ fontFamily: fonts.semibold, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dividerRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.borderStrong },
  social: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
});
