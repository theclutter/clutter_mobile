import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorMessage, isApiError } from "@/api/client";
import { useListing, useSendEnquiry } from "@/api/queries";
import { useToast } from "@/components/screen";
import { categoryIcon } from "@/components/listing";
import { Button, Chip, Field, Notice, Text } from "@/components/ui";
import { formatNaira } from "@/lib/format";
import { colors, fonts, radius, spacing } from "@/theme";

const MAX = 500;

/**
 * "Send enquiry in app": a one-way message to the seller. There is no chat in theclutter, so the seller
 * gets a notification with the buyer's name and verified phone and replies on WhatsApp or by call.
 */
export default function Enquire() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const listing = useListing(id);
  const send = useSendEnquiry(id);
  const toast = useToast();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const item = listing.data;
  const cover = item?.images[0]?.url;
  const sellerFirst = item?.seller?.name.split(" ")[0] ?? "the seller";

  const quick = ["Is this still available?", "What's your last price?", "Can I come and see it today?", `Where in ${item?.area?.name ?? "Abakaliki"} can we meet?`];

  async function submit() {
    const text = message.trim();
    if (text.length < 2) return setError("Write a short message to the seller");
    setError(null);
    try {
      await send.mutateAsync(text);
      toast(`Sent. ${sellerFirst} will reply on WhatsApp or by phone`, "success");
      router.back();
    } catch (sendError) {
      if (isApiError(sendError, "PHONE_VERIFICATION_REQUIRED")) {
        router.replace({ pathname: "/verify-phone", params: { reason: "contact", returnTo: `/listing/${id}` } });
        return;
      }
      setError(errorMessage(sendError));
    }
  }

  return (
    <View style={styles.root}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={() => router.back()} />
      <KeyboardAvoidingView behavior="padding" style={styles.avoid} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.grabber} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.lg, paddingBottom: spacing.md }} showsVerticalScrollIndicator={false}>
            <View style={styles.summary}>
              <View style={styles.thumb}>
                {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Ionicons name={categoryIcon(item?.category?.icon)} size={22} color={colors.textSubtle} />}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {item?.title ?? "Listing"}
                </Text>
                {item ? <Text style={styles.price}>{formatNaira(item.price)}</Text> : null}
              </View>
            </View>

            <View style={{ gap: 4 }}>
              <Text variant="title">Send an enquiry</Text>
              <Text variant="caption">Ask {sellerFirst} a question. They&apos;ll get it right away in the app.</Text>
            </View>

            <View style={styles.quick}>
              {quick.map((entry) => (
                <Chip key={entry} label={entry} selected={message === entry} onPress={() => setMessage(entry)} />
              ))}
            </View>

            <View style={{ gap: 4 }}>
              <Field label="Your message" value={message} onChangeText={(text) => setMessage(text.slice(0, MAX))} multiline maxLength={MAX} placeholder="Hi, is this still available?" error={error} />
              <Text variant="small" align="right">
                {message.length}/{MAX}
              </Text>
            </View>

            <Notice tone="info" icon="call-outline" title="The seller sees your name and phone number" body="There's no chat in theclutter. They'll reply to you on WhatsApp or by phone." />
          </ScrollView>
          <Button title="Send enquiry" icon="paper-plane-outline" loading={send.isPending} onPress={() => void submit()} />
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
  thumb: { width: 52, height: 52, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  price: { fontFamily: fonts.bold, fontSize: 15, color: colors.green },
  quick: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
