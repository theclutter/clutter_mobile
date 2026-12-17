import { useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from "react-native";
import { colors, fonts, radius, spacing } from "@/theme";
import { Text } from "./ui";

/**
 * Six boxes for a one-time code (Figma "Sign up and OTP"). One hidden input does the typing, so
 * paste and SMS autofill work on both platforms.
 */
export function OtpInput({ value, onChange, length = 6, error, autoFocus }: { value: string; onChange: (value: string) => void; length?: number; error?: boolean; autoFocus?: boolean }) {
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable accessibilityLabel={`${length}-digit code`} onPress={() => input.current?.focus()} style={styles.row}>
      {Array.from({ length }, (_, index) => {
        const digit = value[index] ?? "";
        const active = focused && (index === value.length || (index === length - 1 && value.length === length));
        return (
          <View key={index} style={[styles.box, digit ? styles.filled : null, active ? styles.active : null, error ? styles.error : null]}>
            <Text style={styles.digit}>{digit}</Text>
          </View>
        );
      })}
      <TextInput
        ref={input}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, "").slice(0, length))}
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        maxLength={length}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        caretHidden
        style={styles.hidden}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  box: { flex: 1, aspectRatio: 0.86, maxHeight: 58, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  filled: { borderColor: colors.borderStrong },
  active: { borderColor: colors.green, borderWidth: 2 },
  error: { borderColor: colors.danger },
  digit: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  hidden: { position: "absolute", opacity: 0, width: 1, height: 1 },
});
