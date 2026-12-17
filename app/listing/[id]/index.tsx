import { useState } from "react";
import { Alert, FlatList, Linking, Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { WEB_URL, errorMessage, isApiError } from "@/api/client";
import { useContactSeller, useDeleteListing, useListing, useListingAction, useSimilarListings, useToggleSave } from "@/api/queries";
import { useAuth } from "@/auth/session";
import { useGate } from "@/auth/guards";
import { ListingCard, categoryIcon } from "@/components/listing";
import { useToast } from "@/components/screen";
import { Avatar, Badge, Button, Card, Divider, EmptyState, ErrorState, IconButton, Loading, Notice, Row, Text, type IconName } from "@/components/ui";
import { formatDate, formatNaira, memberSince, plural, timeAgo, timeUntil } from "@/lib/format";
import { colors, fonts, radius, shadow, spacing } from "@/theme";
import type { Listing } from "@/types";

export default function ListingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const listing = useListing(id);

  if (listing.isLoading) return <Loading style={{ backgroundColor: colors.background }} />;
  if (listing.isError || !listing.data) {
    const missing = isApiError(listing.error) && listing.error.status === 404;
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ padding: spacing.lg }}>
          <IconButton icon="chevron-back" label="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} />
        </View>
        {missing ? (
          <EmptyState icon="cube-outline" title="This listing is gone" body="It may have been sold, deleted or removed. Plenty more fresh items are waiting." action={<Button title="Browse items" onPress={() => router.replace("/(tabs)")} />} />
        ) : (
          <ErrorState message={errorMessage(listing.error)} onRetry={() => listing.refetch()} />
        )}
      </SafeAreaView>
    );
  }
  return <Detail listing={listing.data} refreshing={listing.isRefetching} onRefresh={() => listing.refetch()} />;
}

