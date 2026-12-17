import { useEffect, useRef, useState } from "react";
import { Image, Platform, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { colors, fonts } from "@/theme";

/**
 * Animated launch screen. It starts on exactly the frame the native splash shows (the lime mark,
 * 120pt, centred on forest green), so the hand-over can't be seen, then:
 *   1. the box squashes and pops, rings ripple out and sparkles burst out of it;
 *   2. the mark shrinks and slides left while the "theclutter" lettering wipes in from behind it;
 *   3. the tagline rises in;
 *   4. once the app is ready, everything zooms gently forward and fades to reveal the first screen.
 * With "reduce motion" on, it skips straight to the logo and only fades.
 */

const ICON = 120; // must match expo-splash-screen "imageWidth" in app.json
const FINAL_ICON = 56;

// Measured from assets/images/wordmark-on-dark.png (1040 x 213): mark x 7-186, lettering x 229-1029, y 34-163.
const WM = { w: 1040, h: 213, markW: 180, textX: 229, textW: 801, textY: 34, textH: 130 };
const S = FINAL_ICON / WM.markW;
const GAP = (WM.textX - 186) * S;
const TEXT_W = WM.textW * S;
const TEXT_H = WM.textH * S;
const TOTAL_W = FINAL_ICON + GAP + TEXT_W;
const ICON_SHIFT = -TOTAL_W / 2 + FINAL_ICON / 2; // final x of the mark's centre, from screen centre
const TEXT_LEFT = -TOTAL_W / 2 + FINAL_ICON + GAP;

const INTRO_MS = 2000; // the shortest time the splash stays up, so the animation always completes
const EXIT_MS = 480;

const SPARKLES = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2 + (i % 2 ? 0.18 : -0.12);
  return {
    angle,
    distance: 96 + ((i * 37) % 60),
    size: i % 3 === 0 ? 6 : 9,
    round: i % 3 === 0,
    color: i % 4 === 1 ? colors.mint : colors.lime,
    delay: (i % 4) * 0.06,
  };
});

const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

type Props = { ready: boolean; onFinish: () => void };

export function AnimatedSplash({ ready, onFinish }: Props) {
  const reduceMotion = useReducedMotion();
  const [introDone, setIntroDone] = useState(false);
  const started = useRef(false);

  const pop = useSharedValue(1); // mark scale during the squash-and-pop
  const burst = useSharedValue(0); // 0 → 1 sparkle flight
  const ring = useSharedValue(0); // repeating ripple
  const reveal = useSharedValue(0); // 0 = big centred mark, 1 = full wordmark
  const tagline = useSharedValue(0);
  const exit = useSharedValue(0);

  const start = () => {
    if (started.current) return;
    started.current = true;
    SplashScreen.hideAsync().catch(() => undefined);

    if (reduceMotion) {
      reveal.value = 1;
      tagline.value = withTiming(1, { duration: 300 });
      setTimeout(() => setIntroDone(true), 900);
      return;
    }

    const lead = 120; // let the native splash finish its fade before anything moves
    pop.value = withDelay(
      lead,
      withSequence(
        withTiming(0.86, { duration: 180, easing: Easing.out(Easing.quad) }),
        withSpring(1, { damping: 7, stiffness: 220, mass: 0.7 }),
      ),
    );
    burst.value = withDelay(lead + 170, withTiming(1, { duration: 1000, easing: Easing.out(Easing.cubic) }));
    ring.value = withDelay(lead + 170, withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1, false));
    reveal.value = withDelay(lead + 820, withTiming(1, { duration: 720, easing: easeInOut }));
    tagline.value = withDelay(lead + 1350, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
    setTimeout(() => setIntroDone(true), INTRO_MS);
  };

  // Fallback in case the image's onLoad never fires: never leave the native splash up forever.
  useEffect(() => {
    const t = setTimeout(start, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exiting = introDone && ready;
  useEffect(() => {
    if (!exiting) return;
    exit.value = withTiming(1, { duration: EXIT_MS, easing: Easing.inOut(Easing.cubic) });
    const t = setTimeout(onFinish, EXIT_MS + 20);
    return () => clearTimeout(t);
  }, [exiting, exit, onFinish]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.value }));
  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(exit.value, [0, 1], [1, 1.12]) }],
  }));

  const markStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: reveal.value * ICON_SHIFT },
      { scale: pop.value * interpolate(reveal.value, [0, 1], [1, FINAL_ICON / ICON]) },
      { rotate: `${interpolate(pop.value, [0.86, 1], [-4, 0], Extrapolation.CLAMP)}deg` },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(burst.value, [0, 0.25, 1], [0, 0.5, 0.22]),
    transform: [{ scale: interpolate(burst.value, [0, 1], [0.6, 1.5]) }],
  }));

  const textClipStyle = useAnimatedStyle(() => ({
    width: interpolate(reveal.value, [0.15, 1], [0, TEXT_W], Extrapolation.CLAMP),
  }));
  const textImageStyle = useAnimatedStyle(() => ({
    opacity: interpolate(reveal.value, [0.15, 0.6], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateX: interpolate(reveal.value, [0.15, 1], [-28, 0], Extrapolation.CLAMP) }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: tagline.value * 0.78,
    transform: [{ translateY: interpolate(tagline.value, [0, 1], [10, 0]) }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, rootStyle]} pointerEvents={exiting ? "none" : "auto"}>
      <StatusBar style="light" />
      <Animated.View style={[styles.center, contentStyle]}>
        {/* Lettering, revealed by a widening clip that grows out from behind the mark. */}
        <Animated.View style={[styles.textClip, textClipStyle]}>
          <Animated.Image
            source={require("../../assets/images/wordmark-on-dark.png")}
            style={[styles.textImage, textImageStyle]}
            fadeDuration={0}
          />
        </Animated.View>

        <Animated.View style={[styles.mark, markStyle]}>
          <Animated.View style={[styles.glow, glowStyle]} />
          <Ring ring={ring} reveal={reveal} burst={burst} offset={0} />
          <Ring ring={ring} reveal={reveal} burst={burst} offset={0.5} />
          {SPARKLES.map((s, i) => (
            <Sparkle key={i} spec={s} burst={burst} />
          ))}
          <Image
            source={require("../../assets/images/splash-icon.png")}
            style={styles.icon}
            fadeDuration={0}
            onLoad={start}
          />
        </Animated.View>

        <Animated.Text style={[styles.tagline, taglineStyle]}>Find what you need. Sell what you no longer need.</Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}

function Ring({ ring, reveal, burst, offset }: { ring: SharedValue<number>; reveal: SharedValue<number>; burst: SharedValue<number>; offset: number }) {
  const style = useAnimatedStyle(() => {
    const p = (ring.value + offset) % 1;
    return {
      opacity: interpolate(p, [0, 0.15, 1], [0, 0.45, 0]) * (1 - reveal.value * 0.6) * interpolate(burst.value, [0, 0.2], [0, 1], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(p, [0, 1], [0.9, 2.4]) }],
    };
  });
  return <Animated.View style={[styles.ring, style]} />;
}

