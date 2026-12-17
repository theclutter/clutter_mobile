import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { Button, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <Screen>
      <EmptyState icon="compass-outline" title="Page not found" body="That link doesn't lead anywhere in the app." action={<Button title="Go home" onPress={() => router.replace("/(tabs)")} />} />
    </Screen>
  );
}
