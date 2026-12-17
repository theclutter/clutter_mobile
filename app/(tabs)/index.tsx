import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View, type TextInputInstance } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { flatten, useListings, useMeta, useUnreadCount, type ListingFilters } from "@/api/queries";
import { errorMessage } from "@/api/client";
import { useAuth } from "@/auth/session";
import { ListingPair, chunkPairs } from "@/components/listing";
import { Button, Chip, EmptyState, ErrorState, Field, IconButton, Loading, OptionSheet, Sheet, Text } from "@/components/ui";
import { addRecentSearch, clearRecentSearches, getRecentSearches } from "@/lib/storage";
import { formatNairaShort, groupDigits, parseNairaInput } from "@/lib/format";
import { colors, fonts, radius, spacing } from "@/theme";

const SORTS = [
  { value: "recent", label: "Recently confirmed", short: "Recent", icon: "shield-checkmark-outline" },
  { value: "newest", label: "Newest", short: "Newest", icon: "sparkles-outline" },
  { value: "price_asc", label: "Price: low to high", short: "Lowest price", icon: "trending-up-outline" },
  { value: "price_desc", label: "Price: high to low", short: "Highest price", icon: "trending-down-outline" },
] as const;

type Sort = (typeof SORTS)[number]["value"];
type SheetName = null | "area" | "sort" | "price" | "condition";

