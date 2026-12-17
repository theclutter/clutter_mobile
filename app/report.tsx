import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorMessage } from "@/api/client";
import { useListing, useMeta, useReport } from "@/api/queries";
import { useToast } from "@/components/screen";
import { categoryIcon } from "@/components/listing";
import { Button, Field, Notice, Text } from "@/components/ui";
import { formatNaira } from "@/lib/format";
import { colors, fonts, radius, spacing } from "@/theme";

/** Report a listing or a seller (Figma "Report listing"): a bottom sheet over the page it came from. */
export default function Report() {
  const { listingId, userId, title } = useLocalSearchParams<{ listingId?: string; userId?: string; title?: string }>();
  const insets = useSafeAreaInsets();
  const meta = useMeta();
  const listing = useListing(listingId);
  const toast = useToast();
  const report = useReport();
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!reason) return setError("Choose what's wrong");
    setError(null);
    try {
      await report.mutateAsync({ ...(listingId ? { listingId } : { userId }), reason, details: details.trim() || undefined });
      toast("Thanks, our team will review your report", "success");
      router.back();
    } catch (submitError) {
      setError(errorMessage(submitError));
    }
  }

  // Price and availability reasons only make sense for a listing.
  const reasons = (meta.data?.reportReasons ?? []).filter((entry) => listingId || !["unavailable", "wrong_price"].includes(entry.value));
  const item = listing.data;
  const cover = item?.images[0]?.url;

  return (
    <View style={styles.root}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={() => router.back()} />
      <KeyboardAvoidingView behavior="padding" style={styles.avoid} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.grabber} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.lg, paddingBottom: spacing.md }} showsVerticalScrollIndicator={false}>
            {listingId ? (
              <View style={styles.summary}>
                <View style={styles.thumb}>
                  {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Ionicons name={categoryIcon(item?.category?.icon)} size={22} color={colors.textSubtle} />}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {item?.title ?? title ?? "Listing"}
                  </Text>
                  {item ? (
                    <Text style={styles.price}>{formatNaira(item.price)}</Text>
                  ) : null}
                  {item ? <Text variant="small">{[item.conditionLabel, item.area?.name].filter(Boolean).join(" · ")}</Text> : null}
                </View>
              </View>
            ) : null}

            <View style={{ gap: 4 }}>
              <Text variant="title">{listingId ? "Report this listing" : "Report this seller"}</Text>
              <Text variant="caption">What is wrong with it? Our team will review your report. The seller won&apos;t know who reported them.</Text>
            </View>

            {error ? <Notice tone="danger" icon="alert-circle" title={error} /> : null}

            <View style={{ gap: spacing.sm }}>
              {reasons.map((entry) => {
                const selected = reason === entry.value;
                return (
                  <Pressable
                    key={entry.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setReason(entry.value)}
                    style={[styles.reason, selected && { borderColor: colors.green, backgroundColor: colors.mint }]}
                  >
                    <Text style={{ flex: 1, fontFamily: selected ? fonts.semibold : fonts.regular }}>{entry.label}</Text>
                    <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={22} color={selected ? colors.green : colors.textSubtle} />
                  </Pressable>
                );
              })}
            </View>

            <Field label="Add details (optional)" value={details} onChangeText={setDetails} multiline maxLength={1000} placeholder="e.g. I called and the seller said it was sold last week." />
          </ScrollView>
          <Button title="Submit report" loading={report.isPending} onPress={() => void submit()} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "rgba(10,25,18,0.45)" },
  avoid: { flex: 1, justifyContent: "flex-end" },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md, maxHeight: "92%" },
  grabber: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: spacing.sm },
  summary: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface },
  thumb: { width: 56, height: 56, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  price: { fontFamily: fonts.bold, fontSize: 15, color: colors.green },
  reason: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 52, paddingHorizontal: spacing.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
});
