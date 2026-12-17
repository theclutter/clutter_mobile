import { useState } from "react";
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { errorMessage } from "@/api/client";
import { flatten, useListingAction, useMyListingSummary, useMyListings } from "@/api/queries";
import { useAuth } from "@/auth/session";
import { ExpiryBadge, categoryIcon } from "@/components/listing";
import { Screen, useToast } from "@/components/screen";
import { Button, EmptyState, ErrorState, IconButton, Loading, Notice, Segmented, Text } from "@/components/ui";
import { formatNaira } from "@/lib/format";
import { colors, radius, shadow, spacing } from "@/theme";
import type { Listing, MyListingTab } from "@/types";

const TABS: { value: MyListingTab; label: string; empty: string }[] = [
  { value: "active", label: "Active", empty: "Nothing live right now. List something and it shows here." },
  { value: "expiring", label: "Expiring soon", empty: "Nothing about to expire. We'll remind you a day before." },
  { value: "expired", label: "Expired", empty: "No expired listings. Nice work keeping things fresh." },
  { value: "sold", label: "Sold", empty: "Items you mark as sold appear here." },
  { value: "draft", label: "Drafts", empty: "No drafts. Save a listing as a draft to finish later." },
  { value: "hidden", label: "Hidden", empty: "Listings hidden or removed by moderators appear here." },
];
const isTab = (value?: string): value is MyListingTab => TABS.some((entry) => entry.value === value);

/** Seller dashboard (Figma "My listings"). */
export default function MyListings() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const { user } = useAuth();
  const [tab, setTab] = useState<MyListingTab>(isTab(params.tab) ? params.tab : "active");
  // A notification can open this tab on a particular list.
  const [seenTab, setSeenTab] = useState(params.tab);
  if (params.tab !== seenTab) {
    setSeenTab(params.tab);
    if (isTab(params.tab)) setTab(params.tab);
  }

  const summary = useMyListingSummary(Boolean(user));
  const listings = useMyListings(tab, Boolean(user));
  const items = flatten(listings.data);
  const counts = summary.data?.counts;
  const current = TABS.find((entry) => entry.value === tab)!;

  if (!user) {
    return (
      <Screen>
        <EmptyState
          icon="pricetags-outline"
          title="Your listings live here"
          body="Sign in to sell, confirm items are still available and mark them sold."
          action={<Button title="Sign in" onPress={() => router.push({ pathname: "/welcome", params: { returnTo: "/(tabs)/my-listings" } })} />}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.head}>
        <Text variant="hero">My listings</Text>
        <IconButton icon="add" label="New listing" color={colors.lime} background={colors.forest} onPress={() => router.push("/(tabs)/sell")} />
      </View>
      <View style={{ paddingBottom: spacing.sm }}>
        <Segmented items={TABS.map((entry) => ({ value: entry.value, label: entry.label, count: counts?.[entry.value] }))} value={tab} onChange={setTab} />
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl, flexGrow: 1 }}
        ListHeaderComponent={
          tab === "expiring" && items.length ? (
            <Notice tone="warning" icon="hourglass-outline" title="Confirm these to keep them live" body="Tap “Still available” on each one. Anything not confirmed expires automatically." />
          ) : tab === "expired" && items.length ? (
            <Notice tone="info" icon="refresh" title="Still have any of these?" body="Renew a listing to put it back in search for 7 more days." />
          ) : undefined
        }
        renderItem={({ item }) => <SellerCard listing={item} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => listings.hasNextPage && !listings.isFetchingNextPage && listings.fetchNextPage()}
        refreshControl={
          <RefreshControl
            refreshing={listings.isRefetching}
            onRefresh={() => {
              listings.refetch();
              summary.refetch();
            }}
            tintColor={colors.green}
          />
        }
        ListEmptyComponent={
          listings.isLoading ? (
            <Loading />
          ) : listings.isError ? (
            <ErrorState message={errorMessage(listings.error)} onRetry={() => listings.refetch()} />
          ) : (
            <EmptyState icon="file-tray-outline" title={`No ${current.label.toLowerCase()} listings`} body={current.empty} action={tab === "active" ? <Button title="Sell an item" onPress={() => router.push("/(tabs)/sell")} /> : undefined} />
          )
        }
        ListFooterComponent={listings.isFetchingNextPage ? <Loading style={{ padding: spacing.lg }} /> : undefined}
      />
    </Screen>
  );
}

function SellerCard({ listing }: { listing: Listing }) {
  const toast = useToast();
  const action = useListingAction(listing.id);
  const cover = listing.images[0]?.url;
  const live = listing.status === "active" || listing.status === "expired";
  const canConfirm = listing.status === "expired" || Boolean(listing.freshness?.canConfirm);

  function run(kind: "publish" | "confirm" | "sold") {
    action.mutate(kind, {
      onSuccess: () => toast(kind === "sold" ? "Marked as sold" : kind === "publish" ? "Listing published" : "Confirmed. Live for 7 more days", "success"),
      onError: (error) => toast(errorMessage(error), "error"),
    });
  }

  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Open ${listing.title}`} onPress={() => router.push(`/listing/${listing.id}`)} style={styles.cardTop}>
        <View style={styles.thumb}>
          {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" recyclingKey={listing.id} /> : <Ionicons name={categoryIcon(listing.category?.icon)} size={24} color={colors.textSubtle} />}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {listing.title}
          </Text>
          <Text variant="bodyStrong" color={colors.green}>
            {formatNaira(listing.price)}
          </Text>
          <View style={{ flexDirection: "row" }}>
            <ExpiryBadge listing={listing} />
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
      </Pressable>

      {listing.status === "draft" ? (
        <View style={styles.actions}>
          <View style={{ flex: 1 }}>
            <Button title="Publish" size="sm" loading={action.isPending} onPress={() => run("publish")} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title="Edit" size="sm" variant="secondary" onPress={() => router.push(`/listing/${listing.id}/edit`)} />
          </View>
        </View>
      ) : live ? (
        <View style={styles.actions}>
          <View style={{ flex: 1.3 }}>
            <Button
              title={listing.status === "expired" ? "Renew" : "Still available"}
              size="sm"
              disabled={!canConfirm}
              loading={action.isPending && action.variables === "confirm"}
              onPress={() => router.push(`/listing/${listing.id}/confirm`)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title="Mark sold"
              size="sm"
              variant="secondary"
              loading={action.isPending && action.variables === "sold"}
              onPress={() =>
                Alert.alert("Mark as sold?", "It leaves search and buyers stop contacting you.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Mark sold", onPress: () => run("sold") },
                ])
              }
            />
          </View>
          <View style={{ flex: 0.8 }}>
            <Button title="Edit" size="sm" variant="ghost" onPress={() => router.push(`/listing/${listing.id}/edit`)} />
          </View>
        </View>
      ) : null}
      {live && !canConfirm ? (
        <Text variant="small" style={{ paddingHorizontal: 2 }}>
          You can confirm again in the last 2 days before it expires.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md, ...shadow, shadowOpacity: 0.05 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  thumb: { width: 72, height: 72, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", gap: spacing.sm },
});
