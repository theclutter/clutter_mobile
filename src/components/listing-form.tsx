import { useState } from "react";
import { View } from "react-native";
import { useMeta, type ListingInput } from "@/api/queries";
import { groupDigits, parseNairaInput } from "@/lib/format";
import { colors, spacing } from "@/theme";
import type { Listing } from "@/types";
import { categoryIcon } from "./listing";
import { PhotoPicker } from "./photo-picker";
import { Chip, Field, OptionSheet, SelectField, Text, Toggle } from "./ui";

export type ListingDraft = {
  title: string;
  description: string;
  categoryId: string;
  condition: string;
  price: string;
  negotiable: boolean;
  areaId: string;
  images: ListingInput["images"];
};

export const draftFrom = (listing?: Listing | null, defaultAreaId?: string): ListingDraft => ({
  title: listing?.title ?? "",
  description: listing?.description ?? "",
  categoryId: listing?.category?.id ?? "",
  condition: listing?.condition ?? "",
  price: listing ? groupDigits(String(Math.round(listing.price / 100))) : "",
  negotiable: listing?.negotiable ?? true,
  areaId: listing?.area?.id ?? defaultAreaId ?? "",
  images: listing?.images ?? [],
});

/** Checks a draft against the same limits the API enforces. `forPublish` also needs a photo. */
export function validateDraft(draft: ListingDraft, limits: { titleMin: number; descriptionMin: number; priceMin: number; priceMax: number; minImagesToPublish: number } | undefined, forPublish: boolean) {
  const errors: Partial<Record<keyof ListingDraft, string>> = {};
  const l = limits ?? { titleMin: 4, descriptionMin: 10, priceMin: 10_000, priceMax: 10_000_000_000, minImagesToPublish: 1 };
  if (draft.title.trim().length < l.titleMin) errors.title = `Give it a clear title (at least ${l.titleMin} characters)`;
  if (draft.description.trim().length < l.descriptionMin) errors.description = "Describe the item: what it is, how it works, any faults";
  if (!draft.categoryId) errors.categoryId = "Choose a category";
  if (!draft.condition) errors.condition = "Choose the condition";
  if (!draft.areaId) errors.areaId = "Choose where the buyer can see it";
  const price = parseNairaInput(draft.price);
  if (!Number.isFinite(price) || price < l.priceMin) errors.price = `Enter a price of at least ₦${l.priceMin / 100}`;
  else if (price > l.priceMax) errors.price = "That price is too high";
  if (forPublish && draft.images.length < l.minImagesToPublish) errors.images = "Add at least one photo";
  return errors;
}

export const inputFrom = (draft: ListingDraft): ListingInput => ({
  title: draft.title.trim(),
  description: draft.description.trim(),
  categoryId: draft.categoryId,
  condition: draft.condition,
  price: parseNairaInput(draft.price),
  negotiable: draft.negotiable,
  areaId: draft.areaId,
  images: draft.images,
});

export function ListingForm({ draft, onChange, errors }: { draft: ListingDraft; onChange: (draft: ListingDraft) => void; errors: Partial<Record<keyof ListingDraft, string>> }) {
  const meta = useMeta();
  const [sheet, setSheet] = useState<null | "category" | "area">(null);
  const set = <K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) => onChange({ ...draft, [key]: value });
  const limits = meta.data?.limits;
  const category = meta.data?.categories.find((entry) => entry.id === draft.categoryId);
  const area = meta.data?.areas.find((entry) => entry.id === draft.areaId);

  return (
    <View style={{ gap: spacing.lg }}>
      <PhotoPicker value={draft.images} onChange={(images) => set("images", images)} max={limits?.maxImages ?? 5} error={errors.images} />
      <Field label="Item name" value={draft.title} onChangeText={(value) => set("title", value)} placeholder="e.g. Samsung fridge" maxLength={limits?.titleMax ?? 80} error={errors.title} />
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <SelectField label="Category" value={category?.name} placeholder="Choose" icon={category ? categoryIcon(category.icon) : "grid-outline"} onPress={() => setSheet("category")} error={errors.categoryId} />
        </View>
        <View style={{ flex: 1 }}>
          <SelectField label="Location" value={area?.name} placeholder="Your area" icon="location-outline" onPress={() => setSheet("area")} error={errors.areaId} />
        </View>
      </View>
      <Field
        label="Description"
        value={draft.description}
        onChangeText={(value) => set("description", value)}
        placeholder="Condition, age, what's included"
        multiline
        maxLength={limits?.descriptionMax ?? 2000}
        error={errors.description}
        hint={`${draft.description.length}/${limits?.descriptionMax ?? 2000}`}
      />
      <View style={{ gap: spacing.sm }}>
        <Field
          label="Asking price"
          value={draft.price}
          onChangeText={(value) => set("price", groupDigits(value))}
          placeholder="0"
          keyboardType="number-pad"
          error={errors.price}
          icon="cash-outline"
          right={<Text variant="bodyStrong">₦</Text>}
        />
        <Toggle label="Price is negotiable" hint="Buyers can make you an offer" value={draft.negotiable} onChange={(value) => set("negotiable", value)} />
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text variant="subheading">Condition</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
          {(meta.data?.conditions ?? []).map((entry) => (
            <Chip key={entry.value} label={entry.label} selected={draft.condition === entry.value} onPress={() => set("condition", entry.value)} />
          ))}
        </View>
        {errors.condition ? (
          <Text variant="small" color={colors.danger}>
            {errors.condition}
          </Text>
        ) : (
          <Text variant="small">{meta.data?.conditions.find((entry) => entry.value === draft.condition)?.hint ?? "Be honest: buyers trust sellers who describe faults."}</Text>
        )}
      </View>
      <View style={{ flexDirection: "row", gap: spacing.sm, backgroundColor: colors.mint, padding: spacing.md, borderRadius: 12 }}>
        <Text variant="small" color={colors.forest} style={{ flex: 1 }}>
          Your phone number is never shown on the listing. Buyers reach you through WhatsApp or a call only when they tap Contact.
        </Text>
      </View>

      <OptionSheet
        visible={sheet === "category"}
        onClose={() => setSheet(null)}
        title="Category"
        value={draft.categoryId}
        options={(meta.data?.categories ?? []).map((entry) => ({ value: entry.id, label: entry.name, icon: categoryIcon(entry.icon) }))}
        onSelect={(value) => set("categoryId", value)}
      />
      <OptionSheet
        visible={sheet === "area"}
        onClose={() => setSheet(null)}
        title="Your area"
        value={draft.areaId}
        options={(meta.data?.areas ?? []).map((entry) => ({ value: entry.id, label: entry.name, hint: `${entry.city}, ${entry.state}` }))}
        onSelect={(value) => set("areaId", value)}
      />
    </View>
  );
}
