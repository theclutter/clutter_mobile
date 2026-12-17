import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { errorMessage } from "@/api/client";
import { useListing, useMeta, useUpdateListing } from "@/api/queries";
import { ListingForm, draftFrom, inputFrom, validateDraft, type ListingDraft } from "@/components/listing-form";
import { Header, Screen, useToast } from "@/components/screen";
import { Button, ErrorState, Loading, Notice } from "@/components/ui";
import { fieldErrors } from "@/lib/validation";
import type { Listing } from "@/types";

export default function EditListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const listing = useListing(id);
  if (listing.isLoading) return <Loading />;
  if (listing.isError || !listing.data) {
    return (
      <Screen>
        <Header title="Edit listing" />
        <ErrorState message={errorMessage(listing.error)} onRetry={() => listing.refetch()} />
      </Screen>
    );
  }
  return <EditForm listing={listing.data} />;
}

function EditForm({ listing }: { listing: Listing }) {
  const meta = useMeta();
  const toast = useToast();
  const update = useUpdateListing(listing.id);
  const [draft, setDraft] = useState<ListingDraft>(() => draftFrom(listing));
  const [errors, setErrors] = useState<Partial<Record<keyof ListingDraft, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function save() {
    const found = validateDraft(draft, meta.data?.limits, listing.status !== "draft");
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return setFormError("Please fix the highlighted fields.");
    try {
      await update.mutateAsync(inputFrom(draft));
      toast("Changes saved");
      router.back();
    } catch (error) {
      setErrors(fieldErrors(error));
      setFormError(errorMessage(error));
    }
  }

  return (
    <Screen scroll footer={<Button title="Save changes" loading={update.isPending} onPress={() => void save()} />}>
      <Header title="Edit listing" subtitle="Editing doesn't change when it expires" />
      {listing.status === "active" ? <Notice tone="info" title="To keep it live longer, confirm it's still available from the listing page." /> : null}
      {formError ? <Notice tone="danger" icon="alert-circle" title={formError} /> : null}
      <ListingForm draft={draft} onChange={setDraft} errors={errors} />
    </Screen>
  );
}
