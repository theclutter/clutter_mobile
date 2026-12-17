import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useListing } from "@/api/queries";
import { categoryIcon } from "@/components/listing";
import { Header, Screen, useToast } from "@/components/screen";
import { Avatar, Button, Notice, Text } from "@/components/ui";
import { formatNaira } from "@/lib/format";
import { colors, fonts, radius, spacing } from "@/theme";

/** Only links the API builds are opened: a wa.me chat or a tel: call. */
const safeWhatsapp = (url?: string) => (url && /^https:\/\/wa\.me\/\d+/.test(url) ? url : undefined);
const safeTel = (url?: string) => (url && /^tel:\+?\d+$/.test(url) ? url : undefined);

/** A buyer's in-app enquiry, opened from the "New enquiry" notification. The seller replies outside the app. */
export default function Enquiry() {
  const params = useLocalSearchParams<{ listingId?: string; buyerName?: string; buyerPhone?: string; message?: string; whatsappUrl?: string; telUrl?: string }>();
  const listing = useListing(params.listingId);
  const toast = useToast();
  const whatsapp = safeWhatsapp(params.whatsappUrl);
  const tel = safeTel(params.telUrl);
  const buyer = params.buyerName || "A buyer";
  const item = listing.data;
  const cover = item?.images[0]?.url;

  async function open(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      toast("Couldn't open that. Is the app installed?", "error");
    }
  }

  return (
    <Screen scroll edges={["top", "bottom"]}>
      <Header title="New enquiry" />

      <View style={styles.buyer}>
        <Avatar name={buyer} size={52} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="heading">{buyer}</Text>
          <Text variant="small">{params.buyerPhone ? `Phone verified · ${params.buyerPhone}` : "Phone verified buyer"}</Text>
        </View>
      </View>

      {params.message ? (
        <View style={styles.bubble}>
          <Text variant="small" style={{ fontFamily: fonts.semibold }}>
            Their message
          </Text>
          <Text style={{ fontSize: 16, lineHeight: 23 }}>“{params.message}”</Text>
        </View>
      ) : null}

      {params.listingId ? (
        <Pressable accessibilityRole="button" accessibilityLabel="View listing" onPress={() => router.push(`/listing/${params.listingId}`)} style={({ pressed }) => [styles.summary, pressed && { opacity: 0.85 }]}>
          <View style={styles.thumb}>
            {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Ionicons name={categoryIcon(item?.category?.icon)} size={22} color={colors.textSubtle} />}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="small">About your listing</Text>
            <Text variant="bodyStrong" numberOfLines={1}>
              {item?.title ?? "Your listing"}
            </Text>
            {item ? <Text style={styles.price}>{formatNaira(item.price)}</Text> : null}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
        </Pressable>
      ) : null}

      <View style={{ gap: spacing.sm }}>
        {whatsapp ? <Button title="Reply on WhatsApp" variant="whatsapp" icon="logo-whatsapp" onPress={() => void open(whatsapp)} /> : null}
        {tel ? <Button title={`Call ${buyer.split(" ")[0]}`} variant="secondary" icon="call-outline" onPress={() => void open(tel)} /> : null}
      </View>

      {!whatsapp && !tel ? (
        <Notice tone="info" icon="information-circle-outline" title="Reply details aren't available" body="This enquiry has no contact details attached. The buyer may contact you again from your listing." />
      ) : (
        <Notice tone="neutral" icon="shield-half-outline" title="Stay safe" body="Meet in a busy public place, and never share OTP codes or ask for money in advance." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  buyer: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  bubble: { gap: spacing.xs, padding: spacing.lg, borderRadius: radius.lg, borderTopLeftRadius: 4, backgroundColor: colors.mint },
  summary: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  thumb: { width: 56, height: 56, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  price: { fontFamily: fonts.bold, fontSize: 15, color: colors.green },
});
