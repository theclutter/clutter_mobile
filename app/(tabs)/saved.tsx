import { useMemo } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { router } from "expo-router";
import { errorMessage } from "@/api/client";
import { flatten, useSavedListings } from "@/api/queries";
import { useAuth } from "@/auth/session";
import { ListingPair, chunkPairs } from "@/components/listing";
import { Screen } from "@/components/screen";
import { Button, EmptyState, ErrorState, Loading, Text } from "@/components/ui";
import { colors, spacing } from "@/theme";

export default function Saved() {
  const { user } = useAuth();
  const saved = useSavedListings(Boolean(user));
  const items = flatten(saved.data);
  const rows = useMemo(() => chunkPairs(items), [items]);
  const unavailable = items.filter((item) => item.status !== "active").length;

  if (!user) {
    return (
      <Screen>
        <EmptyState
          icon="heart-outline"
          title="Keep track of items you like"
          body="Sign in to save items and come back to them later. We'll show you if they sell or expire."
          action={<Button title="Sign in" onPress={() => router.push({ pathname: "/welcome", params: { returnTo: "/(tabs)/saved" } })} />}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.map((item) => item.id).join("-")}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ gap: 4, marginBottom: spacing.sm }}>
            <Text variant="hero">Saved</Text>
            <Text variant="caption">
              {items.length ? `${saved.data?.pages[0]?.meta.total ?? items.length} saved items` : "Items you save appear here."}
              {unavailable ? ` · ${unavailable} no longer available` : ""}
            </Text>
          </View>
        }
        renderItem={({ item: row }) => <ListingPair row={row} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => saved.hasNextPage && !saved.isFetchingNextPage && saved.fetchNextPage()}
        refreshControl={<RefreshControl refreshing={saved.isRefetching} onRefresh={() => void saved.refetch()} tintColor={colors.green} />}
        ListEmptyComponent={
          saved.isLoading ? (
            <Loading />
          ) : saved.isError ? (
            <ErrorState message={errorMessage(saved.error)} onRetry={() => saved.refetch()} />
          ) : (
            <EmptyState icon="heart-outline" title="Nothing saved yet" body="Tap the heart on any listing to save it here." action={<Button title="Browse items" variant="secondary" onPress={() => router.push("/(tabs)")} />} />
          )
        }
      />
    </Screen>
  );
}
