import { forwardRef, useState, type ComponentProps, type ReactNode } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, radius, shadow, spacing, tones, type as typeScale, type Tone } from "@/theme";
import { initials } from "@/lib/format";

export type IconName = ComponentProps<typeof Ionicons>["name"];

/* ---------- Text ---------- */

type Variant = keyof typeof typeScale;

export function Text({
  variant = "body",
  color,
  align,
  style,
  ...props
}: ComponentProps<typeof RNText> & { variant?: Variant; color?: string; align?: TextStyle["textAlign"] }) {
  return <RNText {...props} style={[typeScale[variant], color ? { color } : null, align ? { textAlign: align } : null, style]} />;
}

/* ---------- Button ---------- */

type ButtonVariant = "primary" | "dark" | "secondary" | "ghost" | "danger" | "dangerText" | "whatsapp";

const buttonStyles: Record<ButtonVariant, { bg: string; fg: string; border?: string; pressed: string }> = {
  primary: { bg: colors.green, fg: colors.onPrimary, pressed: colors.greenPressed },
  dark: { bg: colors.forest, fg: colors.lime, pressed: "#0B2B1D" },
  secondary: { bg: colors.surface, fg: colors.forest, border: colors.borderStrong, pressed: colors.surfaceMuted },
  ghost: { bg: "transparent", fg: colors.green, pressed: colors.mint },
  danger: { bg: colors.dangerSoft, fg: colors.danger, pressed: "#F9D2CD" },
  dangerText: { bg: "transparent", fg: colors.danger, pressed: colors.dangerSoft },
  whatsapp: { bg: colors.whatsapp, fg: "#06361A", pressed: "#1EBE5A" },
};

export function Button({
  title,
  onPress,
  variant = "primary",
  icon,
  iconRight,
  loading,
  disabled,
  size = "lg",
  style,
  full = true,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  style?: StyleProp<ViewStyle>;
  full?: boolean;
}) {
  const palette = buttonStyles[variant];
  const height = size === "lg" ? 54 : size === "md" ? 46 : 36;
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(inactive), busy: Boolean(loading) }}
      disabled={inactive}
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.button,
        {
          height,
          backgroundColor: pressed ? palette.pressed : palette.bg,
          borderColor: palette.border ?? "transparent",
          borderWidth: palette.border ? 1 : 0,
          paddingHorizontal: size === "sm" ? spacing.md : spacing.xl,
          alignSelf: full ? "stretch" : "flex-start",
          opacity: disabled && !loading ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={size === "sm" ? 16 : 19} color={palette.fg} /> : null}
          <RNText style={[styles.buttonText, { color: palette.fg, fontSize: size === "sm" ? 13 : 16 }]}>{title}</RNText>
          {iconRight ? <Ionicons name={iconRight} size={size === "sm" ? 16 : 19} color={palette.fg} /> : null}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  color = colors.forest,
  background = colors.surface,
  size = 42,
  badge,
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
  color?: string;
  background?: string;
  size?: number;
  badge?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { width: size, height: size, backgroundColor: background, opacity: pressed ? 0.7 : 1 }]}
    >
      <Ionicons name={icon} size={size * 0.5} color={color} />
      {badge ? (
        <View style={styles.badgeDot}>
          <RNText style={styles.badgeDotText}>{badge > 9 ? "9+" : badge}</RNText>
        </View>
      ) : null}
    </Pressable>
  );
}

/* ---------- Inputs ---------- */

type FieldProps = TextInputProps & { label?: string; error?: string | null; hint?: string; icon?: IconName; right?: ReactNode };

