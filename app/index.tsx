import { useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { hasOnboarded } from "@/lib/storage";

/** First launch shows onboarding; after that the app opens straight on Home (browsing needs no account). */
export default function Index() {
  const [target, setTarget] = useState<"/onboarding" | "/(tabs)" | null>(null);
  useEffect(() => {
    hasOnboarded()
      .then((done) => setTarget(done ? "/(tabs)" : "/onboarding"))
      .catch(() => setTarget("/(tabs)"));
  }, []);
  return target ? <Redirect href={target} /> : null;
}
