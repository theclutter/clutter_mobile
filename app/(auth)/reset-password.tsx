import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { errorMessage, post } from "@/api/client";
import { Header, Screen, useToast } from "@/components/screen";
import { Button, Field, Notice, Text } from "@/components/ui";
import { spacing } from "@/theme";
import { passwordProblem } from "@/lib/validation";

export default function ResetPassword() {
  const params = useLocalSearchParams<{ email?: string }>();
  const toast = useToast();
  const [email] = useState(params.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  async function submit() {
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code from your email");
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    setError(null);
    setBusy(true);
    try {
      await post("/auth/reset-password", { email, code, newPassword: password });
      toast("Password changed. Sign in with your new password.");
      router.replace({ pathname: "/(auth)/login" });
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setResending(true);
    try {
      await post("/auth/forgot-password", { email });
      toast("We've sent a new code.", "info");
    } catch (resendError) {
      setError(errorMessage(resendError));
    } finally {
      setResending(false);
    }
  }

  return (
    <Screen scroll>
      <Header back />
      <View style={{ gap: spacing.xs }}>
        <Text variant="hero">Check your email</Text>
        <Text variant="caption">If an account exists for {email || "that email"}, we&apos;ve sent a 6-digit code. It expires in 10 minutes.</Text>
      </View>
      {error ? <Notice tone="danger" icon="alert-circle" title={error} /> : null}
      <Field label="6-digit code" icon="keypad-outline" value={code} onChangeText={(text) => setCode(text.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" placeholder="123456" maxLength={6} />
      <Field label="New password" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" placeholder="At least 8 characters" hint="Use 8+ characters with a letter and a number." />
      <Button title="Set new password" loading={busy} onPress={() => void submit()} />
      <Button title="Send a new code" variant="ghost" loading={resending} onPress={() => void resend()} />
    </Screen>
  );
}
