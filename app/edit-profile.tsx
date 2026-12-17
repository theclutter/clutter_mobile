import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { errorMessage } from "@/api/client";
import { useMeta, useRemoveAvatar, useUpdateProfile, useUploadAvatar } from "@/api/queries";
import { useAuth } from "@/auth/session";
import { Header, Screen, useToast } from "@/components/screen";
import { Avatar, Button, Field, Notice, OptionSheet, SelectField, Text } from "@/components/ui";
import { fieldErrors } from "@/lib/validation";
import { colors, spacing } from "@/theme";

export default function EditProfile() {
  const { user } = useAuth();
  const meta = useMeta();
  const toast = useToast();
  const update = useUpdateProfile();
  const upload = useUploadAvatar();
  const removeAvatar = useRemoveAvatar();
  const [name, setName] = useState(user?.name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [areaId, setAreaId] = useState<string | null>(user?.area?.id ?? null);
  const [areaSheet, setAreaSheet] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;
  const area = meta.data?.areas.find((entry) => entry.id === areaId);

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
      toast("Profile photo updated");
    } catch (uploadError) {
      toast(errorMessage(uploadError), "error");
    }
  }

  function avatarOptions() {
    if (!user?.avatarUrl) return void pickAvatar();
    Alert.alert("Profile photo", undefined, [
      { text: "Choose a new photo", onPress: () => void pickAvatar() },
      { text: "Remove photo", style: "destructive", onPress: () => removeAvatar.mutate(undefined, { onError: (removeError) => toast(errorMessage(removeError), "error") }) },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  async function save() {
    if (name.trim().length < 2) return setErrors({ name: "Enter your name" });
    setErrors({});
    setError(null);
    try {
      await update.mutateAsync({ name: name.trim(), bio: bio.trim(), areaId });
      toast("Profile saved");
      router.back();
    } catch (saveError) {
      setErrors(fieldErrors(saveError));
      setError(errorMessage(saveError));
    }
  }

  return (
    <Screen scroll footer={<Button title="Save" loading={update.isPending} onPress={() => void save()} />}>
      <Header title="Edit profile" />
      <Pressable onPress={avatarOptions} style={{ alignSelf: "center", alignItems: "center", gap: spacing.sm }}>
        <View>
          <Avatar name={name || user.name} uri={user.avatarUrl} size={96} />
          <View style={{ position: "absolute", right: 0, bottom: 0, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.green, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.background }}>
            <Ionicons name={upload.isPending ? "hourglass-outline" : "camera"} size={15} color="#fff" />
          </View>
        </View>
        <Text variant="small" color={colors.green}>
          {upload.isPending ? "Uploading…" : "Change photo"}
        </Text>
      </Pressable>
      {error ? <Notice tone="danger" icon="alert-circle" title={error} /> : null}
      <Field label="Name" value={name} onChangeText={setName} maxLength={60} autoCapitalize="words" error={errors.name} />
      <Field label="Email" value={user.email} editable={false} hint="Contact support to change your email." />
      <SelectField label="Your area" value={area ? `${area.name}, ${area.city}` : null} placeholder="Choose your area" icon="location-outline" onPress={() => setAreaSheet(true)} />
      <Field label="About you (optional)" value={bio} onChangeText={setBio} multiline maxLength={280} placeholder="e.g. Student at EBSU, selling things I no longer need." hint={`${bio.length}/280 · Shown on your public profile`} error={errors.bio} />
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
