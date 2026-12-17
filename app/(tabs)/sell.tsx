import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { errorMessage } from "@/api/client";
import { useCreateListing, useMeta, useMyListingSummary } from "@/api/queries";
import { useAuth } from "@/auth/session";
import { ListingForm, draftFrom, inputFrom, validateDraft, type ListingDraft } from "@/components/listing-form";
import { Screen, useToast } from "@/components/screen";
import { Button, EmptyState, Notice, Text } from "@/components/ui";
import { fieldErrors } from "@/lib/validation";
import { colors, spacing } from "@/theme";

export default function Sell() {
  const { user } = useAuth();
  const meta = useMeta();

  if (!user) {
    return (
      <Screen>
        <EmptyState
          icon="pricetag-outline"
          title="Sell what you no longer need"
          body="Create a free account to list an item. It only takes a minute, and buyers contact you directly on WhatsApp or by phone."
          action={<Button title="Create account or sign in" onPress={() => router.push({ pathname: "/welcome", params: { returnTo: "/(tabs)/sell" } })} />}
        />
      </Screen>
    );
  }
  if (user.status !== "active") {
    return (
      <Screen>
        <EmptyState icon="lock-closed-outline" title="Selling is paused on your account" body={user.statusReason ?? "Please contact support if you think this is a mistake."} />
      </Screen>
    );
  }
  if (meta.data?.rules.requirePhoneToSell !== false && !user.phoneVerified) {
    return (
      <Screen>
        <EmptyState
          icon="call-outline"
          title="Verify your phone to sell"
          body="Buyers reach sellers by WhatsApp or phone, so we confirm your number once with a 6-digit code. It is never shown publicly."
          action={<Button title="Verify phone number" icon="shield-checkmark-outline" onPress={() => router.push({ pathname: "/verify-phone", params: { reason: "sell", returnTo: "/(tabs)/sell" } })} />}
        />
      </Screen>
    );
  }
  return <SellForm defaultAreaId={user.area?.id} />;
}

function SellForm({ defaultAreaId }: { defaultAreaId?: string }) {
  const meta = useMeta();
  const toast = useToast();
  const summary = useMyListingSummary();
  const create = useCreateListing();
  const [draft, setDraft] = useState<ListingDraft>(() => draftFrom(null, defaultAreaId));
  const [errors, setErrors] = useState<Partial<Record<keyof ListingDraft, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const max = meta.data?.rules.maxActiveListings ?? 30;
  const active = summary.data ? summary.data.counts.active + summary.data.counts.expiring : 0;
  const atLimit = active >= max;

  async function submit(publish: boolean) {
    const found = validateDraft(draft, meta.data?.limits, publish);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    try {
      const listing = await create.mutateAsync({ ...inputFrom(draft), publish });
      setDraft(draftFrom(null, defaultAreaId));
      setErrors({});
      toast(publish ? "Your item is live! 🎉" : "Saved as a draft");
      router.push(`/listing/${listing.id}`);
    } catch (error) {
      const fields = fieldErrors(error);
      if (Object.keys(fields).length) setErrors(fields);
      setFormError(errorMessage(error));
    }
  }

  return (
    <Screen
      scroll
      footer={
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Button title="Save draft" variant="secondary" disabled={create.isPending} onPress={() => void submit(false)} />
            </View>
            <View style={{ flex: 1.6 }}>
              <Button title="Publish listing" loading={create.isPending && create.variables?.publish} disabled={atLimit} onPress={() => void submit(true)} />
            </View>
          </View>
          <Text variant="small" align="center">
            Visible for {meta.data?.freshness.validityDays ?? 7} days, confirm to keep it live.
          </Text>
        </View>
      }
    >
      <View style={{ gap: spacing.xs }}>
        <Text variant="hero">Sell an item</Text>
        <Text variant="caption">We&apos;ll remind you to confirm it&apos;s still available, so buyers always see fresh listings.</Text>
      </View>
      {atLimit ? (
        <Notice tone="warning" icon="alert-circle" title={`You have ${active} live listings, the maximum is ${max}`} body="Mark sold items as sold or delete old ones to list more." />
      ) : null}
      {formError ? <Notice tone="danger" icon="alert-circle" title={formError} /> : null}
      <ListingForm draft={draft} onChange={setDraft} errors={errors} />
      <Text variant="small" align="center" color={colors.textMuted}>
        By publishing you confirm the item is yours, real and available now.
      </Text>
    </Screen>
  );
}