export const Field = forwardRef<TextInputInstance, FieldProps>(function Field({ label, error, hint, icon, right, secureTextEntry, style, multiline, ...props }, ref) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  return (
    <View style={{ gap: spacing.xs + 2 }}>
      {label ? <Text variant="subheading">{label}</Text> : null}
      <View
        style={[
          styles.field,
          multiline && { minHeight: 120, alignItems: "flex-start", paddingVertical: spacing.md },
          focused && { borderColor: colors.green, backgroundColor: colors.surface },
          error ? { borderColor: colors.danger } : null,
        ]}
      >
        {icon ? <Ionicons name={icon} size={19} color={colors.textSubtle} /> : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textSubtle}
          secureTextEntry={hidden}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.fieldInput, multiline && { minHeight: 96 }, style]}
          {...props}
        />
        {secureTextEntry ? (
          <Pressable accessibilityLabel={hidden ? "Show password" : "Hide password"} hitSlop={10} onPress={() => setHidden((value) => !value)}>
            <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
        {right}
      </View>
      {error ? (
        <Text variant="small" color={colors.danger}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="small">{hint}</Text>
      ) : null}
    </View>
  );
});

/** A field-looking button that opens a picker. */
export function SelectField({ label, value, placeholder, onPress, error, icon }: { label?: string; value?: string | null; placeholder: string; onPress: () => void; error?: string | null; icon?: IconName }) {
  return (
    <View style={{ gap: spacing.xs + 2 }}>
      {label ? <Text variant="subheading">{label}</Text> : null}
      <Pressable accessibilityRole="button" onPress={onPress} style={[styles.field, error ? { borderColor: colors.danger } : null]}>
        {icon ? <Ionicons name={icon} size={19} color={colors.textSubtle} /> : null}
        <Text style={{ flex: 1 }} color={value ? colors.text : colors.textSubtle} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>
      {error ? (
        <Text variant="small" color={colors.danger}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Toggle({ value, onChange, label, hint, disabled }: { value: boolean; onChange: (value: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm, opacity: disabled ? 0.5 : 1 }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{label}</Text>
        {hint ? <Text variant="caption">{hint}</Text> : null}
      </View>
      <View style={[styles.switchTrack, value && { backgroundColor: colors.green }]}>
        <View style={[styles.switchThumb, value && { transform: [{ translateX: 18 }] }]} />
      </View>
    </Pressable>
  );
}

/* ---------- Chips and badges ---------- */

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && { opacity: 0.8 }]}
    >
      {icon ? <Ionicons name={icon} size={15} color={selected ? colors.lime : colors.forest} /> : null}
      <RNText style={[styles.chipText, selected && { color: colors.onDark }]}>{label}</RNText>
    </Pressable>
  );
}

export function Badge({ label, tone = "neutral", icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const palette = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={palette.fg} /> : null}
      <RNText style={[styles.badgeText, { color: palette.fg }]}>{label}</RNText>
    </View>
  );
}

/* ---------- Layout ---------- */

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export const Divider = ({ style }: { style?: StyleProp<ViewStyle> }) => <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }, style]} />;

export function Row({ children, gap = spacing.sm, style, align = "center" }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; align?: ViewStyle["alignItems"] }) {
  return <View style={[{ flexDirection: "row", alignItems: align, gap }, style]}>{children}</View>;
}

/** A tappable settings-style row. */
export function ListItem({ icon, title, subtitle, onPress, right, danger }: { icon?: IconName; title: string; subtitle?: string; onPress?: () => void; right?: ReactNode; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.listItem, pressed && { backgroundColor: colors.surfaceMuted }]}>
      {icon ? (
        <View style={[styles.listIcon, danger && { backgroundColor: colors.dangerSoft }]}>
          <Ionicons name={icon} size={19} color={danger ? colors.danger : colors.forest} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="bodyStrong" color={danger ? colors.danger : undefined}>
          {title}
        </Text>
        {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} /> : null)}
    </Pressable>
  );
}

export function Avatar({ name, uri, size = 44 }: { name: string; uri?: string | null; size?: number }) {
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.mint }} contentFit="cover" />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center" }}>
      <RNText style={{ color: colors.lime, fontFamily: fonts.bold, fontSize: size * 0.38 }}>{initials(name) || "?"}</RNText>
    </View>
  );
}

/* ---------- States ---------- */

