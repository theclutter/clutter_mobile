import { useEffect, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { errorMessage } from "@/api/client";
import { useRequestPhoneCode, useVerifyPhone } from "@/api/queries";
import { useAuth } from "@/auth/session";
import { colors, fonts, spacing } from "@/theme";
import { OtpInput } from "./otp-input";
import { Button, Field, Notice, Text } from "./ui";

const RESEND_SECONDS = 30;

/** Nigerian number -> +234XXXXXXXXXX, or null. Accepts 080…, 80…, 234… and +234…. */
export function normalisePhone(input: string) {
  const digits = input.replace(/\D/g, "");
  const local = digits.startsWith("234") ? digits.slice(3) : digits.startsWith("0") ? digits.slice(1) : digits;
  return /^[789][01]\d{8}$/.test(local) ? `+234${local}` : null;
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * Phone number, then the 6-digit code (Figma "Sign up and OTP"). Used by the sign-up setup and by
 * "Verify your phone" when someone tries to sell or contact a seller.
 */
export function PhoneVerify({ onVerified, submitLabel = "Verify and continue" }: { onVerified: () => void; submitLabel?: string }) {
  const { user } = useAuth();
  const request = useRequestPhoneCode();
  const verify = useVerifyPhone();
  const [phone, setPhone] = useState(user?.phone?.replace(/^\+234/, "0") ?? "");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [byEmail, setByEmail] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function send() {
    const normalised = normalisePhone(phone);
    if (!normalised) return setError("Enter a valid Nigerian mobile number, e.g. 0803 123 4567");
    setError(null);
    try {
      const result = await request.mutateAsync(normalised);
      setSentTo(result.sentTo);
      setByEmail(result.channel === "email");
      // While SMS is unavailable the code goes to the account's email, so say where to look.
      if (result.channel === "email") {
        Alert.alert("Check your email", `We sent a 6-digit verification code to ${result.sentTo}. It can take a minute to arrive. If you can't find it, check your spam or promotions folder.`, [{ text: "Enter code" }]);
      }
      setDevCode(result.devCode ?? null);
      setCode("");
      setCooldown(RESEND_SECONDS);
    } catch (sendError) {
      setError(errorMessage(sendError));
    }
  }

  async function confirm() {
    const normalised = normalisePhone(phone);
    if (!normalised || !/^\d{6}$/.test(code)) return setError("Enter the 6-digit code we sent you");
    setError(null);
    try {
      await verify.mutateAsync({ phone: normalised, code });
      onVerified();
    } catch (verifyError) {
      setError(errorMessage(verifyError));
    }
  }

  return (
    <View style={{ gap: spacing.lg }}>
      {error ? <Notice tone="danger" icon="alert-circle" title={error} /> : null}

      <Field
        label="Phone number"
        icon="call-outline"
        value={phone}
        onChangeText={setPhone}
        placeholder="0803 123 4567"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        editable={!sentTo}
        right={
          sentTo ? (
            <Pressable
              hitSlop={8}
              onPress={() => {
                setSentTo(null);
                setCode("");
                setDevCode(null);
              }}
            >
              <Text style={{ color: colors.green, fontFamily: fonts.semibold, fontSize: 13 }}>Change</Text>
            </Pressable>
          ) : undefined
        }
      />

      {sentTo ? (
        <>
          <View style={{ gap: spacing.sm }}>
            <Text variant="subheading">Enter the 6-digit code</Text>
            <Text variant="caption">{byEmail ? `Emailed to ${sentTo}. Check your spam folder if you can't see it. It expires in 10 minutes.` : `Sent to ${sentTo}. It expires in 10 minutes.`}</Text>
          </View>
          <OtpInput value={code} onChange={setCode} autoFocus error={Boolean(error)} />
          <View style={{ flexDirection: "row", justifyContent: "center" }}>
            {cooldown > 0 ? (
              <Text variant="caption">Resend code in {clock(cooldown)}</Text>
            ) : (
              <Pressable hitSlop={8} disabled={request.isPending} onPress={() => void send()}>
                <Text style={{ color: colors.green, fontFamily: fonts.semibold, fontSize: 14 }}>{request.isPending ? "Sending…" : "Resend code"}</Text>
              </Pressable>
            )}
          </View>
          {devCode ? <Notice tone="warning" icon="bug-outline" title={`Development code: ${devCode}`} body="Shown only while SMS is in console mode on a non-production server." /> : null}
          <Button title={submitLabel} loading={verify.isPending} disabled={code.length !== 6} onPress={() => void confirm()} />
        </>
      ) : (
        <Button title="Send OTP code" loading={request.isPending} onPress={() => void send()} />
      )}
    </View>
  );
}
