import { useState } from "react";
import { router } from "expo-router";
import { errorMessage } from "@/api/client";
import { useChangePassword } from "@/api/queries";
import { useAuth } from "@/auth/session";
import { Header, Screen, useToast } from "@/components/screen";
import { Button, Field, Notice, Text } from "@/components/ui";
import { passwordProblem } from "@/lib/validation";

export default function ChangePassword() {
  const { user } = useAuth();
  const toast = useToast();
  const change = useChangePassword();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const hasPassword = user?.hasPassword ?? true;

  async function submit() {
    if (hasPassword && !current) return setError("Enter your current password");
    const problem = passwordProblem(next);
    if (problem) return setError(problem);
    if (next !== confirm) return setError("The new passwords don't match");
    setError(null);
    try {
      await change.mutateAsync({ ...(hasPassword ? { currentPassword: current } : {}), newPassword: next });
      toast(hasPassword ? "Password changed. Other devices were signed out." : "Password set");
      router.back();
    } catch (changeError) {
      setError(errorMessage(changeError));
    }
  }

  return (
    <Screen scroll footer={<Button title={hasPassword ? "Change password" : "Set password"} loading={change.isPending} onPress={() => void submit()} />}>
      <Header title={hasPassword ? "Change password" : "Set a password"} />
      {!hasPassword ? <Text variant="caption">Add a password so you can also sign in with your email.</Text> : null}
      {error ? <Notice tone="danger" icon="alert-circle" title={error} /> : null}
      {hasPassword ? <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" /> : null}
      <Field label="New password" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" hint="Use 8+ characters with a letter and a number." />
      <Field label="Confirm new password" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" />
    </Screen>
  );
}
