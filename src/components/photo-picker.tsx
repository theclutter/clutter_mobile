import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { uploadListingPhoto } from "@/api/queries";
import { errorMessage } from "@/api/client";
import { colors, radius, spacing } from "@/theme";
import type { ListingImage } from "@/types";
import { Text } from "./ui";

type Pending = { key: string; uri: string };

/** Shrinks a photo to at most 1600px wide JPEG before upload: faster on mobile data. */
async function compress(uri: string) {
  const context = ImageManipulator.ImageManipulator.manipulate(uri);
  context.resize({ width: 1600 });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ compress: 0.78, format: ImageManipulator.SaveFormat.JPEG });
  return result.uri;
}

/**
 * Up to `max` photos. Each one uploads as soon as it is picked, so publishing is instant; the first
 * photo is the cover, and tapping a photo makes it the cover or removes it.
 */
export function PhotoPicker({ value, onChange, max = 5, error }: { value: ListingImage[]; onChange: (images: ListingImage[]) => void; max?: number; error?: string | null }) {
  const [pending, setPending] = useState<Pending[]>([]);
  const remaining = max - value.length - pending.length;

  async function add(source: "camera" | "library") {
    const permission = source === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", `Allow theclutter to use your ${source === "camera" ? "camera" : "photos"} in Settings to add pictures.`);
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.9, allowsMultipleSelection: source === "library", selectionLimit: remaining };
    const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled) return;
    const picked = result.assets.slice(0, remaining).map((asset, index) => ({ key: `${Date.now()}-${index}`, uri: asset.uri }));
    setPending((current) => [...current, ...picked]);
    let images = value;
    for (const item of picked) {
      try {
        const uploaded = await uploadListingPhoto(await compress(item.uri));
        images = [...images, uploaded];
        onChange(images);
      } catch (uploadError) {
        Alert.alert("Photo not uploaded", errorMessage(uploadError));
      } finally {
        setPending((current) => current.filter((entry) => entry.key !== item.key));
      }
    }
  }

  function choose() {
    if (remaining <= 0) return;
    Alert.alert("Add photos", "Clear photos in good light sell faster.", [
      { text: "Take a photo", onPress: () => void add("camera") },
      { text: "Choose from gallery", onPress: () => void add("library") },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  function manage(index: number) {
    Alert.alert("Photo", undefined, [
      ...(index > 0 ? [{ text: "Make cover photo", onPress: () => onChange([value[index]!, ...value.filter((_, i) => i !== index)]) }] : []),
      { text: "Remove", style: "destructive" as const, onPress: () => onChange(value.filter((_, i) => i !== index)) },
      { text: "Cancel", style: "cancel" as const },
    ]);
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text variant="subheading">Photos (up to {max})</Text>
        <Text variant="small">
          {value.length}/{max}
        </Text>
      </View>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        {remaining > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Add photos" onPress={choose} style={[styles.tile, styles.add, error ? { borderColor: colors.danger } : null]}>
            <Ionicons name="add" size={28} color={colors.green} />
          </Pressable>
        ) : null}
        {value.map((image, index) => (
          <Pressable key={image.publicId} onPress={() => manage(index)} style={styles.tile}>
            <Image source={{ uri: image.url }} style={StyleSheet.absoluteFill} contentFit="cover" />
            {index === 0 ? (
              <View style={styles.cover}>
                <Text variant="small" color={colors.lime} style={{ fontSize: 10 }}>
                  COVER
                </Text>
              </View>
            ) : null}
          </Pressable>
        ))}
        {pending.map((item) => (
          <View key={item.key} style={styles.tile}>
            <Image source={{ uri: item.uri }} style={[StyleSheet.absoluteFill, { opacity: 0.45 }]} contentFit="cover" />
            <ActivityIndicator color={colors.forest} />
          </View>
        ))}
        {Array.from({ length: Math.max(0, remaining - 1) }, (_, index) => (
          <Pressable key={`empty-${index}`} accessibilityElementsHidden importantForAccessibility="no" onPress={choose} style={[styles.tile, styles.empty]} />
        ))}
      </View>
      {error ? (
        <Text variant="small" color={colors.danger}>
          {error}
        </Text>
      ) : (
        <Text variant="small">Tap a photo to make it the cover or remove it.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, aspectRatio: 1, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  add: { borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.green, backgroundColor: colors.mint },
  empty: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  cover: { position: "absolute", left: 4, bottom: 4, backgroundColor: colors.forest, borderRadius: 5, paddingHorizontal: 4, paddingVertical: 1 },
});
