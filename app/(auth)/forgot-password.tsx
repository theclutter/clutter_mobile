import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { errorMessage, post } from "@/api/client";
import { Header, Screen } from "@/components/screen";
import { Button, Field, Notice, Text } from "@/components/ui";
import { spacing } from "@/theme";

export default function ForgotPassword() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter the email you signed up with");
    setError(null);
    setBusy(true);
    try {
      await post("/auth/forgot-password", { email: email.trim().toLowerCase() });
      router.replace({ pathname: "/(auth)/reset-password", params: { email: email.trim().toLowerCase() } });
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen scroll>
      <Header back />
      <View style={{ gap: spacing.xs }}>
        <Text variant="hero">Forgot password?</Text>
        <Text variant="caption">Enter your email and we&apos;ll send you a 6-digit code to set a new password.</Text>
      </View>
      {error ? <Notice tone="danger" icon="alert-circle" title={error} /> : null}
      <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" onSubmitEditing={() => void submit()} />
      <Button title="Send code" loading={busy} onPress={() => void submit()} />
    </Screen>
  );
}
