import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { errorMessage } from "@/api/client";
import { useMeta, useUpdateProfile, useUploadAvatar } from "@/api/queries";
import { afterSignIn } from "@/auth/after-sign-in";
import { useAuth } from "@/auth/session";
import { Screen, useToast } from "@/components/screen";
import { SetupStep } from "@/components/setup-step";
import { Avatar, Button, Field, Notice, OptionSheet, SelectField, Text } from "@/components/ui";
import { fieldErrors } from "@/lib/validation";
import { colors, fonts, spacing } from "@/theme";

/** Sign-up step 2: how buyers and sellers see you (name, photo and area in Abakaliki). */
export default function SetupProfile() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { user } = useAuth();
  const meta = useMeta();
  const toast = useToast();
  const update = useUpdateProfile();
  const upload = useUploadAvatar();
  const [name, setName] = useState(user?.name ?? "");
  const [areaId, setAreaId] = useState<string | null>(user?.area?.id ?? null);
  const [areaSheet, setAreaSheet] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;
  const area = meta.data?.areas.find((entry) => entry.id === areaId);
  const done = () => afterSignIn(returnTo);

  async function pickAvatar() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert("Permission needed", "Allow access to your photos to choose a profile picture.");
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.9 });
    if (result.canceled || !result.assets[0]) return;
    try {
      const context = ImageManipulator.ImageManipulator.manipulate(result.assets[0].uri);
      context.resize({ width: 600 });
      const saved = await (await context.renderAsync()).saveAsync({ compress: 0.8, format: ImageManipulator.SaveFormat.JPEG });
      await upload.mutateAsync(saved.uri);
      toast("Profile photo added");
    } catch (uploadError) {
      toast(errorMessage(uploadError), "error");
    }
  }

  async function save() {
    if (name.trim().length < 2) return setErrors({ name: "Enter your name" });
    setErrors({});
    setError(null);
    try {
      await update.mutateAsync({ name: name.trim(), areaId });
      toast("You're all set 🎉", "success");
      done();
    } catch (saveError) {
      setErrors(fieldErrors(saveError));
      setError(errorMessage(saveError));
    }
  }

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        <View style={{ gap: spacing.sm, alignItems: "center" }}>
          <Button title="Finish" loading={update.isPending} onPress={() => void save()} />
          <Pressable hitSlop={8} onPress={done}>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.semibold, fontSize: 14 }}>Skip for now</Text>
          </Pressable>
        </View>
      }
    >
      <View style={{ paddingTop: spacing.lg }}>
        <SetupStep step={2} of={2} />
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text variant="hero">Tell people who you are</Text>
        <Text variant="caption">A real name and photo help buyers and sellers trust you. Your area helps people nearby find your items.</Text>
      </View>
      {!user.phoneVerified ? <Notice tone="warning" icon="call-outline" title="Phone not verified yet" body="You can browse, but you'll need to verify your phone before you sell or contact a seller." /> : null}
      {error ? <Notice tone="danger" icon="alert-circle" title={error} /> : null}

      <Pressable accessibilityRole="button" accessibilityLabel="Add a profile photo" onPress={() => void pickAvatar()} style={{ alignSelf: "center", alignItems: "center", gap: spacing.sm }}>
        <View>
          <Avatar name={name || user.name} uri={user.avatarUrl} size={104} />
          <View style={{ position: "absolute", right: 0, bottom: 0, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.green, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.background }}>
            <Ionicons name={upload.isPending ? "hourglass-outline" : "camera"} size={16} color="#fff" />
          </View>
        </View>
        <Text variant="small" color={colors.green} style={{ fontFamily: fonts.semibold }}>
          {upload.isPending ? "Uploading…" : user.avatarUrl ? "Change photo" : "Add a profile photo"}
        </Text>
      </Pressable>

      <Field label="Your name" value={name} onChangeText={setName} maxLength={60} autoCapitalize="words" placeholder="e.g. Chinedu Okafor" error={errors.name} />
      <SelectField label="Your area in Abakaliki" value={area ? `${area.name}, ${area.city}` : null} placeholder="Choose your area" icon="location-outline" onPress={() => setAreaSheet(true)} />
      <OptionSheet
        visible={areaSheet}
        onClose={() => setAreaSheet(false)}
        title="Your area"
        value={areaId ?? undefined}
        options={(meta.data?.areas ?? []).map((entry) => ({ value: entry.id, label: entry.name }))}
        onSelect={setAreaId}
      />
    </Screen>
  );
}