/** Browse (Figma "Browse and search"): location, search, categories, filters and the listing grid. */
export default function Browse() {
  const params = useLocalSearchParams<{ category?: string; focus?: string; q?: string }>();
  const { user } = useAuth();
  const meta = useMeta();
  const unread = useUnreadCount(Boolean(user));
  const input = useRef<TextInputInstance>(null);
  const [text, setText] = useState(params.q ?? "");
  const [filters, setFilters] = useState<ListingFilters>({ sort: "recent", category: params.category, q: params.q });
  const [sheet, setSheet] = useState<SheetName>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);

  // A link that opens Browse with a category (from a listing or the seller page) switches to it.
  const [seenCategory, setSeenCategory] = useState(params.category);
  if (params.category !== seenCategory) {
    setSeenCategory(params.category);
    if (params.category) setFilters((current) => ({ ...current, category: params.category }));
  }
  useEffect(() => {
    if (params.focus) setTimeout(() => input.current?.focus(), 250);
  }, [params.focus]);
  useEffect(() => {
    getRecentSearches().then(setRecent);
  }, [focused]);

  // Search as the person types, after a short pause.
  useEffect(() => {
    const handle = setTimeout(() => setFilters((current) => (current.q === (text.trim() || undefined) ? current : { ...current, q: text.trim() || undefined })), 400);
    return () => clearTimeout(handle);
  }, [text]);

  const listings = useListings(filters);
  const items = flatten(listings.data);
  const rows = useMemo(() => chunkPairs(items), [items]);
  const total = listings.data?.pages[0]?.meta.total ?? 0;

  const categories = meta.data?.categories ?? [];
  const area = meta.data?.areas.find((entry) => entry.id === filters.area);
  const sort = SORTS.find((entry) => entry.value === filters.sort) ?? SORTS[0];
  const conditionCount = filters.condition ? filters.condition.split(",").length : 0;
  const hasPrice = Boolean(filters.minPrice || filters.maxPrice);
  const anyFilter = Boolean(filters.category || filters.area || conditionCount || hasPrice);
  const priceLabel = hasPrice ? `${filters.minPrice ? formatNairaShort(filters.minPrice) : "₦0"} – ${filters.maxPrice ? formatNairaShort(filters.maxPrice) : "any"}` : "Price";

  function submitSearch() {
    addRecentSearch(text);
    setFilters((current) => ({ ...current, q: text.trim() || undefined }));
    input.current?.blur();
  }

  const header = (
    <View style={styles.top}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Choose your area" onPress={() => setSheet("area")} style={({ pressed }) => [styles.location, pressed && { opacity: 0.75 }]}>
          <Ionicons name="location-outline" size={18} color={colors.forest} />
          <Text variant="bodyStrong" numberOfLines={1} style={{ fontSize: 14, maxWidth: 180 }}>
            {area?.name ?? "Abakaliki"}
          </Text>
          <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
        </Pressable>
        <IconButton icon="notifications-outline" label="Notifications" badge={unread.data?.count} onPress={() => router.push(user ? "/notifications" : "/welcome")} />
      </View>

      <View style={[styles.search, focused && { borderColor: colors.green }]}>
        <Ionicons name="search" size={20} color={colors.textSubtle} />
        <TextInput
          ref={input}
          value={text}
          onChangeText={setText}
          placeholder="Search phones, chairs, fridges"
          placeholderTextColor={colors.textSubtle}
          returnKeyType="search"
          onSubmitEditing={submitSearch}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.searchInput}
          accessibilityLabel="Search listings"
        />
        {text ? (
          <Pressable accessibilityLabel="Clear search" hitSlop={10} onPress={() => setText("")}>
            <Ionicons name="close-circle" size={20} color={colors.textSubtle} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="All" selected={!filters.category} onPress={() => setFilters((current) => ({ ...current, category: undefined }))} />
        {categories.map((entry) => (
          <Chip key={entry.id} label={entry.name} selected={entry.slug === filters.category} onPress={() => setFilters((current) => ({ ...current, category: current.category === entry.slug ? undefined : entry.slug }))} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label={priceLabel} selected={hasPrice} onPress={() => setSheet("price")} />
        <Chip label={conditionCount ? `Condition · ${conditionCount}` : "Condition"} selected={conditionCount > 0} onPress={() => setSheet("condition")} />
        <Chip label={area?.name ?? "Location"} selected={Boolean(area)} onPress={() => setSheet("area")} />
        <Chip label={sort.short} icon="swap-vertical" selected onPress={() => setSheet("sort")} />
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      {focused && !text && recent.length ? (
        <>
          {header}
          <View style={styles.recent}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text variant="subheading">Recent searches</Text>
              <Pressable
                onPress={async () => {
                  await clearRecentSearches();
                  setRecent([]);
                }}
              >
                <Text style={styles.link}>Clear</Text>
              </Pressable>
            </View>
            {recent.map((term) => (
              <Pressable
                key={term}
                onPress={() => {
                  setText(term);
                  setFilters((current) => ({ ...current, q: term }));
                  input.current?.blur();
                }}
                style={styles.recentRow}
              >
                <Ionicons name="time-outline" size={18} color={colors.textMuted} />
                <Text style={{ flex: 1 }}>{term}</Text>
                <Ionicons name="arrow-up-outline" size={16} color={colors.textSubtle} style={{ transform: [{ rotate: "-45deg" }] }} />
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.map((item) => item.id).join("-")}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: spacing.lg, paddingBottom: spacing.xxxl }}
          ListHeaderComponent={
            <View style={{ gap: spacing.sm }}>
              {header}
              {!listings.isLoading && items.length ? (
                <View style={styles.resultBar}>
                  <Text variant="caption">
                    {total} {total === 1 ? "item" : "items"}
                    {filters.q ? ` for “${filters.q}”` : " confirmed in the last 7 days"}
                  </Text>
                  {anyFilter ? (
                    <Pressable onPress={() => setFilters({ sort: filters.sort, q: filters.q })} hitSlop={8}>
                      <Text style={styles.link}>Clear filters</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          }
          renderItem={({ item: row }) => (
            <View style={{ paddingHorizontal: spacing.lg }}>
              <ListingPair row={row} />
            </View>
          )}
          onEndReachedThreshold={0.4}
          onEndReached={() => listings.hasNextPage && !listings.isFetchingNextPage && listings.fetchNextPage()}
          refreshControl={<RefreshControl refreshing={listings.isRefetching && !listings.isFetchingNextPage} onRefresh={() => void listings.refetch()} tintColor={colors.green} />}
          ListEmptyComponent={
            listings.isLoading ? (
              <Loading />
            ) : listings.isError ? (
              <ErrorState message={errorMessage(listings.error)} onRetry={() => listings.refetch()} />
            ) : (
              <EmptyState
                icon="search-outline"
                title={anyFilter || filters.q ? "Nothing matches yet" : "No listings yet"}
                body={anyFilter || filters.q ? "Try a different word or fewer filters. New items are listed every day." : "Be the first to list something in Abakaliki."}
                action={
                  anyFilter || filters.q ? (
                    <Button
                      title="Reset search"
                      variant="secondary"
                      onPress={() => {
                        setText("");
                        setFilters({ sort: "recent" });
                      }}
                    />
                  ) : (
                    <Button title="Sell an item" onPress={() => router.push("/(tabs)/sell")} />
                  )
                }
              />
            )
          }
          ListFooterComponent={listings.isFetchingNextPage ? <Loading style={{ padding: spacing.lg }} /> : undefined}
        />
      )}

      <OptionSheet
        visible={sheet === "area"}
        onClose={() => setSheet(null)}
        title="Area in Abakaliki"
        value={filters.area ?? "all"}
        options={[{ value: "all", label: "All of Abakaliki", icon: "map-outline" }, ...(meta.data?.areas ?? []).map((entry) => ({ value: entry.id, label: entry.name }))]}
        onSelect={(value) => setFilters((current) => ({ ...current, area: value === "all" ? undefined : value }))}
      />
      <OptionSheet
        visible={sheet === "sort"}
        onClose={() => setSheet(null)}
        title="Sort by"
        value={filters.sort}
        options={SORTS.map(({ value, label, icon }) => ({ value, label, icon }))}
        onSelect={(value) => setFilters((current) => ({ ...current, sort: value as Sort }))}
      />
      {sheet === "price" ? <PriceSheet value={filters} onClose={() => setSheet(null)} onApply={(next) => setFilters((current) => ({ ...current, ...next }))} /> : null}
      {sheet === "condition" ? (
        <ConditionSheet conditions={meta.data?.conditions ?? []} value={filters.condition} onClose={() => setSheet(null)} onApply={(condition) => setFilters((current) => ({ ...current, condition }))} />
      ) : null}
    </SafeAreaView>
  );
}

/** Mounted each time it opens, so it starts from the price filter currently applied. */
function PriceSheet({ value, onClose, onApply }: { value: ListingFilters; onClose: () => void; onApply: (next: Pick<ListingFilters, "minPrice" | "maxPrice">) => void }) {
  const [min, setMin] = useState(() => (value.minPrice ? groupDigits(String(value.minPrice / 100)) : ""));
  const [max, setMax] = useState(() => (value.maxPrice ? groupDigits(String(value.maxPrice / 100)) : ""));
  const minKobo = parseNairaInput(min);
  const maxKobo = parseNairaInput(max);
  const invalid = Number.isFinite(minKobo) && Number.isFinite(maxKobo) && minKobo > maxKobo;

  return (
    <Sheet visible onClose={onClose} title="Price (₦)">
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Field label="Min" value={min} onChangeText={(next) => setMin(groupDigits(next))} placeholder="0" keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Max" value={max} onChangeText={(next) => setMax(groupDigits(next))} placeholder="Any" keyboardType="number-pad" error={invalid ? "Must be more than min" : undefined} />
        </View>
      </View>
      <SheetActions
        onReset={() => {
          onApply({ minPrice: undefined, maxPrice: undefined });
          onClose();
        }}
        disabled={invalid}
        onApply={() => {
          onApply({ minPrice: Number.isFinite(minKobo) ? minKobo : undefined, maxPrice: Number.isFinite(maxKobo) ? maxKobo : undefined });
          onClose();
        }}
      />
    </Sheet>
  );
}

function ConditionSheet({ conditions, value, onClose, onApply }: { conditions: { value: string; label: string; hint?: string }[]; value?: string; onClose: () => void; onApply: (condition?: string) => void }) {
  const [selected, setSelected] = useState<string[]>(() => (value ? value.split(",") : []));
  return (
    <Sheet visible onClose={onClose} title="Condition">
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        {conditions.map((condition) => {
          const on = selected.includes(condition.value);
          return <Chip key={condition.value} label={condition.label} selected={on} onPress={() => setSelected((current) => (on ? current.filter((entry) => entry !== condition.value) : [...current, condition.value]))} />;
        })}
      </View>
      <SheetActions
        onReset={() => {
          onApply(undefined);
          onClose();
        }}
        onApply={() => {
          onApply(selected.length ? selected.join(",") : undefined);
          onClose();
        }}
      />
    </Sheet>
  );
}

function SheetActions({ onReset, onApply, disabled }: { onReset: () => void; onApply: () => void; disabled?: boolean }) {
  return (
    <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.md }}>
      <View style={{ flex: 1 }}>
        <Button title="Reset" variant="secondary" onPress={onReset} />
      </View>
      <View style={{ flex: 1 }}>
        <Button title="Show results" disabled={disabled} onPress={onApply} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { gap: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xs },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  location: { flexDirection: "row", alignItems: "center", gap: 6, height: 42, paddingHorizontal: spacing.md + 2, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  search: { flexDirection: "row", alignItems: "center", gap: spacing.sm, height: 50, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.lg, marginHorizontal: spacing.lg },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text, height: "100%" },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  resultBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, paddingTop: spacing.xs },
  link: { color: colors.green, fontFamily: fonts.semibold, fontSize: 13 },
  recent: { padding: spacing.lg, gap: spacing.xs },
  recentRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
});
