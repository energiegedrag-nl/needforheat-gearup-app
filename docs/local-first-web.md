# A local-first web version of the app

Can the app also run in the browser, as a Progressive Web App (PWA) with WebAssembly where that helps? This page lists what works, what does not, and the choices that are still open. Nothing has been built yet; the next step is a small spike (see [Next steps](#next-steps)).

## Why

- **No stores.** No Apple Developer Program, no Google Play account, no review, and updates reach participants at once.
- **The invitation link is the app.** Opening `https://energiegedrag.nl/nfh/activate?prod_token=…` loads the app with the token, so the token can no longer get lost between the invitation and a store install (see [app-stores.md](app-stores.md)).
- **Local-first fits.** The heat signature is already computed on the phone from public data; in the browser that stays the same.

WebAssembly is a tool here, not the goal: the app is TypeScript already. WebAssembly helps for QR decoding, cryptography for provisioning, and heavy computations (h3-js is already compiled with Emscripten).

## What works in the browser

| Part | Browser | Notes |
|---|---|---|
| Activation with the invitation link | ✅ | Better than native: no deferred deep linking needed. |
| Data source list, monitoring, graphs | ✅ | Plain API calls; React Navigation and RNE run on the web. |
| Weather zone (map) | ✅ | maplibre-gl-js instead of MapLibre React Native. |
| Heat signature (local-first) | ✅ mostly | BAG via PDOK and 3DBAG can be called from the browser. EP-online probably not (CORS), and its key may not be handed out anyway (→ [TODO eponline](../TODO.md#eponline)). |
| Manuals, FAQ, privacy | ✅ | Already web pages. |
| Scanning a QR code | ✅ | `getUserMedia` with BarcodeDetector, or zxing-wasm. |
| Notifications ("source is late") | ⚠️ | Web Push; on iOS only for a PWA added to the home screen (iOS 16.4+). No background fetch. |
| Session token storage | ⚠️ | Safari removes site data after 7 days without use, unless the PWA is on the home screen. Re-activation must stay easy. |
| **Provisioning a device** | ⚠️ / ❌ | See below. |

## Provisioning: Bluetooth or SoftAP

The devices use ESP-IDF unified provisioning over Bluetooth Low Energy (BLE): the app and the device set up a secure session (protocomm, security 1: X25519, proof of possession, AES-CTR, protobuf messages) and the app sends the home Wi-Fi credentials and the server choice.

- **Web Bluetooth** works in Chrome and Edge on Android, Windows, macOS and Linux. Protocomm can be written in TypeScript with WebCrypto (X25519 and AES-CTR) or a small WebAssembly library. A participant without Android can then also provision from a laptop.
- **iPhone**: Safari has no Web Bluetooth, and every iOS browser uses the same engine. Options:
  1. keep the native app for iPhone users (Bluetooth, as now);
  2. the Bluefy browser (App Store), which supports Web Bluetooth: works, but is a detour for participants;
  3. **SoftAP with a captive portal on the device**: the device opens its own Wi-Fi network and serves a small provisioning page itself. The e-ink screen shows a `WIFI:` QR code, the iPhone camera joins that network, and the page opens on its own. This works on any phone without an app, but it is real firmware work (→ [generic firmware TODO softap](https://github.com/energiegedrag-nl/needforheat-generic-firmware/blob/main/TODO.md#softap)). The PWA itself cannot talk to the device over SoftAP: an https page may not call `http://192.168.4.1` (mixed content, Private Network Access).

### No choice for the participant

A participant should never have to choose between Bluetooth and SoftAP. Bluetooth provisioning is smoother: the phone stays on the internet and nobody has to switch Wi-Fi networks. So:

- **Bluetooth stays the default and the only route** for the native app (Android and iOS) and for the web app in Chrome and Edge.
- **SoftAP only as a fallback** for the one case Bluetooth cannot cover: an iPhone without the native app. The device starts in Bluetooth provisioning as now. When the web app sees it runs on iOS, it tells the participant to choose *Koppelen zonder app* in the device menu; only then does the device switch to SoftAP and show the `WIFI:` QR code. Participants with Bluetooth never see the option.
- Whether the device can offer both at once (BLE and SoftAP side by side, so no menu step is needed) is still to be checked. The ESP-IDF provisioning manager runs one scheme at a time.

If the native iOS app stays (TestFlight/App Store), SoftAP is not needed at all.

## Route

- `npx expo export -p web` probably gives most of the UI for free (React Native Web).
- Replace the native parts: the provisioning library (→ Web Bluetooth protocomm), MapLibre React Native (→ maplibre-gl-js), Bluetooth state, background fetch, secure store (→ IndexedDB), the camera scanner.
- Serve it from energiegedrag.nl under the same path as the invitation links.

## Next steps

1. **Spike: Web Bluetooth provisioning** of the living room module on one page (protocomm security 1). The Cockpit is a natural host: it is a web app already and uses Web Serial for the flash station.
2. If that works: decide on iPhone (native app, SoftAP fallback, or both), based on how many participants use an iPhone.
3. Then the web build of the app itself.