export function EmptyState({ icon = "cube-outline", title, body, action }: { icon?: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={30} color={colors.green} />
      </View>
      <Text variant="heading" align="center">
        {title}
      </Text>
      {body ? (
        <Text variant="caption" align="center" style={{ maxWidth: 300 }}>
          {body}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: spacing.sm, alignSelf: "stretch", paddingHorizontal: spacing.xxl }}>{action}</View> : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title="Couldn't load this"
      body={message}
      action={onRetry ? <Button title="Try again" variant="secondary" icon="refresh" onPress={onRetry} /> : undefined}
    />
  );
}

export const Loading = ({ style }: { style?: StyleProp<ViewStyle> }) => (
  <View style={[{ flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xxxl }, style]}>
    <ActivityIndicator color={colors.green} size="large" />
  </View>
);

export function Notice({ tone = "info", icon, title, body, action }: { tone?: Tone; icon?: IconName; title: string; body?: string; action?: ReactNode }) {
  const palette = tones[tone];
  return (
    <View style={[styles.notice, { backgroundColor: palette.bg }]}>
      <Ionicons name={icon ?? "information-circle"} size={20} color={palette.fg} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" color={palette.fg}>
          {title}
        </Text>
        {body ? <Text variant="caption" color={colors.text}>{body}</Text> : null}
        {action ? <View style={{ marginTop: spacing.sm }}>{action}</View> : null}
      </View>
    </View>
  );
}

/* ---------- Bottom sheet ---------- */

export function Sheet({ visible, onClose, title, children, scroll = true }: { visible: boolean; onClose: () => void; title: string; children: ReactNode; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.sheetBackdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.sheetHandle} />
        <Row style={{ justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.md }}>
          <Text variant="heading">{title}</Text>
          <IconButton icon="close" label="Close" onPress={onClose} size={36} background={colors.surfaceMuted} />
        </Row>
        {scroll ? (
          <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.xl, gap: spacing.md }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={{ paddingHorizontal: spacing.xl, gap: spacing.md, flexShrink: 1 }}>{children}</View>
        )}
      </View>
    </Modal>
  );
}

/** A sheet listing options; the selected one is ticked. */
export function OptionSheet<T extends string>({
  visible,
  onClose,
  title,
  options,
  value,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: { value: T; label: string; hint?: string; icon?: IconName }[];
  value?: T | null;
  onSelect: (value: T) => void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <View>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => {
                onSelect(option.value);
                onClose();
              }}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.surfaceMuted }]}
            >
              {option.icon ? <Ionicons name={option.icon} size={20} color={colors.forest} /> : null}
              <View style={{ flex: 1 }}>
                <Text variant={selected ? "bodyStrong" : "body"}>{option.label}</Text>
                {option.hint ? <Text variant="caption">{option.hint}</Text> : null}
              </View>
              {selected ? <Ionicons name="checkmark-circle" size={22} color={colors.green} /> : null}
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

/* ---------- Segmented tabs ---------- */

export function Segmented<T extends string>({ items, value, onChange }: { items: { value: T; label: string; count?: number }[]; value: T; onChange: (value: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
      {items.map((item) => (
        <Chip key={item.value} label={item.count !== undefined ? `${item.label} · ${item.count}` : item.label} selected={item.value === value} onPress={() => onChange(item.value)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: radius.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  buttonText: { fontFamily: fonts.semibold },
  iconButton: { borderRadius: radius.pill, alignItems: "center", justifyContent: "center", ...shadow, shadowOpacity: 0.06 },
  badgeDot: { position: "absolute", top: 2, right: 2, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.danger, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  badgeDotText: { color: "#fff", fontFamily: fonts.bold, fontSize: 10 },
  field: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  fieldInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text, paddingVertical: spacing.sm },
  switchTrack: { width: 46, height: 28, borderRadius: 14, backgroundColor: colors.borderStrong, padding: 3 },
  switchThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md + 2,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.forest },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, alignSelf: "flex-start" },
  badgeText: { fontFamily: fonts.semibold, fontSize: 11 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  listItem: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  listIcon: { width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", justifyContent: "center", padding: spacing.xxxl, gap: spacing.sm },
  emptyIcon: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  notice: { flexDirection: "row", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg },
  sheetBackdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: "85%", paddingTop: spacing.sm },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, alignSelf: "center", marginBottom: spacing.md },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.sm, borderRadius: radius.md },
});
