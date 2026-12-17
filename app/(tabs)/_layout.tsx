import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts, shadow } from "@/theme";

type TabIcon = { active: keyof typeof Ionicons.glyphMap; idle: keyof typeof Ionicons.glyphMap };
const ICONS: Record<string, TabIcon> = {
  index: { active: "search", idle: "search-outline" },
  "my-listings": { active: "pricetags", idle: "pricetags-outline" },
  saved: { active: "heart", idle: "heart-outline" },
  profile: { active: "person-circle", idle: "person-circle-outline" },
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: Platform.OS === "ios" ? 88 : 66, paddingTop: 6, paddingBottom: Platform.OS === "ios" ? 28 : 10 },
        tabBarIcon: ({ focused, color }) => {
          const tint = typeof color === "string" ? color : colors.textSubtle;
          const icon = ICONS[route.name];
          return icon ? <Ionicons name={focused ? icon.active : icon.idle} size={24} color={tint} /> : null;
        },
      })}
    >
      <Tabs.Screen name="index" options={{ title: "Browse" }} />
      <Tabs.Screen name="saved" options={{ title: "Saved" }} />
      <Tabs.Screen
        name="sell"
        options={{
          title: "Sell",
          tabBarAccessibilityLabel: "Sell an item",
          tabBarButton: ({ onPress, accessibilityState }) => (
            <Pressable accessibilityRole="button" accessibilityLabel="Sell an item" accessibilityState={accessibilityState} onPress={onPress} style={styles.sellWrap}>
              <View style={styles.sell}>
                <Ionicons name="add" size={30} color={colors.lime} />
              </View>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen name="my-listings" options={{ title: "My listings" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  sellWrap: { flex: 1, alignItems: "center", justifyContent: "flex-start" },
  sell: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center", marginTop: -20, borderWidth: 4, borderColor: colors.background, ...shadow },
});
