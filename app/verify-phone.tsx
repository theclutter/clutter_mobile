import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/auth/session";
import { PhoneVerify } from "@/components/phone-verify";
import { Header, Screen, useToast } from "@/components/screen";
import { Notice, Text } from "@/components/ui";
import { spacing } from "@/theme";

const REASONS: Record<string, string> = {
  sell: "Buyers contact sellers by WhatsApp or phone, so we confirm your number before you list.",
  contact: "We confirm every buyer's number to keep sellers safe from spam and scams.",
};

export default function VerifyPhone() {
  const { reason, returnTo } = useLocalSearchParams<{ reason?: string; returnTo?: string }>();
  const { user } = useAuth();
  const toast = useToast();

  return (
    <Screen scroll>
      <Header />
      <View style={{ gap: spacing.xs }}>
        <Text variant="hero">{user?.phoneVerified ? "Change phone number" : "Verify your phone"}</Text>
        <Text variant="caption">{REASONS[reason ?? ""] ?? "We'll send you a 6-digit code to confirm it. Your number is never shown publicly; buyers only get it when they tap Contact."}</Text>
      </View>
      {user?.phoneVerified ? <Notice tone="success" icon="checkmark-circle" title={`Verified: ${user.phone}`} body="To use a different number, enter it below." /> : null}
      <PhoneVerify
        submitLabel="Verify"
        onVerified={() => {
          toast("Phone number verified ✓", "success");
          if (returnTo?.startsWith("/")) router.dismissTo(returnTo as never);
          else router.back();
        }}
      />
    </Screen>
  );
}
