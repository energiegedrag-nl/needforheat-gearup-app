# Plan: the app in the App Store and Google Play

Status: plan (29-11-2026). Tracked in [TODO.md](../TODO.md#stores). Replaces the Windesheim-era procedure in
[deploying.md](./deploying.md), which assumes accounts, Firebase Dynamic Links and an Expo organisation that this
organisation does not have.

## Where we are

- Versions come from semantic-release on `main` (tags `vX.Y.Z`, GitHub releases with notes, no binaries).
- Android: the *Android APK* workflow builds a release APK without an Expo account (manual start, download via
  nightly.link). It signs with a release key when the `ANDROID_KEYSTORE_*` secrets exist, otherwise with a debug key
  (testing only). Target SDK 36, as Google Play requires.
- iOS: never built from this repository. The *EAS Build* workflow exists but only runs with `EAS_ENABLED=true` and
  `EXPO_TOKEN`.
- App id on both platforms: `nl.energiegedrag.app`; name *NeedForHeat GearUp*; deep link scheme `nfh`.
- Expo SDK 54 (React Native 0.81). The upgrade to the current SDK is a separate item (→ [expo](../TODO.md#expo)); do it
  before the first store release if it is close, because store reviews then only need to happen on the new base.

## Costs, and testing before you pay

Read this first if you consider publishing the app (or a fork of it) yourself. Prices as of December 2026; check them on the sites of Apple and Google.

| | Google Play | Apple App Store |
|---|---|---|
| Developer account | **$ 25 once** | **€ 99 (US$ 99) per year**; the app disappears from the store when you stop paying |
| Organisation account | Same price; needs a D-U-N-S number (free, 1–2 weeks) | Same price; needs a D-U-N-S number. Non-profits, accredited educational institutions and government bodies can ask for a fee waiver |
| Personal account | Allowed, but shows your own name as developer, and new personal accounts must run a closed test with at least 12 testers for 14 days before a public release | Allowed; shows your own name as developer |
| Testing without review | Internal testing track: up to 100 testers, available within minutes | TestFlight internal testers: up to 100 people in the account; external testers (up to 10 000) after a short beta review |
| Building | GitHub Actions in this repository, no account needed | EAS Build (free tier with a queue) or a Mac; signing needs the paid account |

Testing without a store account:

- **Android:** the *Android APK* workflow builds an APK that anyone can install (allow installing from unknown sources). Everything works except what depends on Google Play itself, such as handing the invitation to the app through the Play install referrer.
- **iOS:** without the paid program, an app can only be installed with a free Apple ID through a sideloading tool (Sideloadly, AltStore) on a computer with iTunes. Such an install expires after 7 days, needs Developer Mode on the iPhone and allows at most 3 such apps. Links do not open the app (no Universal Links), so activation goes by scanning the invitation QR code in the app. Fine for a developer's own phone, not for participants.
- **Expo Go** and a **web version** are no way around this: the app pairs measurement devices over Bluetooth, which neither offers on iOS ([local-first-web.md](./local-first-web.md)).
- **Borrowing an account:** an organisation that already has an Apple Developer account can add you as a TestFlight tester at no cost; ask before you pay yourself.

Suggested order: test with the APK and, on iOS, a sideloaded build; take the Google Play account ($ 25) when you want to test the Play install flow; take the Apple account (yearly) only once participants with an iPhone are coming, preferably as or through an organisation.

## Decisions to take first

1. **Publisher.** The store listing shows the developer name. Use an organisation account (Energiegedrag), not a
   personal one: both stores then need a **D-U-N-S number** (free, takes 1–2 weeks to arrive). On Google Play, an
   organisation account also skips the rule that new personal accounts must run a closed test with at least 12 testers
   for 14 days before going to production.
2. **Visibility.** The app only makes sense with an invitation from a campaign. Options:
   - Apple: **unlisted app** (public, but only findable with a direct link; request it after the first approval) or a
     normal public listing. TestFlight is fine for testing but builds expire after 90 days.
   - Google Play: public listing, or keep it on a closed testing track with an email list or Google Group.
   Proposal: unlisted on iOS, public on Google Play, both with the same description ("only with an invitation").
3. **Build route.** EAS Build (cloud, free tier with a queue) is the simplest, certainly for iOS (no Mac needed).
   Android can keep building in GitHub Actions without Expo. Proposal: EAS for iOS, the existing workflow for Android
   (producing an AAB as well as the APK).
4. **Signing key for Android.** Use **Play App Signing**: Google holds the app signing key, we hold an upload key in the
   repository secrets. Note: phones that installed an APK signed with a different key cannot update to the Play version
   without uninstalling first (the app data then goes; after uninstalling, the participant activates again with the
   invitation link). Decide whether the sideloaded APK uses the same upload key from now on.

## Steps

### 1. Accounts (1–3 weeks, mostly waiting)

- [ ] D-U-N-S number for the organisation.
- [ ] Apple Developer Program, organisation (€ 99 per year); App Store Connect app record for `nl.energiegedrag.app`.
- [ ] Google Play Console, organisation (one-time $ 25), with identity verification; app record.
- [ ] Expo account/organisation (free) with project `needforheat-gearup`; `EXPO_TOKEN` and `EAS_ENABLED=true` in the
      repository; `owner` and `extra.eas.projectId` in `app.json`.
- [ ] Two people with access to each account (no single point of failure); keep the keys in a password manager.

### 2. App ready for review

- [ ] Invitation links: the app already registers `https://energiegedrag.nl/nfh/` as Android App Link and iOS
      Universal Link (no Firebase Dynamic Links, which Google shut down in August 2025). Put `assetlinks.json` (with
      the Play app signing certificate fingerprint) and `apple-app-site-association` (with the Apple Team ID) on
      energiegedrag.nl, and check that a link opens the store when the app is not installed.
- [ ] Invitation after installing (PR #75): on Google Play the token comes along as install referrer, so the
      invitation page links to `https://play.google.com/store/apps/details?id=nl.energiegedrag.app&referrer=prod_token%3D<token>`
      and offers an *Open in the app* button with `nfh://activate?prod_token=<token>`. iOS has no install referrer: the
      welcome screen asks to tap the invitation link again or to scan the invitation QR code in the app (*Scan
      uitnodiging*), which works for every install. Test that a long token survives the Play referrer.
- [ ] Permission texts: location (map, only when used), Bluetooth (provisioning), camera (QR code), local network
      (iOS, provisioning). Ask for each only when needed, with an explanation in the app.
- [ ] iOS: `ITSAppUsesNonExemptEncryption = false` (HTTPS only), check that the provisioning library, MapLibre and the
      QR scanner build and work on iOS; test on a real iPhone (BLE provisioning does not work in the simulator).
- [ ] Account and data deletion: Google Play and Apple both require that users can remove an account the app creates
      in the app and via a web page. Check whether a campaign activation counts as an account; if so, add *Leave
      campaign and delete my data* (app + server, also affects needforheat-server-api) and a web page that explains it.
- [ ] Privacy statement URL (exists on the manuals site) checked against what the app actually sends, including the
      external lookups (PDOK, EP-online, 3DBAG; → [eponline](../TODO.md#eponline)).
- [ ] A **review campaign** on the production server with a permanent invitation link and demo data, so reviewers can
      get past the invitation step without hardware. Explain in the review notes that the devices are optional.

### 3. Store listings (Dutch first, English second)

- [ ] Name, subtitle/short description, description, keywords, category (*Utilities* or *Lifestyle*), support URL,
      marketing URL (energiegedrag.nl).
- [ ] Screenshots of the main screens in light mode (phone sizes required by each store; iPad only if we support it,
      otherwise set iPhone only), Play feature graphic 1024 × 500, icon 512 × 512 (from `brand.json`).
- [ ] Apple *App Privacy* labels and Google *Data safety* form: which data, linked to the user or not, for which
      purpose, encrypted in transit, deletable.
- [ ] Content rating questionnaires (no user content, no ads), target audience 18+, no ads.

### 4. Release pipeline

- [ ] `eas.json`: `cli.appVersionSource: remote` and `autoIncrement` for production, so build numbers and version codes
      always go up; the app version comes from semantic-release (`apps/expo/package.json`).
- [ ] On a `v*` tag: EAS builds iOS (and optionally Android), `eas submit` sends iOS to TestFlight; the Android workflow
      builds an AAB signed with the upload key and uploads it to the internal track (Play Developer API, service
      account key in the secrets). The APK is attached to the GitHub release as well, so testers without a store keep a
      download.
- [ ] Promotion to production stays a manual step in both consoles (after a test on real devices).
- [ ] Update `docs/deploying.md` and `docs/github.md` to this route and remove the Windesheim steps.

### 5. First release

- [ ] Internal test: TestFlight (internal testers) and Play internal track, provisioning of a living room module and a
      P1 reader on both platforms, invitation link from an email and from a QR code.
- [ ] Submit for review; expect questions about Bluetooth, location and the invitation. Apple review usually takes
      1–3 days, Google's first review up to a week.
- [ ] Release; on iOS request unlisted distribution if chosen; put the store links in the manuals (FAQ: *Which app do I
      install?*) and in the invitation email.

### 6. After the first release

- [ ] Each release: release notes in Dutch from the changelog, staged rollout on Google Play (e.g. 20 % → 100 %).
- [ ] Keep up with the yearly store requirements: Android target SDK (each August), Xcode/iOS SDK minimum (each spring).
- [ ] Per-campaign branding and listings (→ [lookfeel](../TODO.md#lookfeel)).

## Estimate

Work: about 1–2 weeks spread out, plus 1–3 weeks of waiting for D-U-N-S and account verification. Running costs:
€ 99 per year (Apple) and $ 25 once (Google).
