import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { del, get, getPage, patch, post, put, uploadPhoto } from "./client";
import type {
  AppNotification,
  ContactInfo,
  Listing,
  ListingImage,
  ListingSummary,
  Me,
  Meta,
  MyListingTab,
  Page,
  PublicSeller,
} from "@/types";

/** Every query key in one place, so invalidation stays consistent. */
export const keys = {
  meta: ["meta"] as const,
  me: ["me"] as const,
  listings: (filters: ListingFilters) => ["listings", filters] as const,
  listingsAll: ["listings"] as const,
  listing: (id: string) => ["listing", id] as const,
  similar: (id: string) => ["listing", id, "similar"] as const,
  myListings: (tab: MyListingTab) => ["my-listings", tab] as const,
  myListingsAll: ["my-listings"] as const,
  mySummary: ["my-listings", "summary"] as const,
  saved: ["saved"] as const,
  seller: (id: string) => ["seller", id] as const,
  sellerListings: (id: string) => ["seller", id, "listings"] as const,
  notifications: ["notifications"] as const,
  unread: ["notifications", "unread"] as const,
};

export type ListingFilters = {
  q?: string;
  category?: string;
  area?: string;
  condition?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "recent" | "newest" | "price_asc" | "price_desc";
};

/* ---------- Reference data ---------- */

export const useMeta = () => useQuery({ queryKey: keys.meta, queryFn: () => get<Meta>("/meta"), staleTime: 5 * 60_000 });

/* ---------- Listings ---------- */

export function useListings(filters: ListingFilters, limit = 20) {
  return useInfiniteQuery({
    queryKey: keys.listings(filters),
    queryFn: ({ pageParam }) => getPage<Listing>("/listings", { ...filters, page: pageParam, limit }),
    initialPageParam: 1,
    getNextPageParam: (last: Page<Listing>) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
  });
}

export const useListing = (id: string | undefined) =>
  useQuery({ queryKey: keys.listing(id ?? ""), queryFn: () => get<Listing>(`/listings/${id}`), enabled: Boolean(id) });

export const useSimilarListings = (id: string | undefined) =>
  useQuery({ queryKey: keys.similar(id ?? ""), queryFn: () => get<Listing[]>(`/listings/${id}/similar`), enabled: Boolean(id) });

export const useSeller = (id: string | undefined) =>
  useQuery({ queryKey: keys.seller(id ?? ""), queryFn: () => get<PublicSeller>(`/users/${id}`), enabled: Boolean(id) });

export function useSellerListings(id: string | undefined) {
  return useInfiniteQuery({
    queryKey: keys.sellerListings(id ?? ""),
    queryFn: ({ pageParam }) => getPage<Listing>(`/users/${id}/listings`, { page: pageParam, limit: 24 }),
    initialPageParam: 1,
    getNextPageParam: (last: Page<Listing>) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled: Boolean(id),
  });
}

/* ---------- My listings ---------- */

export function useMyListings(tab: MyListingTab, enabled = true) {
  return useInfiniteQuery({
    queryKey: keys.myListings(tab),
    queryFn: ({ pageParam }) => getPage<Listing>("/me/listings", { tab, page: pageParam, limit: 20 }),
    initialPageParam: 1,
    getNextPageParam: (last: Page<Listing>) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled,
  });
}

export const useMyListingSummary = (enabled = true) =>
  useQuery({ queryKey: keys.mySummary, queryFn: () => get<ListingSummary>("/me/listings/summary"), enabled });

export function useSavedListings(enabled = true) {
  return useInfiniteQuery({
    queryKey: keys.saved,
    queryFn: ({ pageParam }) => getPage<Listing>("/me/saved", { page: pageParam, limit: 20 }),
    initialPageParam: 1,
    getNextPageParam: (last: Page<Listing>) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled,
  });
}

/** After anything changes a listing, refresh every list that could show it. */
export function invalidateListing(client: QueryClient, id?: string) {
  if (id) client.invalidateQueries({ queryKey: keys.listing(id) });
  client.invalidateQueries({ queryKey: keys.listingsAll });
  client.invalidateQueries({ queryKey: keys.myListingsAll });
  client.invalidateQueries({ queryKey: keys.saved });
  client.invalidateQueries({ queryKey: keys.meta });
}

export type ListingInput = {
  title: string;
  description: string;
  categoryId: string;
  condition: string;
  price: number;
  negotiable: boolean;
  areaId: string;
  images: ListingImage[];
};

export function useCreateListing() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ListingInput & { publish: boolean }) => post<Listing>("/listings", input),
    onSuccess: (listing) => {
      client.setQueryData(keys.listing(listing.id), listing);
      invalidateListing(client);
    },
  });
}

export function useUpdateListing(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<ListingInput>) => patch<Listing>(`/listings/${id}`, input),
    onSuccess: (listing) => {
      client.setQueryData(keys.listing(id), listing);
      invalidateListing(client);
    },
  });
}

