import { useState } from "react";
import { Pressable, View } from "react-native";
import { Link, router, useLocalSearchParams } from "expo-router";
import { errorMessage, post } from "@/api/client";
import { isEmail } from "@/lib/validation";
import { useAuth } from "@/auth/session";
import { SocialButtons } from "@/auth/social";
import { afterSignIn } from "@/auth/after-sign-in";
import { Header, Screen } from "@/components/screen";
import { Button, Field, Notice, Text } from "@/components/ui";
import { colors, fonts, spacing } from "@/theme";
import type { SignInResult } from "@/types";

export default function Login() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const next: Record<string, string> = {};
    if (!isEmail(email)) next.email = "Enter a valid email address";
    if (!password) next.password = "Enter your password";
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const result = await post<SignInResult>("/auth/login", { email: email.trim().toLowerCase(), password });
      await signIn(result);
      afterSignIn(returnTo);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen scroll>
      <Header back />
      <View style={{ gap: spacing.xs }}>
        <Text variant="hero">Welcome back</Text>
        <Text variant="caption">Sign in to sell, save items and contact sellers.</Text>
      </View>
      {formError ? <Notice tone="danger" icon="alert-circle" title={formError} /> : null}
      <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" error={errors.email} returnKeyType="next" />
      <Field label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} placeholder="Your password" secureTextEntry autoComplete="current-password" textContentType="password" error={errors.password} returnKeyType="go" onSubmitEditing={() => void submit()} />
      <Link href={{ pathname: "/(auth)/forgot-password", params: email ? { email } : {} }} asChild>
        <Pressable hitSlop={8} style={{ alignSelf: "flex-end" }}>
          <Text style={{ color: colors.green, fontFamily: fonts.semibold }}>Forgot password?</Text>
        </Pressable>
      </Link>
      <Button title="Sign in" loading={busy} onPress={() => void submit()} />
      <SocialButtons onSignedIn={() => afterSignIn(returnTo)} onError={setFormError} />
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 4, marginTop: spacing.md }}>
        <Text variant="caption">Don&apos;t have an account?</Text>
        <Pressable onPress={() => router.replace({ pathname: "/(auth)/register", params: returnTo ? { returnTo } : {} })}>
          <Text style={{ color: colors.green, fontFamily: fonts.semibold, fontSize: 13 }}>Create one</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
