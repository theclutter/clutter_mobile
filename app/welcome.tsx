import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Button, IconButton, Text } from "@/components/ui";
import { colors, fonts, spacing } from "@/theme";

/** "Sign in / Create account" screen from the Figma. Also shown when a guest tries to sell or contact. */
export default function Welcome() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const params = returnTo ? { returnTo } : {};
  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <StatusBar style="light" />
      <View style={styles.close}>
        <IconButton icon="close" label="Browse without an account" color={colors.mint} background="rgba(245,250,246,0.08)" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} />
      </View>
      <View style={styles.hero}>
        <Image source={require("../assets/images/logo-mark-lime.png")} style={{ width: 96, height: 96 }} contentFit="contain" />
        <Image source={require("../assets/images/wordmark-on-dark.png")} style={{ width: 200, height: 46, marginTop: spacing.lg }} contentFit="contain" />
        <Text style={styles.tagline}>Find what you need. Sell what you no longer need.</Text>
        <Text style={styles.sub}>Every listing is recently verified.</Text>
      </View>
      <View style={styles.actions}>
        <Button title="Create account" variant="primary" onPress={() => router.push({ pathname: "/(auth)/register", params })} />
        <Button title="Sign in" variant="secondary" onPress={() => router.push({ pathname: "/(auth)/login", params })} />
        <Text variant="small" align="center" color={colors.mint} style={{ marginTop: spacing.sm, opacity: 0.8 }}>
          By continuing you agree to our{" "}
          <Text variant="small" color={colors.lime} onPress={() => router.push("/legal/terms")}>
            Terms
          </Text>{" "}
          and{" "}
          <Text variant="small" color={colors.lime} onPress={() => router.push("/legal/privacy")}>
            Privacy Policy
          </Text>
          .
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.forest },
  close: { alignItems: "flex-end", paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  hero: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.xxl },
  tagline: { fontFamily: fonts.display, fontSize: 22, lineHeight: 29, color: colors.onDark, textAlign: "center", marginTop: spacing.xxl },
  sub: { fontFamily: fonts.medium, fontSize: 15, color: colors.lime, marginTop: spacing.sm, textAlign: "center" },
  actions: { paddingHorizontal: spacing.xxl, paddingBottom: spacing.lg, gap: spacing.md },
});
