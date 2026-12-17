# theclutter: mobile app

This is the customer app for Android and iOS. It is built with Expo SDK 58, React Native, expo-router and TanStack Query.

## Run

```bash
npm install
cp .env.example .env     # EXPO_PUBLIC_API_URL
npm start                # press a for Android, i for iOS, or scan with Expo Go
```

- **Android emulator:** `localhost` in the API URL is mapped to `10.0.2.2` automatically.
- **Real phone:** use your computer's LAN address.

Checks: `npm run typecheck`, `npm run lint`.

## Builds (EAS)

```bash
npx eas login
npm run build:apk        # installable APK for testers
npm run build:android    # Play Store bundle
npm run build:ios        # App Store build
```

Push notifications need an EAS `projectId` in `app.json`.

Google sign-in needs these client IDs:
- `EXPO_PUBLIC_GOOGLE_*` in this app's `.env`
- the same IDs listed in the API's `GOOGLE_CLIENT_IDS`

The Google and Apple buttons only appear once they are configured.

## Screens

- **First run:** onboarding, then welcome, then sign-in or register. A new account goes through a two-step setup (`app/setup/`): phone OTP, then name, photo and area. Both steps can be skipped.
- **Tabs:** Browse (search, category and filter chips), Saved, Sell, My listings, Profile.
- **Listings:**
  - Listing details: gallery, Report pill, availability box, WhatsApp, "Send enquiry in app" or call, owner tools.
  - Confirm availability (`listing/[id]/confirm`): the 7-day timeline, confirm, mark sold or delete.
  - Send enquiry (`listing/[id]/enquire`): a one-way message. The seller gets the buyer's name and verified phone and replies on WhatsApp or by call (`enquiry`).
  - Report (`report`): a bottom sheet with the reasons.
  - Editing, seller profile.
- **Account:** phone verification, notifications, profile editing, settings (including account deletion), change password.
- **Help:** safety tips, how it works, terms and privacy (`legal/[doc]`).

Code lives in:
- `app/`: routes
- `src/`: API client, queries, auth, components and theme
