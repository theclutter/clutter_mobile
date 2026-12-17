import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Header, Screen } from "@/components/screen";
import { Card, Text, type IconName } from "@/components/ui";
import { colors, radius, spacing } from "@/theme";

const TIPS: { icon: IconName; title: string; body: string }[] = [
  { icon: "people-outline", title: "Meet in public", body: "Choose a busy, well-lit place such as a shopping plaza, bank or campus gate. Go with a friend for expensive items." },
  { icon: "search-outline", title: "Inspect before you pay", body: "Test phones and electronics properly: power, screen, battery, accounts signed out. Check clothes and furniture for damage." },
  { icon: "cash-outline", title: "Pay only when you have the item", body: "Never pay a deposit or transport fee in advance. Pay by transfer or cash only after you are happy with the item." },
  { icon: "key-outline", title: "Never share codes", body: "theclutter will never ask for your password or an OTP. Anyone asking for a code is trying to steal your account." },
  { icon: "alert-circle-outline", title: "If it's too good to be true…", body: "Very low prices, pressure to decide fast, or a seller who won't meet in person are warning signs." },
  { icon: "flag-outline", title: "Report problems", body: "Use “Report” on any listing or seller profile. Our team reviews every report, and listings with several reports are hidden straight away." },
];

export default function Safety() {
  return (
    <Screen scroll>
      <Header title="Safety tips" />
      <Text variant="caption">theclutter connects buyers and sellers; you pay each other directly. These habits keep every deal safe.</Text>
      {TIPS.map((tip) => (
        <Card key={tip.title} style={{ flexDirection: "row", gap: spacing.md }}>
          <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name={tip.icon} size={20} color={colors.forest} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="bodyStrong">{tip.title}</Text>
            <Text variant="caption">{tip.body}</Text>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
