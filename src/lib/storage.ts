import AsyncStorage from "@react-native-async-storage/async-storage";

/** Small, non-secret preferences. Tokens live in SecureStore (see api/client). */
const KEYS = { onboarded: "tc_onboarded", recentSearches: "tc_recent_searches" } as const;

export const hasOnboarded = async () => (await AsyncStorage.getItem(KEYS.onboarded)) === "1";
export const setOnboarded = () => AsyncStorage.setItem(KEYS.onboarded, "1");

export async function getRecentSearches(): Promise<string[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEYS.recentSearches)) ?? "[]");
  } catch {
    return [];
  }
}

export async function addRecentSearch(query: string) {
  const term = query.trim();
  if (!term) return;
  const recent = (await getRecentSearches()).filter((entry) => entry.toLowerCase() !== term.toLowerCase());
  await AsyncStorage.setItem(KEYS.recentSearches, JSON.stringify([term, ...recent].slice(0, 8)));
}

export const clearRecentSearches = () => AsyncStorage.removeItem(KEYS.recentSearches);
