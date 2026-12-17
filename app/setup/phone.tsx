import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/auth/session";
import { PhoneVerify } from "@/components/phone-verify";
import { Screen, useToast } from "@/components/screen";
import { SetupStep } from "@/components/setup-step";
import { Text } from "@/components/ui";
import { colors, fonts, spacing } from "@/theme";

/** Sign-up step 1 (Figma "Sign up and OTP"): confirm the phone number buyers and sellers will use. */
export default function SetupPhone() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { user } = useAuth();
  const toast = useToast();
  const next = () => router.replace({ pathname: "/setup/profile", params: returnTo ? { returnTo } : {} });

  // Someone who verified already (e.g. on another device) goes straight to step 2.
  const [verifiedAlready] = useState(() => Boolean(user?.phoneVerified));
  useEffect(() => {
    if (verifiedAlready) router.replace({ pathname: "/setup/profile", params: returnTo ? { returnTo } : {} });
  }, [verifiedAlready, returnTo]);

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        <View style={{ alignItems: "center", gap: spacing.sm }}>
          <Text variant="small" align="center">
            Next: add your name, profile photo and area in Abakaliki.
          </Text>
          <Pressable hitSlop={8} onPress={next}>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.semibold, fontSize: 14 }}>Skip for now</Text>
          </Pressable>
        </View>
      }
    >
      <View style={{ paddingTop: spacing.lg }}>
        <SetupStep step={1} of={2} />
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text variant="hero">Buy and sell used items in Abakaliki</Text>
        <Text variant="caption">Create your account with your phone number. Phone verification is required before you can sell or contact sellers.</Text>
      </View>
      <PhoneVerify
        onVerified={() => {
          toast("Phone number verified ✓", "success");
          next();
        }}
      />
    </Screen>
  );
}
