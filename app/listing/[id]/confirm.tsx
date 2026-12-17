import { Alert, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { errorMessage, isApiError } from "@/api/client";
import { useDeleteListing, useListing, useListingAction } from "@/api/queries";
import { ExpiryBadge, categoryIcon } from "@/components/listing";
import { Header, Screen, useToast } from "@/components/screen";
import { Button, EmptyState, ErrorState, Loading, Notice, Text } from "@/components/ui";
import { formatDate, formatNaira, timeAgo } from "@/lib/format";
import { colors, fonts, radius, spacing } from "@/theme";
import type { Listing } from "@/types";

/** Figma "Seven-day freshness": the seller confirms the item is still available, marks it sold or deletes it. */
export default function ConfirmAvailability() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const listing = useListing(id);

  if (listing.isLoading) return <Loading style={{ backgroundColor: colors.background }} />;
  if (listing.isError || !listing.data) {
    return (
      <Screen>
        <Header title="Confirm availability" />
        <ErrorState message={errorMessage(listing.error)} onRetry={() => listing.refetch()} />
      </Screen>
    );
  }
  if (!listing.data.isOwner) {
    return (
      <Screen>
        <Header title="Confirm availability" />
        <EmptyState icon="lock-closed-outline" title="Only the seller can do this" body="This listing belongs to someone else." />
      </Screen>
    );
  }
  return <Confirm listing={listing.data} />;
}

function Confirm({ listing }: { listing: Listing }) {
  const toast = useToast();
  const action = useListingAction(listing.id);
  const remove = useDeleteListing();
  const cover = listing.images[0]?.url;
  const expired = listing.status === "expired" || listing.freshness?.state === "expired";
  const canConfirm = expired || Boolean(listing.freshness?.canConfirm);
  const closed = !["active", "expired"].includes(listing.status);
  const days = listing.freshness?.daysSinceConfirmed ?? 0;
  const stage = expired ? 2 : days >= 6 ? 1 : 0;
  const renewed = listing.lastConfirmedAt && listing.publishedAt && listing.lastConfirmedAt !== listing.publishedAt;

  async function run(kind: "confirm" | "sold") {
    try {
      await action.mutateAsync(kind);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      toast(kind === "confirm" ? "Confirmed: live for another 7 days" : "Congratulations on the sale! 🎉", "success");
      if (router.canGoBack()) router.back();
      else router.replace("/(tabs)/my-listings");
    } catch (error) {
      if (isApiError(error, "PHONE_VERIFICATION_REQUIRED")) router.push({ pathname: "/verify-phone", params: { reason: "sell" } });
      else toast(errorMessage(error), "error");
    }
  }

  function markSold() {
    Alert.alert("Mark as sold?", "Buyers will see it as sold and it leaves search. This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Mark as sold", onPress: () => void run("sold") },
    ]);
  }

  function deleteListing() {
    Alert.alert("Delete this listing?", "It will be removed for good. This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await remove.mutateAsync(listing.id);
            toast("Listing deleted");
            router.replace("/(tabs)/my-listings");
          } catch (error) {
            toast(errorMessage(error), "error");
          }
        },
      },
    ]);
  }

  const steps = [
    { day: "Day 0", label: renewed ? "Last confirmed" : "Published", hint: listing.lastConfirmedAt ? timeAgo(listing.lastConfirmedAt) : undefined },
    { day: "Day 6", label: "Reminder sent", hint: "We remind you to confirm" },
    { day: "Day 7", label: "Listing expires", hint: listing.expiresAt ? formatDate(listing.expiresAt) : undefined },
  ];

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        closed ? undefined : (
          <View style={{ gap: spacing.sm }}>
            <Button title={expired ? "Yes, still available, renew" : "Yes, still available"} icon="checkmark-circle-outline" disabled={!canConfirm} loading={action.isPending && action.variables === "confirm"} onPress={() => void run("confirm")} />
            <Button title="Mark as sold" variant="secondary" icon="checkmark-done-outline" loading={action.isPending && action.variables === "sold"} onPress={markSold} />
            <Button title="Delete listing" variant="dangerText" loading={remove.isPending} onPress={deleteListing} />
          </View>
        )
      }
    >
      <Header title="Confirm availability" />

      <View style={styles.summary}>
        <View style={styles.thumb}>
          {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Ionicons name={categoryIcon(listing.category?.icon)} size={24} color={colors.textSubtle} />}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {listing.title}
          </Text>
          <Text style={styles.price}>{formatNaira(listing.price)}</Text>
          <View style={{ flexDirection: "row" }}>
            <ExpiryBadge listing={listing} />
          </View>
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <Text variant="title">{expired ? "Do you still have this item?" : "Is this item still available?"}</Text>
        <Text variant="caption">
          {expired
            ? "It expired and left search results. Confirm it's still available to put it back for another 7 days."
            : "Confirm to keep it visible to buyers for another 7 days. If you don't, it expires and leaves search results."}
        </Text>
      </View>

      {closed ? <Notice tone="info" icon="information-circle-outline" title={`This listing is ${listing.status}`} body="Only live or expired listings can be confirmed." /> : null}

      <View style={styles.timeline}>
        {steps.map((step, index) => {
          const done = index < stage;
          const here = index === stage;
          return (
            <View key={step.day} style={styles.step}>
              <View style={{ alignItems: "center" }}>
                <View style={[styles.dot, done && { backgroundColor: colors.green, borderColor: colors.green }, here && { borderColor: index === 2 ? colors.danger : colors.green, borderWidth: 5 }]}>
                  {done ? <Ionicons name="checkmark" size={12} color="#fff" /> : null}
                </View>
                {index < steps.length - 1 ? <View style={[styles.line, done && { backgroundColor: colors.green }]} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: index < steps.length - 1 ? spacing.lg : 0, gap: 2 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                  <Text variant="bodyStrong">
                    {step.day} · {step.label}
                  </Text>
                  {here ? (
                    <View style={styles.here}>
                      <Text variant="small" color={colors.forest} style={{ fontFamily: fonts.semibold }}>
                        You are here
                      </Text>
                    </View>
                  ) : null}
                </View>
                {step.hint ? <Text variant="small">{step.hint}</Text> : null}
              </View>
            </View>
          );
        })}
      </View>

      {!canConfirm && !closed ? (
        <Notice tone="info" icon="time-outline" title="Too early to confirm" body={listing.confirmableFrom ? `You can confirm again from ${formatDate(listing.confirmableFrom)}. We'll remind you.` : "You can confirm in the last 2 days before it expires."} />
      ) : null}

      <View style={styles.note}>
        <Ionicons name="information-circle-outline" size={18} color={colors.textMuted} />
        <Text variant="caption" style={{ flex: 1 }}>
          Editing the price or description does not extend your listing. Only confirming does.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface },
  thumb: { width: 72, height: 72, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  price: { fontFamily: fonts.bold, fontSize: 16, color: colors.green },
  timeline: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface },
  step: { flexDirection: "row", gap: spacing.md },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2 },
  here: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.mint },
  note: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
});
