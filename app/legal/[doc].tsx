import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Header, Screen } from "@/components/screen";
import { EmptyState, Text } from "@/components/ui";
import { colors, spacing } from "@/theme";

type Section = { heading: string; body?: string; bullets?: string[] };
type Doc = { title: string; intro: string; sections: Section[] };

/** Same text as the website's /terms and /privacy, so the app works offline from the web. */
const DOCS: Record<string, Doc> = {
  terms: {
    title: "Terms of use",
    intro: "Draft for the Abakaliki pilot. To be reviewed by a lawyer before public launch.",
    sections: [
      { heading: "1. What theclutter is", body: "theclutter is a listings service that helps people in Abakaliki buy and sell used items. Buyers and sellers deal directly with each other. We are not a party to any sale, we do not hold payments, and we do not inspect items." },
      { heading: "2. Your account", body: "You must be at least 18, give accurate details and verify a phone number you own before selling or contacting sellers. You are responsible for activity on your account. Keep your password private." },
      {
        heading: "3. Listings",
        bullets: [
          "List only items you own and are able to sell, with honest photos, descriptions and prices.",
          "Confirm that each listing is still available at least every 7 days. Unconfirmed listings expire automatically.",
          "Mark items as sold or delete them once they are no longer available.",
          "Prohibited: stolen goods, weapons, drugs, counterfeit items, animals, adult content, and anything illegal in Nigeria.",
        ],
      },
      { heading: "4. Moderation", body: "We may hide or remove listings, and suspend or ban accounts, that break these terms or that we reasonably believe are fraudulent or unsafe. Listings that receive several reports may be hidden automatically while we review them." },
      { heading: "5. Liability", body: "theclutter is provided as is. To the extent the law allows, we are not responsible for the quality, safety or legality of items, or for the conduct of users. Please follow our safety tips." },
      { heading: "6. Changes", body: "We may update these terms. We will tell you about significant changes in the app or by email." },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro: "Draft for the Abakaliki pilot, written with the Nigeria Data Protection Act 2023 in mind. To be reviewed before public launch.",
    sections: [
      {
        heading: "What we collect",
        bullets: [
          "Account details: your name, email, password (stored only as a secure hash) and, if you add them, your photo, bio and area.",
          "Your phone number, once you verify it.",
          "Your listings and their photos, the items you save, and reports you send.",
          "Basic usage: when a buyer contacts a seller, listing views, and security logs such as sign-in times and IP addresses.",
        ],
      },
      {
        heading: "How we use it",
        bullets: [
          "To run the marketplace: show listings, remind sellers to confirm them, and let buyers reach sellers.",
          "To keep people safe: verify phone numbers, review reports and prevent fraud.",
          "To send the notifications you choose in Settings.",
        ],
      },
      { heading: "Who can see what", body: "Your name, photo, area, bio and listings are public. Your phone number is only shown to a signed-in buyer with a verified number who chooses to contact you about a listing, or to a seller you send an enquiry to, and every such contact is recorded. We never sell your data." },
      { heading: "Your choices", body: "You can edit your profile, change notification settings, and delete your account at any time from Settings. Deleting your account takes down your listings and erases your personal details, except records we must keep for safety or by law." },
      { heading: "Service providers", body: "We use trusted providers to host the service, store photos, send SMS codes and emails, and deliver push notifications. They process data only on our instructions." },
    ],
  },
};

export default function Legal() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const page = DOCS[doc ?? ""];
  if (!page) {
    return (
      <Screen>
        <Header />
        <EmptyState icon="document-text-outline" title="Page not found" />
      </Screen>
    );
  }
  return (
    <Screen scroll>
      <Header title={page.title} />
      <Text variant="caption">{page.intro}</Text>
      {page.sections.map((section) => (
        <View key={section.heading} style={{ gap: spacing.sm }}>
          <Text variant="heading">{section.heading}</Text>
          {section.body ? <Text style={{ color: colors.textMuted }}>{section.body}</Text> : null}
          {section.bullets?.map((bullet) => (
            <View key={bullet} style={{ flexDirection: "row", gap: spacing.sm }}>
              <Text color={colors.green}>•</Text>
              <Text style={{ flex: 1, color: colors.textMuted }}>{bullet}</Text>
            </View>
          ))}
        </View>
      ))}
    </Screen>
  );
}
