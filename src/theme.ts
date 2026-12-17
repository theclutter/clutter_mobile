/**
 * theclutter design tokens, from the brand guide (THECLUTTER.pdf / Figma "theclutterapp").
 * Use these instead of hard-coded colours, sizes and fonts.
 *
 *   #103B28  Forest   - headings, dark surfaces, secondary buttons
 *   #339406  Green    - primary buttons, links, active states
 *   #90FF5E  Lime     - logo, highlights on dark backgrounds
 *   #DAFBCD  Mint     - tinted surfaces, chips, selected states
 *   #F5FAF6  Mist     - app background
 *
 * Headings use a wide, heavy display face (Square721 BT in the brand guide; Archivo Black is the
 * free stand-in until the licensed font files are added). Body text uses Inter.
 */
export const colors = {
  forest: "#103B28",
  green: "#339406",
  greenPressed: "#2A7A05",
  lime: "#90FF5E",
  mint: "#DAFBCD",
  mist: "#F5FAF6",

  background: "#F5FAF6",
  surface: "#FFFFFF",
  surfaceMuted: "#EEF5EF",
  border: "#DDE8DF",
  borderStrong: "#C3D3C7",
  text: "#103B28",
  textMuted: "#4C6355",
  textSubtle: "#8AA092",
  onPrimary: "#FFFFFF",
  onDark: "#F5FAF6",

  success: "#1F8A3B",
  successSoft: "#DAFBCD",
  warning: "#B45309",
  warningSoft: "#FEF0D7",
  danger: "#C0362C",
  dangerSoft: "#FDE4E1",
  info: "#1D5FA8",
  infoSoft: "#E1ECFA",
  whatsapp: "#25D366",
  overlay: "rgba(16, 59, 40, 0.55)",
} as const;

export const fonts = {
  display: "ArchivoBlack_400Regular",
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

export const type = {
  hero: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, color: colors.text, letterSpacing: -0.2 },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 27, color: colors.text },
  heading: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, color: colors.text },
  subheading: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.text },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, color: colors.text },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  small: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: colors.textMuted },
  overline: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: colors.green, letterSpacing: 1, textTransform: "uppercase" as const },
  price: { fontFamily: fonts.display, fontSize: 18, lineHeight: 22, color: colors.text },
} as const;

export const shadow = {
  shadowColor: "#103B28",
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

export const tones: Record<Tone, { fg: string; bg: string }> = {
  neutral: { fg: colors.textMuted, bg: colors.surfaceMuted },
  brand: { fg: colors.forest, bg: colors.mint },
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  info: { fg: colors.info, bg: colors.infoSoft },
};
