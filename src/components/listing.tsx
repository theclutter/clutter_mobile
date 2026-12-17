import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { colors, fonts, radius, spacing } from "@/theme";
import { formatNaira } from "@/lib/format";
import type { Freshness, Listing, ListingStatus } from "@/types";
import { Badge, Text, type IconName } from "./ui";

/** Maps the API's category icon keys to Ionicons. */
const CATEGORY_ICON: Record<string, IconName> = {
  smartphone: "phone-portrait-outline",
  laptop: "laptop-outline",
  sofa: "bed-outline",
  shirt: "shirt-outline",
  "shopping-bag": "bag-handle-outline",
  car: "car-sport-outline",
  "cooking-pot": "restaurant-outline",
  "book-open": "book-outline",
  dumbbell: "barbell-outline",
  baby: "happy-outline",
  wrench: "construct-outline",
  package: "cube-outline",
  tv: "tv-outline",
  gamepad: "game-controller-outline",
  music: "musical-notes-outline",
  bike: "bicycle-outline",
  watch: "watch-outline",
  gift: "gift-outline",
};
export const categoryIcon = (key?: string | null): IconName => CATEGORY_ICON[key ?? ""] ?? "pricetag-outline";

/** "Confirmed 2 days ago" with a colour for how fresh the listing is. */
export function FreshnessBadge({ freshness, status }: { freshness: Freshness | null; status?: ListingStatus }) {
  if (status === "sold") return <Badge label="Sold" tone="info" icon="checkmark-done" />;
  if (status === "draft") return <Badge label="Draft" tone="neutral" icon="create-outline" />;
  if (status === "hidden") return <Badge label="Hidden" tone="danger" icon="eye-off-outline" />;
  if (status === "removed") return <Badge label="Removed" tone="danger" icon="ban-outline" />;
  if (!freshness || status === "expired" || freshness.state === "expired") return <Badge label="Expired" tone="danger" icon="time-outline" />;
  if (freshness.state === "expiring") return <Badge label={freshness.label} tone="warning" icon="hourglass-outline" />;
  return <Badge label={freshness.label} tone="success" icon="shield-checkmark" />;
}

/** How long the seller has left to confirm, as a short badge (Figma "My listings"). */
export function ExpiryBadge({ listing }: { listing: Listing }) {
  if (listing.status === "sold") return <Badge label="Sold" tone="info" icon="checkmark-done" />;
  if (listing.status === "draft") return <Badge label="Draft" tone="neutral" icon="create-outline" />;
  if (listing.status === "hidden") return <Badge label="Hidden" tone="danger" icon="eye-off-outline" />;
  if (listing.status === "removed") return <Badge label="Removed" tone="danger" icon="ban-outline" />;
  const hours = listing.freshness?.hoursLeft ?? 0;
  if (listing.status === "expired" || listing.freshness?.state === "expired" || hours <= 0) return <Badge label="Expired" tone="danger" />;
  if (hours < 24) return <Badge label="Expires today" tone="danger" />;
  const days = Math.floor(hours / 24);
  return <Badge label={`Expires in ${days} ${days === 1 ? "day" : "days"}`} tone={listing.freshness?.state === "expiring" ? "warning" : "success"} />;
}

/** Grid card used on Browse, Saved and seller pages (Figma "Browse and search"). */
export const ListingCard = memo(function ListingCard({ listing, width }: { listing: Listing; width?: number }) {
  const cover = listing.images[0]?.url;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${listing.title}, ${formatNaira(listing.price)}`}
      onPress={() => router.push(`/listing/${listing.id}`)}
      style={({ pressed }) => [width ? { width } : { flex: 1 }, pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] }]}
    >
      <View style={styles.imageWrap}>
        <Image source={cover ? { uri: cover } : undefined} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} recyclingKey={listing.id} />
        {!cover ? <Ionicons name={categoryIcon(listing.category?.icon)} size={30} color={colors.textSubtle} /> : null}
        {listing.isSaved ? (
          <View style={styles.savedPin}>
            <Ionicons name="heart" size={14} color={colors.danger} />
          </View>
        ) : null}
        {listing.status === "sold" ? (
          <View style={styles.soldOverlay}>
            <Text variant="overline" color={colors.lime}>
              Sold
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text variant="bodyStrong" numberOfLines={1} style={{ fontSize: 14, lineHeight: 19 }}>
          {listing.title}
        </Text>
        <Text style={styles.price} numberOfLines={1}>
          {formatNaira(listing.price)}
        </Text>
        <Text variant="small" numberOfLines={1}>
          {listing.conditionLabel} · {listing.area?.name ?? "Abakaliki"}
        </Text>
        <View style={{ marginTop: 2 }}>
          <FreshnessBadge freshness={listing.freshness} status={listing.status} />
        </View>
      </View>
    </Pressable>
  );
});

/** One row of the two-column grid. */
export function ListingPair({ row }: { row: Listing[] }) {
  return (
    <View style={{ flexDirection: "row", gap: spacing.md }}>
      {row.map((listing) => (
        <ListingCard key={listing.id} listing={listing} />
      ))}
      {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
    </View>
  );
}

/** Two-column grid helper for FlatList: renders a row of up to two cards. */
export function chunkPairs<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += 2) rows.push(items.slice(index, index + 2));
  return rows;
}

const styles = StyleSheet.create({
  imageWrap: { aspectRatio: 1.08, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  savedPin: { position: "absolute", top: 8, right: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  soldOverlay: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(16,59,40,0.55)", alignItems: "center", justifyContent: "center" },
  body: { paddingTop: spacing.sm, paddingHorizontal: 2, gap: 2 },
  price: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, color: colors.green },
});
