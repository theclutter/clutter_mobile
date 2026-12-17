/** Shapes returned by the theclutter API (backend/api). Money values are integers in kobo. */

export type FreshnessState = "fresh" | "expiring" | "expired";
export type Freshness = { state: FreshnessState; daysSinceConfirmed: number; hoursLeft: number; canConfirm: boolean; label: string };

export type ListingStatus = "draft" | "active" | "expired" | "sold" | "hidden" | "removed" | "deleted";
export type MyListingTab = "active" | "expiring" | "expired" | "sold" | "draft" | "hidden";

export type ListingImage = { url: string; publicId: string; width?: number; height?: number };

export type Seller = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  area: { id: string; name: string; city: string } | null;
  memberSince: string | null;
  phoneVerified: boolean;
};

export type Listing = {
  id: string;
  title: string;
  description: string;
  price: number;
  negotiable: boolean;
  condition: string;
  conditionLabel: string;
  images: ListingImage[];
  category: { id: string; name: string; slug: string; icon: string } | null;
  area: { id: string; name: string; city: string } | null;
  seller: Seller | null;
  sellerId: string;
  status: ListingStatus;
  publishedAt: string | null;
  lastConfirmedAt: string | null;
  expiresAt: string | null;
  freshness: Freshness | null;
  isOwner: boolean;
  isSaved: boolean;
  saveCount: number;
  createdAt: string;
  updatedAt: string;
  // Owner only
  viewCount?: number;
  contactCount?: number;
  confirmCount?: number;
  moderationReason?: string | null;
  confirmableFrom?: string | null;
  // Detail only
  sellerActiveCount?: number;
};

export type Category = { id: string; name: string; slug: string; icon: string; listingCount: number };
export type Area = { id: string; name: string; slug: string; city: string; state: string };
export type Option = { value: string; label: string; hint?: string };

export type Meta = {
  categories: Category[];
  areas: Area[];
  conditions: Option[];
  reportReasons: Option[];
  notificationPreferences: { key: string; label: string; hint: string }[];
  freshness: { validityDays: number; reminderBeforeHours: number; confirmWindowHours: number; expiringSoonHours: number };
  limits: { maxImages: number; minImagesToPublish: number; titleMin: number; titleMax: number; descriptionMin: number; descriptionMax: number; priceMin: number; priceMax: number };
  rules: { requirePhoneToSell: boolean; requirePhoneToContact: boolean; maxActiveListings: number };
  signIn: { google: boolean; apple: boolean };
};

export type Me = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "suspended" | "banned";
  statusReason: string | null;
  suspendedUntil: string | null;
  phone: string | null;
  phoneVerified: boolean;
  avatarUrl: string | null;
  bio: string | null;
  area: { id: string; name: string; city: string } | null;
  hasPassword: boolean;
  providers: string[];
  notificationPrefs: Record<string, boolean>;
  createdAt: string;
};

export type SessionTokens = { accessToken: string; refreshToken: string; sessionExpiresAt: string };
export type SignInResult = SessionTokens & { user: Me };

export type PublicSeller = Seller & { activeCount: number; soldCount: number };

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
};

export type ListMeta = { page: number; limit: number; total: number; totalPages: number };
export type Page<T> = { items: T[]; meta: ListMeta };

export type ContactInfo = { phone: string; displayPhone: string; whatsappUrl: string; telUrl: string; message: string };

export type ListingSummary = { counts: Record<MyListingTab, number>; totals: { views: number; contacts: number; saves: number } };
