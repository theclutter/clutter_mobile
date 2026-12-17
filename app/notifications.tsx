import { FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { errorMessage } from "@/api/client";
import { flatten, useMarkAllRead, useMarkRead, useNotifications } from "@/api/queries";
import { Header, Screen } from "@/components/screen";
import { EmptyState, ErrorState, Loading, Text, type IconName } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import { routeForNotification } from "@/lib/push";
import { colors, fonts, radius, spacing } from "@/theme";
import type { AppNotification } from "@/types";

const ICONS: Record<string, { icon: IconName; color: string; bg: string }> = {
  LISTING_EXPIRING: { icon: "hourglass-outline", color: colors.warning, bg: colors.warningSoft },
  LISTING_EXPIRED: { icon: "time-outline", color: colors.danger, bg: colors.dangerSoft },
  LISTING_PUBLISHED: { icon: "checkmark-circle-outline", color: colors.green, bg: colors.mint },
  LISTING_CONFIRMED: { icon: "shield-checkmark-outline", color: colors.green, bg: colors.mint },
  LISTING_ENQUIRY: { icon: "chatbubble-ellipses-outline", color: colors.info, bg: colors.infoSoft },
  LISTING_HIDDEN: { icon: "eye-off-outline", color: colors.danger, bg: colors.dangerSoft },
  LISTING_REMOVED: { icon: "ban-outline", color: colors.danger, bg: colors.dangerSoft },
  LISTING_RESTORED: { icon: "refresh", color: colors.green, bg: colors.mint },
  ACCOUNT_STATUS: { icon: "person-circle-outline", color: colors.forest, bg: colors.mint },
  REPORT_UPDATE: { icon: "flag-outline", color: colors.info, bg: colors.infoSoft },
};

export default function Notifications() {
  const notifications = useNotifications();
  const markAll = useMarkAllRead();
  const markRead = useMarkRead();
  const items = flatten(notifications.data);
  const hasUnread = items.some((item) => !item.readAt);

  function open(item: AppNotification) {
    if (!item.readAt) markRead.mutate(item.id);
    const route = routeForNotification(item.data);
    if (route && route !== "/notifications") router.push(route as never);
  }

  return (
    <Screen>
      <Header
        title="Notifications"
        right={
          hasUnread ? (
            <Pressable onPress={() => markAll.mutate()} hitSlop={8}>
              <Text style={{ color: colors.green, fontFamily: fonts.semibold, fontSize: 13 }}>Mark all read</Text>
            </Pressable>
          ) : undefined
        }
      />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ flexGrow: 1, padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl }}
        renderItem={({ item }) => {
          const look = ICONS[item.type] ?? { icon: "notifications-outline" as IconName, color: colors.forest, bg: colors.mint };
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.readAt ? "" : "Unread. "}${item.title}. ${item.body}`}
              onPress={() => open(item)}
              style={({ pressed }) => [styles.card, !item.readAt && styles.unread, pressed && { opacity: 0.85 }]}
            >
              <View style={[styles.icon, { backgroundColor: look.bg }]}>
                <Ionicons name={look.icon} size={20} color={look.color} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <View style={styles.titleRow}>
                  <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                    {item.title}
                  </Text>
                  <Text variant="small">{timeAgo(item.createdAt)}</Text>
                  {!item.readAt ? <View style={styles.dot} /> : null}
                </View>
                <Text variant="caption" numberOfLines={3}>
                  {item.body}
                </Text>
                {item.type === "LISTING_ENQUIRY" && typeof item.data.buyerPhone === "string" ? (
                  <Text variant="small" color={colors.green} style={{ fontFamily: fonts.semibold, marginTop: 2 }}>
                    Tap to reply on WhatsApp or call
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        }}
        onEndReachedThreshold={0.4}
        onEndReached={() => notifications.hasNextPage && !notifications.isFetchingNextPage && notifications.fetchNextPage()}
        refreshControl={<RefreshControl refreshing={notifications.isRefetching} onRefresh={() => void notifications.refetch()} tintColor={colors.green} />}
        ListEmptyComponent={
          notifications.isLoading ? (
            <Loading />
          ) : notifications.isError ? (
            <ErrorState message={errorMessage(notifications.error)} onRetry={() => notifications.refetch()} />
          ) : (
            <EmptyState icon="notifications-outline" title="You're all caught up" body="Reminders to confirm your listings, buyer enquiries and account updates appear here." />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", gap: spacing.md, padding: spacing.md + 2, alignItems: "flex-start", borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  unread: { borderColor: colors.green, backgroundColor: colors.surface },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.green },
});