/** publish | confirm | sold: the seller's lifecycle actions. */
export function useListingAction(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (action: "publish" | "confirm" | "sold") => post<Listing>(`/listings/${id}/${action}`),
    onSuccess: (listing) => {
      client.setQueryData(keys.listing(id), listing);
      invalidateListing(client, id);
    },
  });
}

export function useDeleteListing() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => del(`/listings/${id}`),
    onSuccess: (_data, id) => {
      client.removeQueries({ queryKey: keys.listing(id) });
      invalidateListing(client);
    },
  });
}

/** Save or unsave, updating the detail page at once and rolling back if the call fails. */
export function useToggleSave() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) => (saved ? put(`/listings/${id}/save`) : del(`/listings/${id}/save`)),
    onMutate: async ({ id, saved }) => {
      await client.cancelQueries({ queryKey: keys.listing(id) });
      const previous = client.getQueryData<Listing>(keys.listing(id));
      if (previous) client.setQueryData(keys.listing(id), { ...previous, isSaved: saved, saveCount: Math.max(0, previous.saveCount + (saved ? 1 : -1)) });
      return { previous };
    },
    onError: (_error, { id }, context) => {
      if (context?.previous) client.setQueryData(keys.listing(id), context.previous);
    },
    onSettled: (_data, _error, { id }) => {
      client.invalidateQueries({ queryKey: keys.saved });
      client.invalidateQueries({ queryKey: keys.listingsAll });
      client.invalidateQueries({ queryKey: keys.listing(id) });
    },
  });
}

export const useContactSeller = (id: string) =>
  useMutation({ mutationFn: (channel: "whatsapp" | "call") => post<ContactInfo>(`/listings/${id}/contact`, { channel }) });

/** "Send enquiry in app": the seller gets the message and replies on WhatsApp or by phone. */
export function useSendEnquiry(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (message: string) => post<{ sent: true }>(`/listings/${id}/contact`, { channel: "in_app", message }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.listing(id) }),
  });
}

export const uploadListingPhoto = (uri: string, mimeType?: string) => uploadPhoto<ListingImage>("/uploads/listing-image", uri, mimeType);

/* ---------- Reports ---------- */

export const useReport = () =>
  useMutation({ mutationFn: (input: { listingId?: string; userId?: string; reason: string; details?: string }) => post("/reports", input) });

/* ---------- Account ---------- */

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { name?: string; bio?: string | null; areaId?: string | null }) => patch<Me>("/me", input),
    onSuccess: (me) => client.setQueryData(keys.me, me),
  });
}

export function useUploadAvatar() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (uri: string) => uploadPhoto<Me>("/me/avatar", uri),
    onSuccess: (me) => client.setQueryData(keys.me, me),
  });
}

export function useRemoveAvatar() {
  const client = useQueryClient();
  return useMutation({ mutationFn: () => del<Me>("/me/avatar"), onSuccess: (me) => client.setQueryData(keys.me, me) });
}

export const useRequestPhoneCode = () =>
  useMutation({ mutationFn: (phone: string) => post<{ channel?: "sms" | "email"; sentTo: string; expiresInSeconds: number; devCode?: string }>("/me/phone/request-code", { phone }) });

export function useVerifyPhone() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { phone: string; code: string }) => post<Me>("/me/phone/verify", input),
    onSuccess: (me) => client.setQueryData(keys.me, me),
  });
}

export function useChangePassword() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { currentPassword?: string; newPassword: string }) => post<Me>("/me/password", input),
    onSuccess: (me) => client.setQueryData(keys.me, me),
  });
}

export function useNotificationPrefs() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (prefs: Record<string, boolean>) => patch<Me>("/me/notification-preferences", prefs),
    onMutate: async (prefs) => {
      const previous = client.getQueryData<Me>(keys.me);
      if (previous) client.setQueryData(keys.me, { ...previous, notificationPrefs: { ...previous.notificationPrefs, ...prefs } });
      return { previous };
    },
    onError: (_error, _prefs, context) => {
      if (context?.previous) client.setQueryData(keys.me, context.previous);
    },
    onSuccess: (me) => client.setQueryData(keys.me, me),
  });
}

/* ---------- Notifications ---------- */

export function useNotifications(enabled = true) {
  return useInfiniteQuery({
    queryKey: keys.notifications,
    queryFn: ({ pageParam }) => getPage<AppNotification>("/notifications", { page: pageParam, limit: 30 }),
    initialPageParam: 1,
    getNextPageParam: (last: Page<AppNotification>) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled,
  });
}

export const useUnreadCount = (enabled = true) =>
  useQuery({ queryKey: keys.unread, queryFn: () => get<{ count: number }>("/notifications/unread-count"), enabled, refetchInterval: 60_000 });

export function useMarkAllRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => post("/notifications/read-all"),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.notifications }),
  });
}

export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => patch(`/notifications/${id}/read`),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.notifications }),
  });
}

/** Flattens infinite-query pages into one list. */
export const flatten = <T,>(data: { pages: Page<T>[] } | undefined) => data?.pages.flatMap((page) => page.items) ?? [];
