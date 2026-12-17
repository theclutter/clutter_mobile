import { StyleSheet, View } from "react-native";
import { colors, fonts, radius, spacing } from "@/theme";
import { Text } from "./ui";

/** "Step 1 of 2" chip with a progress bar, used on the sign-up setup screens. */
export function SetupStep({ step, of }: { step: number; of: number }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.chip}>
        <Text style={styles.chipText}>
          Step {step} of {of}
        </Text>
      </View>
      <View style={styles.track}>
        {Array.from({ length: of }, (_, index) => (
          <View key={index} style={[styles.segment, index < step && { backgroundColor: colors.green }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { alignSelf: "flex-start", paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.mint },
  chipText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.forest },
  track: { flexDirection: "row", gap: 6 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
});
