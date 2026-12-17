import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { errorMessage } from "@/api/client";
import { useMeta, useNotificationPrefs } from "@/api/queries";
import { deleteAccount, useAuth } from "@/auth/session";
import { Header, Screen, useToast } from "@/components/screen";
import { Button, Card, Divider, Field, ListItem, Notice, Sheet, Text, Toggle } from "@/components/ui";
import { colors, spacing } from "@/theme";

export default function Settings() {
  const { user, forget } = useAuth();
  const meta = useMeta();
  const prefs = useNotificationPrefs();
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);

  if (!user) return null;
  const options = (meta.data?.notificationPreferences ?? []).filter((pref) => pref.key !== "adminAlerts" || user.role === "admin");

  return (
    <Screen scroll>
      <Header title="Settings" />
      <Text variant="overline">Notifications</Text>
      <Card style={{ gap: spacing.xs }}>
        {options.map((pref, index) => (
          <View key={pref.key}>
            {index ? <Divider style={{ marginVertical: spacing.xs }} /> : null}
            <Toggle
              label={pref.label}
              hint={pref.hint}
              value={user.notificationPrefs[pref.key] !== false}
              onChange={(value) => prefs.mutate({ [pref.key]: value }, { onError: (error) => toast(errorMessage(error), "error") })}
            />
          </View>
        ))}
      </Card>

      <Text variant="overline">Security</Text>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        <ListItem icon="key-outline" title={user.hasPassword ? "Change password" : "Set a password"} subtitle={user.hasPassword ? "Signs out your other devices" : `You sign in with ${user.providers.join(" & ")}`} onPress={() => router.push("/change-password")} />
        <Divider />
        <ListItem icon="call-outline" title="Phone number" subtitle={user.phoneVerified ? `${user.phone} · verified` : "Not verified"} onPress={() => router.push("/verify-phone")} />
      </Card>

      <Text variant="overline">Account</Text>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        <ListItem icon="trash-outline" title="Delete account" subtitle="Removes your profile and listings" danger onPress={() => setDeleting(true)} />
      </Card>

      <DeleteAccountSheet
        visible={deleting}
        needsPassword={user.hasPassword}
        onClose={() => setDeleting(false)}
        onDeleted={async () => {
          setDeleting(false);
          await forget();
          toast("Your account has been deleted", "info");
          router.dismissTo("/(tabs)");
        }}
      />
    </Screen>
  );
}

function DeleteAccountSheet({ visible, needsPassword, onClose, onDeleted }: { visible: boolean; needsPassword: boolean; onClose: () => void; onDeleted: () => void }) {
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount({ confirm: "DELETE", ...(needsPassword ? { password } : {}) });
      onDeleted();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Delete your account?">
      <Notice tone="danger" icon="warning-outline" title="This can't be undone" body="Your profile, listings and saved items will be removed and you'll be signed out everywhere." />
      {error ? <Text color={colors.danger}>{error}</Text> : null}
      {needsPassword ? <Field label="Your password" value={password} onChangeText={setPassword} secureTextEntry /> : null}
      <Field label='Type "DELETE" to confirm' value={typed} onChangeText={setTyped} autoCapitalize="characters" />
      <Button title="Delete my account" variant="danger" loading={busy} disabled={typed !== "DELETE" || (needsPassword && !password)} onPress={() => void submit()} />
    </Sheet>
  );
}