function Detail({ listing }: { listing: Listing; refreshing: boolean; onRefresh: () => void }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const gate = useGate();
  const toast = useToast();
  const toggleSave = useToggleSave();
  const similar = useSimilarListings(listing.status === "active" ? listing.id : undefined);
  const owner = listing.isOwner;
  const available = listing.status === "active" && listing.freshness?.state !== "expired";

  async function share() {
    const url = `${WEB_URL}/listings/${listing.id}`;
    await Share.share({ message: `${listing.title}, ${formatNaira(listing.price)} on theclutter\n${url}`, url, title: listing.title }).catch(() => undefined);
  }

  function save() {
    if (!gate("account", `/listing/${listing.id}`)) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    toggleSave.mutate({ id: listing.id, saved: !listing.isSaved }, { onError: (error) => toast(errorMessage(error), "error") });
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 200 + insets.bottom }}>
        <Gallery listing={listing} />
        <View style={[styles.overlayBar, { top: insets.top + spacing.sm }]}>
          <IconButton icon="chevron-back" label="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} />
          <Row>
            <IconButton icon="share-social-outline" label="Share" onPress={() => void share()} />
            {!owner ? <IconButton icon={listing.isSaved ? "heart" : "heart-outline"} color={listing.isSaved ? colors.danger : colors.forest} label={listing.isSaved ? "Remove from saved" : "Save"} onPress={save} /> : null}
            {!owner ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Report this listing"
                onPress={() => gate("account", `/listing/${listing.id}`) && router.push({ pathname: "/report", params: { listingId: listing.id, title: listing.title } })}
                style={({ pressed }) => [styles.reportPill, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name="flag-outline" size={15} color={colors.danger} />
                <Text variant="small" color={colors.danger} style={{ fontFamily: fonts.semibold }}>
                  Report
                </Text>
              </Pressable>
            ) : null}
          </Row>
        </View>

        <View style={styles.body}>
          <View style={{ gap: spacing.sm }}>
            <Row style={{ justifyContent: "space-between" }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: colors.green }}>{formatNaira(listing.price)}</Text>
              {listing.negotiable ? <Badge label="Negotiable" tone="brand" /> : <Badge label="Fixed price" tone="neutral" />}
            </Row>
            <Text variant="title">{listing.title}</Text>
            <View style={styles.tags}>
              <Tag icon="sparkles-outline" label={listing.conditionLabel} />
              <Tag icon="location-outline" label={listing.area?.name ?? "Abakaliki"} />
              <Tag icon={categoryIcon(listing.category?.icon)} label={listing.category?.name ?? "Other"} />
            </View>
          </View>

          {!owner && available ? <AvailabilityBox listing={listing} /> : null}

          {owner ? <OwnerPanel listing={listing} /> : null}
          {!owner && !available ? (
            <Notice
              tone={listing.status === "sold" ? "info" : "warning"}
              icon={listing.status === "sold" ? "checkmark-done" : "time-outline"}
              title={listing.status === "sold" ? "This item has been sold" : "This listing has expired"}
              body={listing.status === "sold" ? "Look at similar items below or browse the latest listings." : "The seller didn't confirm it's still available, so we've hidden it from search."}
            />
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <Text variant="heading">Description</Text>
            <Text style={{ color: colors.textMuted }}>{listing.description}</Text>
            <Text variant="small">
              Listed {formatDate(listing.publishedAt ?? listing.createdAt)}
              {listing.saveCount ? ` · ${plural(listing.saveCount, "save")}` : ""}
            </Text>
          </View>

          {listing.seller ? (
            <Card onPress={() => router.push(`/seller/${listing.sellerId}`)} style={{ gap: spacing.md }}>
              <Row gap={spacing.md}>
                <Avatar name={listing.seller.name} uri={listing.seller.avatarUrl} size={50} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Row gap={6}>
                    <Text variant="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
                      {listing.seller.name}
                    </Text>
                    {listing.seller.phoneVerified ? <Ionicons name="checkmark-circle" size={16} color={colors.green} /> : null}
                  </Row>
                  <Text variant="small">
                    {[listing.seller.phoneVerified ? "Phone verified" : null, listing.seller.area?.name, `Member since ${memberSince(listing.seller.memberSince)}`].filter(Boolean).join(" · ")}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
              </Row>
              {listing.sellerActiveCount ? (
                <Text variant="small" color={colors.green} style={{ fontFamily: fonts.semibold }}>
                  {plural(listing.sellerActiveCount, "item")} for sale · See all
                </Text>
              ) : null}
            </Card>
          ) : null}

          {!owner ? (
            <Card style={{ backgroundColor: colors.mint, borderColor: colors.mint, gap: spacing.sm }}>
              <Row>
                <Ionicons name="shield-half-outline" size={20} color={colors.forest} />
                <Text variant="bodyStrong">Stay safe</Text>
              </Row>
              {["Meet in a busy public place in daylight.", "Inspect the item properly before paying.", "Never send money in advance or share OTP codes."].map((tip) => (
                <Row key={tip} align="flex-start">
                  <Text color={colors.green}>•</Text>
                  <Text variant="caption" color={colors.forest} style={{ flex: 1 }}>
                    {tip}
                  </Text>
                </Row>
              ))}
            </Card>
          ) : null}

          {similar.data?.length ? (
            <View style={{ gap: spacing.md }}>
              <Text variant="heading">Similar items</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
                {similar.data.map((item) => (
                  <ListingCard key={item.id} listing={item} width={168} />
                ))}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {!owner && available ? <ContactBar listing={listing} signedIn={Boolean(user)} /> : null}
    </View>
  );
}

function Gallery({ listing }: { listing: Listing }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const images = listing.images.length ? listing.images : [{ url: "", publicId: "none" }];
  return (
    <View style={{ width, height: width, backgroundColor: colors.surfaceMuted }}>
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(image) => image.publicId}
        onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) =>
          item.url ? (
            <Image source={{ uri: item.url }} style={{ width, height: width }} contentFit="cover" transition={150} />
          ) : (
            <View style={{ width, height: width, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="image-outline" size={48} color={colors.textSubtle} />
            </View>
          )
        }
      />
      {images.length > 1 ? (
        <View style={styles.counter}>
          <Text variant="small" color="#fff" style={{ fontFamily: fonts.semibold }}>
            {index + 1}/{images.length}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Tag({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.tag}>
      <Ionicons name={icon} size={14} color={colors.forest} />
      <Text variant="small" color={colors.forest} style={{ fontFamily: fonts.semibold }}>
        {label}
      </Text>
    </View>
  );
}

/** Figma "Item details": how fresh the availability is, and how long it stays up without a reconfirm. */
function AvailabilityBox({ listing }: { listing: Listing }) {
  const daysLeft = Math.max(0, Math.ceil((listing.freshness?.hoursLeft ?? 0) / 24));
  const confirmed = listing.lastConfirmedAt ? timeAgo(listing.lastConfirmedAt) : "recently";
  const expiring = listing.freshness?.state === "expiring";
  return (
    <View style={[styles.availability, expiring ? { backgroundColor: colors.warningSoft } : { backgroundColor: colors.mint }]}>
      <Ionicons name={expiring ? "hourglass-outline" : "shield-checkmark"} size={20} color={expiring ? colors.warning : colors.green} />
      <Text variant="caption" color={colors.text} style={{ flex: 1 }}>
        <Text variant="caption" color={colors.text} style={{ fontFamily: fonts.semibold }}>
          Availability confirmed {confirmed}.
        </Text>{" "}
        {daysLeft <= 1 ? "Expires within a day unless the seller reconfirms." : `Stays active for ${daysLeft} more days unless the seller reconfirms.`}
      </Text>
    </View>
  );
}

/** WhatsApp, an in-app enquiry, or a call. The phone number is fetched only when the buyer taps, and the tap is recorded. */
function ContactBar({ listing, signedIn }: { listing: Listing; signedIn: boolean }) {
  const insets = useSafeAreaInsets();
  const gate = useGate();
  const toast = useToast();
  const contact = useContactSeller(listing.id);

  async function reach(channel: "whatsapp" | "call") {
    if (!gate("contact", `/listing/${listing.id}`)) return;
    try {
      const info = await contact.mutateAsync(channel);
      if (channel === "whatsapp") {
        const app = `whatsapp://send?phone=${info.phone.replace(/\D/g, "")}&text=${encodeURIComponent(info.message)}`;
        const canApp = await Linking.canOpenURL(app).catch(() => false);
        await Linking.openURL(canApp ? app : info.whatsappUrl);
      } else {
        await Linking.openURL(info.telUrl);
      }
    } catch (error) {
      toast(errorMessage(error), "error");
    }
  }

  return (
    <View style={[styles.contactBar, { paddingBottom: insets.bottom + spacing.md }]}>
      {!signedIn ? (
        <Text variant="small" align="center">
          Sign in to contact the seller
        </Text>
      ) : null}
      <Button title="Chat on WhatsApp" variant="whatsapp" icon="logo-whatsapp" loading={contact.isPending && contact.variables === "whatsapp"} onPress={() => void reach("whatsapp")} />
      <Row gap={spacing.sm}>
        <View style={{ flex: 1 }}>
          <Button
            title="Send enquiry in app"
            variant="secondary"
            icon="chatbubble-ellipses-outline"
            onPress={() => gate("contact", `/listing/${listing.id}`) && router.push(`/listing/${listing.id}/enquire`)}
          />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Call the seller" onPress={() => void reach("call")} style={({ pressed }) => [styles.callButton, pressed && { opacity: 0.7 }]}>
          <Ionicons name="call-outline" size={20} color={colors.forest} />
        </Pressable>
      </Row>
    </View>
  );
}

/** What the seller sees on their own listing: status, numbers and the next action. */
function OwnerPanel({ listing }: { listing: Listing }) {
  const toast = useToast();
  const action = useListingAction(listing.id);
  const remove = useDeleteListing();
  const freshness = listing.freshness;
  const canConfirm = (listing.status === "active" && freshness?.canConfirm) || listing.status === "expired";

  async function run(kind: "publish" | "confirm" | "sold", success: string) {
    try {
      await action.mutateAsync(kind);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      toast(success);
    } catch (error) {
      if (isApiError(error, "PHONE_VERIFICATION_REQUIRED")) router.push({ pathname: "/verify-phone", params: { reason: "sell" } });
      else toast(errorMessage(error), "error");
    }
  }

  function confirmSold() {
    Alert.alert("Mark as sold?", "Buyers will see it as sold and it leaves search. This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Mark as sold", onPress: () => void run("sold", "Congratulations on the sale! 🎉") },
    ]);
  }

  function confirmDelete() {
    Alert.alert("Delete this listing?", "It will be removed for good.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await remove.mutateAsync(listing.id);
            toast("Listing deleted");
            router.back();
          } catch (error) {
            toast(errorMessage(error), "error");
          }
        },
      },
    ]);
  }

  let notice: React.ReactNode = null;
  if (listing.status === "draft") notice = <Notice tone="neutral" icon="create-outline" title="This is a draft" body="Only you can see it. Publish it when you're ready." />;
  else if (listing.status === "hidden") notice = <Notice tone="danger" icon="eye-off-outline" title="Hidden while we review reports" body={listing.moderationReason ?? "Buyers reported a problem with this listing. Our team will review it shortly."} />;
  else if (listing.status === "removed") notice = <Notice tone="danger" icon="ban-outline" title="Removed by theclutter" body={listing.moderationReason ?? "This listing broke our rules."} />;
  else if (listing.status === "sold") notice = <Notice tone="info" icon="checkmark-done" title="Marked as sold" body="Nice one. It no longer shows in search." />;
  else if (listing.status === "expired") notice = <Notice tone="danger" icon="time-outline" title="Expired: buyers can't find it" body="Still have it? Confirm it's available to put it back for another 7 days." />;
  else if (freshness?.state === "expiring") notice = <Notice tone="warning" icon="hourglass-outline" title={`Expires ${timeUntil(listing.expiresAt)}`} body="Confirm it's still available to keep it live for another 7 days." />;
  else if (listing.status === "active")
    notice = <Notice tone="success" icon="shield-checkmark" title={`Live · expires ${timeUntil(listing.expiresAt)}`} body={listing.confirmableFrom ? `You can confirm it again from ${formatDate(listing.confirmableFrom)}. We'll remind you.` : undefined} />;

  const editable = ["draft", "active", "expired"].includes(listing.status);
  return (
    <Card style={[{ gap: spacing.md }, shadow, { shadowOpacity: 0.04 }]}>
      <Row style={{ justifyContent: "space-around" }}>
        <OwnerStat icon="eye-outline" label="Views" value={listing.viewCount ?? 0} />
        <OwnerStat icon="chatbubble-ellipses-outline" label="Contacts" value={listing.contactCount ?? 0} />
        <OwnerStat icon="heart-outline" label="Saves" value={listing.saveCount} />
      </Row>
      <Divider />
      {notice}
      {listing.status === "draft" ? <Button title="Publish now" icon="rocket-outline" loading={action.isPending} onPress={() => void run("publish", "Your item is live! 🎉")} /> : null}
      {canConfirm ? (
        <Button title={listing.status === "expired" ? "Still available, renew" : "Confirm availability"} icon="checkmark-circle-outline" onPress={() => router.push(`/listing/${listing.id}/confirm`)} />
      ) : null}
      <Row gap={spacing.sm}>
        {editable ? (
          <View style={{ flex: 1 }}>
            <Button title="Edit" size="md" variant="secondary" icon="create-outline" onPress={() => router.push(`/listing/${listing.id}/edit`)} />
          </View>
        ) : null}
        {listing.status === "active" || listing.status === "expired" ? (
          <View style={{ flex: 1 }}>
            <Button title="Mark sold" size="md" variant="secondary" icon="checkmark-done-outline" onPress={confirmSold} />
          </View>
        ) : null}
        {listing.status !== "removed" ? (
          <View style={{ width: 52 }}>
            <Pressable accessibilityLabel="Delete listing" onPress={confirmDelete} style={styles.trash}>
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
            </Pressable>
          </View>
        ) : null}
      </Row>
    </Card>
  );
}

function OwnerStat({ icon, label, value }: { icon: IconName; label: string; value: number }) {
  return (
    <View style={{ alignItems: "center", gap: 2 }}>
      <Row gap={4}>
        <Ionicons name={icon} size={16} color={colors.green} />
        <Text style={{ fontFamily: fonts.bold, fontSize: 18 }}>{value}</Text>
      </Row>
      <Text variant="small">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayBar: { position: "absolute", left: spacing.lg, right: spacing.lg, flexDirection: "row", justifyContent: "space-between" },
  counter: { position: "absolute", bottom: spacing.lg, right: spacing.lg, backgroundColor: "rgba(16,59,40,0.75)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  body: { padding: spacing.xl, gap: spacing.xl, marginTop: -spacing.xl, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, backgroundColor: colors.background },
  reportPill: { flexDirection: "row", alignItems: "center", gap: 5, height: 42, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surface },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tag: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.mint },
  availability: { flexDirection: "row", gap: spacing.md, padding: spacing.md, borderRadius: radius.md, alignItems: "flex-start" },
  callButton: { width: 52, height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  contactBar: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  trash: { height: 46, borderRadius: radius.md, backgroundColor: colors.dangerSoft, alignItems: "center", justifyContent: "center" },
});
