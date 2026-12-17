import { router } from "expo-router";

/** Returns the person to what they were doing (e.g. a listing they wanted to contact about), else Home. */
export function afterSignIn(returnTo?: string) {
  if (returnTo && returnTo.startsWith("/")) {
    router.dismissTo(returnTo as never);
    return;
  }
  router.dismissTo("/(tabs)");
}