function Sparkle({ spec, burst }: { spec: (typeof SPARKLES)[number]; burst: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = interpolate(burst.value, [spec.delay, 1], [0, 1], Extrapolation.CLAMP);
    const d = spec.distance * p;
    return {
      opacity: interpolate(p, [0, 0.12, 0.65, 1], [0, 1, 0.9, 0]),
      transform: [
        { translateX: Math.cos(spec.angle) * d },
        { translateY: Math.sin(spec.angle) * d - 18 * p * p }, // a little lift, like they float up
        { scale: interpolate(p, [0, 0.3, 1], [0.2, 1.15, 0.5]) },
        { rotate: `${45 + p * 180}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.sparkle,
        { width: spec.size, height: spec.size, marginLeft: -spec.size / 2, marginTop: -spec.size / 2, backgroundColor: spec.color, borderRadius: spec.round ? spec.size / 2 : 2 },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.forest, zIndex: 1000, elevation: 1000 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  mark: { position: "absolute", width: ICON, height: ICON, alignItems: "center", justifyContent: "center" },
  icon: { width: ICON, height: ICON },
  ring: {
    position: "absolute",
    width: ICON,
    height: ICON,
    borderRadius: ICON * 0.3,
    borderWidth: 2,
    borderColor: colors.lime,
  },
  glow: {
    position: "absolute",
    width: ICON * 1.6,
    height: ICON * 1.6,
    borderRadius: ICON * 0.8,
    backgroundColor: colors.green,
  },
  sparkle: { position: "absolute", left: "50%", top: "50%" },
  textClip: {
    position: "absolute",
    height: TEXT_H,
    overflow: "hidden",
    // Anchor the clip's left edge just right of where the mark comes to rest.
    left: "50%",
    top: "50%",
    marginLeft: TEXT_LEFT,
    marginTop: -TEXT_H / 2,
  },
  textImage: {
    position: "absolute",
    width: WM.w * S,
    height: WM.h * S,
    left: -WM.textX * S,
    top: -WM.textY * S,
  },
  tagline: {
    position: "absolute",
    top: "50%",
    marginTop: 48,
    paddingHorizontal: 32,
    textAlign: "center",
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.onDark,
    ...Platform.select({ android: { includeFontPadding: false }, default: {} }),
  },
});
