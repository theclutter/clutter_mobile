import { View } from "react-native";
import { router } from "expo-router";
import { useMeta } from "@/api/queries";
import { Header, Screen } from "@/components/screen";
import { Button, Card, Text } from "@/components/ui";
import { colors, fonts, spacing } from "@/theme";

export default function HowItWorks() {
  const meta = useMeta();
  const days = meta.data?.freshness.validityDays ?? 7;
  const steps = [
    { title: "List in a minute", body: "Add photos, a price and your area. Your listing goes live straight away." },
    { title: `Live for ${days} days`, body: `Every listing shows when it was last confirmed. After ${days} days without a confirmation it expires and leaves search.` },
    { title: "Confirm with one tap", body: "A day before expiry we remind you. Tap “Yes, still available” and it stays live for another week." },
    { title: "Buyers reach you directly", body: "Buyers tap WhatsApp or Call. Your number is only shared when someone wants to buy." },
    { title: "Meet, inspect, pay", body: "Meet somewhere public. The buyer checks the item, then pays you directly. Mark it sold when it's gone." },
  ];
  return (
    <Screen scroll>
      <Header title="How theclutter works" />
      <Card style={{ backgroundColor: colors.forest, borderColor: colors.forest, gap: spacing.sm }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.lime }}>Every listing is recently verified.</Text>
        <Text variant="caption" color={colors.mint}>
          No more calling about items that sold weeks ago. That&apos;s the whole idea.
        </Text>
      </Card>
      {steps.map((step, index) => (
        <View key={step.title} style={{ flexDirection: "row", gap: spacing.md }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontFamily: fonts.display, color: colors.forest }}>{index + 1}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong">{step.title}</Text>
            <Text variant="caption">{step.body}</Text>
          </View>
        </View>
      ))}
      <Button title="Start selling" onPress={() => router.push("/(tabs)/sell")} />
    </Screen>
  );
}
