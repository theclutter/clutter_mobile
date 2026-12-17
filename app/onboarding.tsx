import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View, type ListViewToken } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Button, Text, type IconName } from "@/components/ui";
import { setOnboarded } from "@/lib/storage";
import { colors, fonts, radius, spacing } from "@/theme";

/** The four onboarding slides from the Figma file. */
const SLIDES: { title: string; highlight: string; body: string; icon: IconName; accent: IconName[] }[] = [
  {
    title: "Used items,",
    highlight: "near you!",
    body: "Discover pre-loved phones, furniture, fashion and more from people around Abakaliki.",
    icon: "location",
    accent: ["phone-portrait-outline", "bed-outline", "shirt-outline"],
  },
  {
    title: "Only listings that are",
    highlight: "still available",
    body: "Every item is confirmed by its seller at least once a week. Anything older disappears automatically.",
    icon: "shield-checkmark",
    accent: ["time-outline", "checkmark-done", "refresh"],
  },
  {
    title: "Sell what you",
    highlight: "don't need",
    body: "Snap a few photos, set your price and you're live in under a minute. Free, always.",
    icon: "camera",
    accent: ["pricetag-outline", "images-outline", "flash-outline"],
  },
  {
    title: "Chat, inspect,",
    highlight: "then pay",
    body: "Message the seller on WhatsApp or call, meet somewhere public, check the item, then pay. No surprises.",
    icon: "logo-whatsapp",
    accent: ["call-outline", "people-outline", "cash-outline"],
  },
];

export default function Onboarding() {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;

  const onViewable = useCallback(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    if (viewableItems[0]?.index != null) setIndex(viewableItems[0].index);
  }, []);

  async function finish(to: "/welcome" | "/(tabs)") {
    await setOnboarded();
    router.replace(to);
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <StatusBar style="light" />
      <View style={styles.top}>
        <Image source={require("../assets/images/wordmark-on-dark.png")} style={{ width: 132, height: 30 }} contentFit="contain" />
        {!last ? (
          <Pressable hitSlop={12} onPress={() => void finish("/welcome")} accessibilityRole="button">
            <Text style={{ color: colors.mint, fontFamily: fonts.semibold }}>Skip</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        ref={list}
        data={SLIDES}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.highlight}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        renderItem={({ item }) => (
          <View style={{ width, paddingHorizontal: spacing.xxl, justifyContent: "center", flex: 1 }}>
            <View style={styles.art}>
              <View style={styles.ring}>
                <View style={styles.core}>
                  <Ionicons name={item.icon} size={64} color={colors.forest} />
                </View>
              </View>
              {item.accent.map((icon, accentIndex) => (
                <View key={icon} style={[styles.accent, ACCENT_POSITIONS[accentIndex]]}>
                  <Ionicons name={icon} size={22} color={colors.lime} />
                </View>
              ))}
            </View>
            <Text style={styles.title}>
              {item.title} <Text style={[styles.title, { color: colors.lime }]}>{item.highlight}</Text>
            </Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        )}
      />

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((slide, dot) => (
            <View key={slide.highlight} style={[styles.dot, dot === index && styles.dotActive]} />
          ))}
        </View>
        {last ? (
          <View style={{ gap: spacing.sm }}>
            <Button title="Get started" variant="primary" iconRight="arrow-forward" onPress={() => void finish("/welcome")} />
            <Button title="Just browse for now" variant="ghost" style={{ backgroundColor: "transparent" }} onPress={() => void finish("/(tabs)")} />
          </View>
        ) : (
          <Button title="Next" iconRight="arrow-forward" onPress={() => list.current?.scrollToIndex({ index: index + 1 })} />
        )}
      </View>
    </SafeAreaView>
  );
}

const ACCENT_POSITIONS = [
  { top: 6, left: 18 },
  { top: 40, right: 8 },
  { bottom: 12, left: 46 },
] as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.forest },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.xxl, paddingTop: spacing.md },
  art: { height: 280, alignItems: "center", justifyContent: "center", marginBottom: spacing.xxxl },
  ring: { width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(144,255,94,0.12)", alignItems: "center", justifyContent: "center" },
  core: { width: 150, height: 150, borderRadius: 75, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" },
  accent: { position: "absolute", width: 52, height: 52, borderRadius: radius.lg, backgroundColor: "rgba(245,250,246,0.08)", borderWidth: 1, borderColor: "rgba(144,255,94,0.3)", alignItems: "center", justifyContent: "center" },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, color: colors.onDark },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.mint, marginTop: spacing.md, opacity: 0.9 },
  bottom: { paddingHorizontal: spacing.xxl, paddingBottom: spacing.lg, gap: spacing.xl },
  dots: { flexDirection: "row", gap: 6, justifyContent: "center" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "rgba(218,251,205,0.3)" },
  dotActive: { width: 26, backgroundColor: colors.lime },
});
