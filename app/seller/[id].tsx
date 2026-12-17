import { useMemo } from "react";
import { FlatList, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { errorMessage } from "@/api/client";
import { flatten, useSeller, useSellerListings } from "@/api/queries";
import { useAuth } from "@/auth/session";
import { useGate } from "@/auth/guards";
import { ListingPair, chunkPairs } from "@/components/listing";
import { Header, Screen } from "@/components/screen";
import { Avatar, Badge, Card, EmptyState, ErrorState, Loading, Row, Text } from "@/components/ui";
import { memberSince } from "@/lib/format";
import { colors, fonts, spacing } from "@/theme";

export default function SellerProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const gate = useGate();
  const seller = useSeller(id);
  const listings = useSellerListings(id);
  const items = flatten(listings.data);
  const rows = useMemo(() => chunkPairs(items), [items]);

  if (seller.isLoading) return <Loading />;
  if (seller.isError || !seller.data) {
    return (
      <Screen>
        <Header />
        <ErrorState message={errorMessage(seller.error)} onRetry={() => seller.refetch()} />
      </Screen>
    );
  }
  const profile = seller.data;
  const isMe = user?.id === profile.id;

  return (
    <Screen>
      <Header title={isMe ? "Your public profile" : "Seller"} />
      <FlatList
        data={rows}
        keyExtractor={(row) => row.map((item) => item.id).join("-")}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl }}
        ListHeaderComponent={
          <View style={{ gap: spacing.lg, marginBottom: spacing.sm }}>
            <Card style={{ alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xxl }}>
              <Avatar name={profile.name} uri={profile.avatarUrl} size={84} />
              <Text variant="title" align="center">
                {profile.name}
              </Text>
              <Row gap={spacing.xs}>
                {profile.phoneVerified ? <Badge label="Verified phone" tone="success" icon="checkmark-circle" /> : null}
                {profile.area ? <Badge label={profile.area.name} tone="brand" icon="location-outline" /> : null}
              </Row>
              {profile.bio ? (
                <Text variant="caption" align="center" style={{ marginTop: spacing.xs }}>
                  {profile.bio}
                </Text>
              ) : null}
              <Row gap={spacing.xxl} style={{ marginTop: spacing.md }}>
                <Stat value={profile.activeCount} label="For sale" />
                <Stat value={profile.soldCount} label="Sold" />
                <Stat value={memberSince(profile.memberSince)} label="Member since" />
              </Row>
            </Card>
            <Row style={{ justifyContent: "space-between" }}>
              <Text variant="heading">{isMe ? "Your live items" : "Items for sale"}</Text>
              {!isMe ? (
                <Pressable
                  hitSlop={8}
                  onPress={() => gate("account", `/seller/${profile.id}`) && router.push({ pathname: "/report", params: { userId: profile.id, title: profile.name } })}
                >
                  <Row gap={4}>
                    <Ionicons name="flag-outline" size={14} color={colors.textMuted} />
                    <Text variant="small">Report seller</Text>
                  </Row>
                </Pressable>
              ) : null}
            </Row>
          </View>
        }
        renderItem={({ item: row }) => <ListingPair row={row} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => listings.hasNextPage && !listings.isFetchingNextPage && listings.fetchNextPage()}
        ListEmptyComponent={listings.isLoading ? <Loading /> : <EmptyState icon="storefront-outline" title="Nothing for sale right now" body="Check back later." />}
      />
    </Screen>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <View style={{ alignItems: "center", gap: 2 }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 16 }}>{value}</Text>
      <Text variant="small">{label}</Text>
    </View>
  );
}
