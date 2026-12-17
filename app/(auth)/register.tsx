import { useState } from "react";
import { Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { errorMessage, post } from "@/api/client";
import { fieldErrors, isEmail, passwordProblem } from "@/lib/validation";
import { useAuth } from "@/auth/session";
import { SocialButtons } from "@/auth/social";
import { afterSignIn } from "@/auth/after-sign-in";
import { Header, Screen } from "@/components/screen";
import { Button, Field, Notice, Text } from "@/components/ui";
import { colors, fonts, spacing } from "@/theme";
import type { SignInResult } from "@/types";

export default function Register() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { signIn } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const next: Record<string, string | undefined> = {};
    if (name.trim().length < 2) next.name = "Enter your name";
    if (!isEmail(email)) next.email = "Enter a valid email address";
    next.password = passwordProblem(password) ?? undefined;
    setErrors(next);
    setFormError(null);
    if (Object.values(next).some(Boolean)) return;
    setBusy(true);
    try {
      const result = await post<SignInResult>("/auth/register", { name: name.trim(), email: email.trim().toLowerCase(), password });
      await signIn(result);
      // New accounts go through the two-step setup: phone OTP, then name, photo and area.
      router.replace({ pathname: "/setup/phone", params: returnTo ? { returnTo } : {} });
    } catch (error) {
      const fields = fieldErrors(error);
      if (Object.keys(fields).length) setErrors(fields);
      else setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen scroll>
      <Header back />
      <View style={{ gap: spacing.xs }}>
        <Text variant="hero">Create your account</Text>
        <Text variant="caption">Free to join. Start buying and selling around Abakaliki.</Text>
      </View>
      {formError ? <Notice tone="danger" icon="alert-circle" title={formError} /> : null}
      <Field label="Full name" icon="person-outline" value={name} onChangeText={setName} placeholder="e.g. Chiamaka Nwosu" autoCapitalize="words" autoComplete="name" textContentType="name" error={errors.name} />
      <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" error={errors.email} />
      <Field
        label="Create a password"
        icon="lock-closed-outline"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.password}
        hint="Use 8+ characters with a letter and a number."
        onSubmitEditing={() => void submit()}
      />
      <Button title="Create account" loading={busy} onPress={() => void submit()} />
      <SocialButtons onSignedIn={() => afterSignIn(returnTo)} onError={setFormError} />
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 4, marginTop: spacing.md }}>
        <Text variant="caption">Already have an account?</Text>
        <Pressable onPress={() => router.replace({ pathname: "/(auth)/login", params: returnTo ? { returnTo } : {} })}>
          <Text style={{ color: colors.green, fontFamily: fonts.semibold, fontSize: 13 }}>Log in</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
