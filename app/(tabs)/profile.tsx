import { Alert, Linking, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import Constants from "expo-constants";
import { WEB_URL } from "@/api/client";
import { useMyListingSummary, useUnreadCount } from "@/api/queries";
import { useAuth } from "@/auth/session";
import { Screen } from "@/components/screen";
import { Avatar, Badge, Button, Card, Divider, ListItem, Notice, Text } from "@/components/ui";
import { formatDate, memberSince } from "@/lib/format";
import { colors, fonts, radius, spacing } from "@/theme";

export default function Profile() {
  const { user, signOut } = useAuth();
  const summary = useMyListingSummary(Boolean(user));
  const unread = useUnreadCount(Boolean(user));

  const help = (
    <Card style={{ padding: 0, overflow: "hidden" }}>
      <ListItem icon="shield-checkmark-outline" title="Safety tips" subtitle="Meet in public, inspect before you pay" onPress={() => router.push("/safety")} />
      <Divider />
      <ListItem icon="help-circle-outline" title="How theclutter works" onPress={() => router.push("/how-it-works")} />
      <Divider />
      <ListItem icon="globe-outline" title="Visit the website" onPress={() => Linking.openURL(WEB_URL)} />
      <Divider />
      <ListItem icon="document-text-outline" title="Terms of use" onPress={() => router.push("/legal/terms")} />
      <Divider />
      <ListItem icon="lock-closed-outline" title="Privacy policy" onPress={() => router.push("/legal/privacy")} />
    </Card>
  );

  if (!user) {
    return (
      <Screen scroll>
        <Text variant="hero">Profile</Text>
        <Card style={{ alignItems: "center", gap: spacing.md, paddingVertical: spacing.xxl }}>
          <Avatar name="?" size={64} />
          <Text variant="heading" align="center">
            You&apos;re browsing as a guest
          </Text>
          <Text variant="caption" align="center">
            Sign in to sell items, save favourites and contact sellers.
          </Text>
          <Button title="Create account" onPress={() => router.push("/(auth)/register")} />
          <Button title="Sign in" variant="secondary" onPress={() => router.push("/(auth)/login")} />
        </Card>
        {help}
      </Screen>
    );
  }

  const counts = summary.data?.counts;
  const needsAttention = (counts?.expiring ?? 0) + (counts?.expired ?? 0);

  return (
    <Screen scroll>
      <View style={styles.head}>
        <Avatar name={user.name} uri={user.avatarUrl} size={68} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="title" numberOfLines={1}>
            {user.name}
          </Text>
          <Text variant="caption" numberOfLines={1}>
            {user.email}
          </Text>
          <View style={{ flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" }}>
            {user.phoneVerified ? <Badge label="Phone verified" tone="success" icon="checkmark-circle" /> : <Badge label="Phone not verified" tone="warning" icon="alert-circle" />}
            {user.role === "admin" ? <Badge label="Admin" tone="brand" icon="key-outline" /> : null}
          </View>
        </View>
      </View>

      {user.status === "suspended" ? (
        <Notice
          tone="warning"
          icon="pause-circle"
          title="Your account is suspended"
          body={`${user.statusReason ?? "You can browse, but not sell or contact sellers."}${user.suspendedUntil ? ` Until ${formatDate(user.suspendedUntil)}.` : ""}`}
        />
      ) : null}
      {!user.phoneVerified ? (
        <Notice
          tone="info"
          icon="call-outline"
          title="Verify your phone number"
          body="Needed to sell and to contact sellers. It is never shown on listings."
          action={<Button title="Verify now" size="sm" full={false} onPress={() => router.push("/verify-phone")} />}
        />
      ) : null}

      <Card onPress={() => router.push("/(tabs)/my-listings")} style={styles.stats}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text variant="heading">My listings</Text>
          {needsAttention ? <Badge label={`${needsAttention} need attention`} tone="warning" icon="alert-circle" /> : null}
        </View>
        <View style={{ flexDirection: "row" }}>
          <Stat label="Live" value={(counts?.active ?? 0) + (counts?.expiring ?? 0)} />
          <Stat label="Expiring" value={counts?.expiring ?? 0} warn />
          <Stat label="Sold" value={counts?.sold ?? 0} />
          <Stat label="Drafts" value={counts?.draft ?? 0} />
        </View>
        <Divider />
        <View style={{ flexDirection: "row" }}>
          <Stat label="Views" value={summary.data?.totals.views ?? 0} small />
          <Stat label="Contacts" value={summary.data?.totals.contacts ?? 0} small />
          <Stat label="Saves" value={summary.data?.totals.saves ?? 0} small />
        </View>
      </Card>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        <ListItem icon="notifications-outline" title="Notifications" right={unread.data?.count ? <Badge label={String(unread.data.count)} tone="danger" /> : undefined} onPress={() => router.push("/notifications")} />
        <Divider />
        <ListItem icon="storefront-outline" title="My public profile" subtitle="How buyers see you" onPress={() => router.push(`/seller/${user.id}`)} />
        <Divider />
        <ListItem icon="create-outline" title="Edit profile" onPress={() => router.push("/edit-profile")} />
        <Divider />
        <ListItem icon="call-outline" title="Phone number" subtitle={user.phone ?? "Not added"} onPress={() => router.push("/verify-phone")} />
        <Divider />
        <ListItem icon="settings-outline" title="Settings" subtitle="Notifications, password, account" onPress={() => router.push("/settings")} />
      </Card>

      {help}

      <Button
        title="Sign out"
        variant="danger"
        icon="log-out-outline"
        onPress={() =>
          Alert.alert("Sign out?", "You can sign back in any time.", [
            { text: "Cancel", style: "cancel" },
            { text: "Sign out", style: "destructive", onPress: () => void signOut() },
          ])
        }
      />
      <Text variant="small" align="center">
        Member since {memberSince(user.createdAt)} · v{Constants.expoConfig?.version ?? "1.0.0"}
      </Text>
    </Screen>
  );
}

function Stat({ label, value, warn, small }: { label: string; value: number; warn?: boolean; small?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
      <Text style={{ fontFamily: small ? fonts.bold : fonts.display, fontSize: small ? 16 : 22, color: warn && value ? colors.warning : colors.text }}>{value}</Text>
      <Text variant="small">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: spacing.lg, paddingTop: spacing.sm },
  stats: { gap: spacing.lg, borderRadius: radius.lg },
});
