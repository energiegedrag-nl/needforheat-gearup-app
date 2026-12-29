# NeedForHeat GearUp App<!-- omit in toc -->
![GitHub License](https://img.shields.io/github/license/energietransitie/needforheat-gearup-app)
![Project Status badge](https://img.shields.io/badge/status-in%20progress-brightgreen)
![Version Status Badge](https://img.shields.io/badge/version-beta-orange)

This repository contains the source code for the GearUp version of the NeedForHeat (NFH) app for both Android and iOS. The app helps users to install and connect one or more NFH measurement devices that start collecting monitoring data related to home heating.

> **Own deployment.** This repository is maintained by [energiegedrag-nl](https://github.com/energiegedrag-nl) and deployed under `energiegedrag.nl`. To run your own instance, replace `energiegedrag-nl` by your GitHub organisation and `energiegedrag.nl` by your domain (hosts used: `api.<domain>`, `manuals.<domain>`), consistently in configuration and build settings.

## Table of contents<!-- omit in toc -->
- [General info](#general-info)
- [Installing the app](#installing-the-app)
- [Documentation](#documentation)
  - [EnergyDoctor](#energydoctor)
  - [Deploying](#deploying)
  - [Developing](#developing)
  - [Contributing](#contributing)
- [Features](#features)
- [License](#license)
- [Citation](#citation)
- [Credits](#credits)

## General info
The app is activated with a personal invitation link (`https://energiegedrag.nl/nfh/…`), made per participant in the [Energiegedrag Cockpit](https://github.com/energiegedrag-nl/energiegedrag-cockpit) and sent by mail or on paper as a QR code. On Android the link opens the app directly (App Link) and activates the participant's pseudonymous account; no names or e-mail addresses of participants are asked for or stored on the server. A participant can type a name for a module, which is stored; the app asks not to put personal data in it.

The user is then asked to proceed by scanning, one-by-one, the QR-code that is attached to each NFH measurement device that has been sent to the home address of the user. \
For each device scanned, the proper device installation instructions are retrieved from the NeedForHeat server and presented. The app then connects with the device, which then scans for available wifi networks. The user is asked to select their home wifi network from the list of available networks and supply the password for that network. \
If everything has been entered correctly, the user is notified that the setup was completed successfully and can choose to configure the next device.

After adding one or more devices the collected measurement data can be viewed in charts: lines for measurements, bars of daily or hourly use for meters, with a choice of period, and zooming and moving with two fingers in both directions; the main measurements of a device first (see [docs/graphs.md](docs/graphs.md)). \
A list with all setup devices connected to the account is also available.

The app currently supports the following languages:

- Nederlands (Dutch)
- English (American)

## Installing the app
Android: install the APK from the *Android APK* workflow (Actions → Android APK → artifact `android-apk`). Store releases (Google Play, TestFlight) under bundle id `nl.energiegedrag.app` will follow.

For beta versions an invite is required. To receive an invite please contact [@henriterhofte](https://github.com/henriterhofte). \
Please include in your request the email address of the Apple ID or Google account that's being used on the device you wish to install the app.

To deploy and successfully use the app you need an invitation link for a campaign and you need be in the possession of at least one NFH measurement device.

## Documentation
### EnergyDoctor
Documentation specifically for the EnergyDoctor can be found in [here](./docs/energydoctor.md).

### Deploying
Plan for publishing in the Google Play Store and Apple App Store, with costs ($ 25 once for Google, € 99 per year for Apple) and ways to test before paying: [docs/app-stores.md](./docs/app-stores.md). The older procedure in [docs/deploying.md](./docs/deploying.md) assumes accounts this organisation does not have.

### Developing
Documentation for developing can be found [here](./docs/developing.md).

### Contributing
For contributing, please see the [Contribution Guidelines](./docs/contributing.md).\
For adding or updating a language or translation see [Translating - Getting Started](./docs/translating.md).

## Features

### **Ready and field tested:**
- Account activation with a personal invitation link from the Cockpit (Android App Link, also as QR code on paper).
- Activation after installing the app: the token comes along via Google Play (install referrer); otherwise the welcome screen asks to tap the invitation link again or to scan the invitation QR code in the app (works for every install, also a sideloaded APK). Opening or scanning the same invitation again on that phone is harmless.
- Provisioning of NeedForHeat measurement devices:
  - scanning the QR code of a device (QR v1 and v2, `NFH:` with a 64-bit proof of possession; typing errors are tolerated);
  - device-specific installation instructions from the manual server, in the app's language;
  - Bluetooth Low Energy (BLE) connection to provision the home Wi-Fi network (WPA2, WPA3 and WPA2/WPA3 mixed);
  - choice of test or production server, sent to the device;
  - verification of successful provisioning by waiting for the first measurement, with the same four steps as on the device's screen ("Koppelen").
- Dutch and English, following the phone or chosen in the app; manuals, FAQ and privacy pages open in the app's language.
- Light and dark mode (following the phone or chosen in the app), also passed on to the manual pages; one brand file for colours, icon and name, shared with the manuals and the Cockpit (see [BRANDING.md](BRANDING.md)).
- Manuals open inside the app with the brand banner and the app's fonts.
- Info, FAQ and privacy links of the participant's campaign (default: the generic pages on the manual server).
- Several modules of the same type in one home, each with its own card. A module that measures a room can get a room from a list; any module can get an own name of up to 20 characters. Room and own name are stored on the server; the app says so where the name is typed.

### **Ready but not field tested:**
- **Data source list and monitoring**
  - The campaign's list of data sources to complete, with progress, and per source whether data arrives on time or late (from its upload schedule), with a local notification when a source is late. Per source it shows when it last sent data, how often it measures and how often it sends ("measures every 10 min, sends every 3 h"): from the intervals and upload offset the device reports itself, else from the server's schedules for its type. On the device's data screen it shows when the measurements taken since then are expected, and after a missed upload when the module tries again and by when data should be back. After pairing a device the list refreshes at once.
  - Tap a connected device to see its latest measurements.
  - **Charts** per source: lines (with a min–max band when averaged) for measurements, several lines of the same unit in one chart; stacked bars of use per hour, day, week or month for meters (off-peak and peak; electricity returned below the zero line, with a net total); a timeline for states. Periods up to now (24 hours, 7 days, 30 days, 12 months) or by calendar (day, week, month, year) with arrows, defaults per kind of data, remembered per device; pinch-zoom on time and values, tap for a value; a legend with values in which series can be hidden; units from the property names; a hatched *not received yet* stretch after the last upload. Compare with the previous period, or all devices together (the temperature of two rooms in one chart). The main measurements of a device come first, the others under *More measurements* and *Diagnostics*; a device type sets which are main, and their names, in `docs/manuals/charts.json` of its firmware repository (see *Adding a device type* in [docs/graphs.md](docs/graphs.md)). Long periods use means per hour or day from the server. Inspired by Home Assistant.
  - The last known data is shown at once from a local cache, while new data is fetched.
- **Energy queries**
  - **Weather zone (from location)**: put a marker on the home on a map (MapLibre with OpenStreetMap data, no Google services); the app sends only an H3 cell at level 5 after a random offset (σ ≈ 10 km) that is fixed per installation.
  - **Heat signature (from address)**: computed in the app (local-first) from public data (BAG via PDOK, 3DBAG, EP-online with a key entered at run time); only rounded results are sent.
  - Tap a completed energy query to see what was sent, and when.

### **To-Do**
See [TODO.md](TODO.md).

## License
This software is available under the [Apache 2.0 license](./LICENSE), Copyright 2023 [Research group Energy Transition, Windesheim University of Applied Sciences](https://windesheim.nl/energietransitie)

## Citation

If you use this repository in your research or work, please cite the following pre-print, which describes the overall NeedForHeat DataGear system of which this repository is a part:

> Ter Hofte, H., & van Ravenzwaaij, N. (2025). *NeedForHeat DataGear: An Open Monitoring System to Accelerate the Residential Heating Transition*. arXiv preprint arXiv:2509.06927. https://doi.org/10.48550/arXiv.2509.06927

**Note:** This is a pre-print submitted on 8 Sep 2025 and has not yet been peer-reviewed. For the full paper, see [https://arxiv.org/abs/2509.06927](https://arxiv.org/abs/2509.06927).

## Credits
Author:
* Henri ter Hofte · [@henriterhofte](https://github.com/henriterhofte)

This repository continues [energietransitie/needforheat-gearup-app](https://github.com/energietransitie/needforheat-gearup-app), made by the Research group Energy Transition at Windesheim University of Applied Sciences.
Thanks to the authors and contributors of the original:
* Harris Mesic - [@Labhatorian](https://github.com/Labhatorian)
* Niels Even - [@Niels995](https://github.com/Niels995)
* Thomas Buijs - [@ThomasBuh](https://github.com/ThomasBuh)
* Meriyem Bilgili - [@MeriyemBilgili](https://github.com/MeriyemBilgili)
* Jort Driegen · [@jortdr](https://github.com/jortdr)
* Nick Koster · [@NormalNickYT](https://github.com/NormalNickYT)
* Robin Leuninge · [@RobinLeuninge](https://github.com/orgs/energietransitie/people/RobinLeuninge)
* Thomas van Meer · [@CodingMoonMan](https://github.com/orgs/energietransitie/people/CodingMoonMan)
* Tristan Jansen · [@Tristan611](https://github.com/Tristan611)
* Amicia Smit · [@AmiciaSmit](https://github.com/AmiciaSmit)
* Brian Hoen - [@lordpalf123](https://github.com/lordpalf123)
* Jesse Brand - [@jessuhh](https://github.com/Jessuhh)
* Joël Kuijper - [@joehoel](https://github.com/Joehoel)
* Marco Prins · [@mk-prins](https://github.com/mk-prins)
* Matthias Verweij - [@MatthiasVerweij](https://github.com/MatthiasVerweij)
* Matthijs Noordhof - [@Matthijsn](https://github.com/Matthijsn)
* Rick Klaasboer - [@rickklaasboer](https://github.com/rickklaasboer)
* Rowan van der Zande - [@RowanvdZ](https://github.com/RowanvdZ)
* Ward Pieters - [@wardpieters](https://github.com/wardpieters)
* Wietske Veneberg · [@WVeneberg](https://github.com/WVeneberg)
* (Formely) Nick van Ravenzwaaij - [@n-vr](https://github.com/n-vr)

We use and gratefully acknowlegde the efforts of the makers of the following source code and libraries:

- [Typescript](https://github.com/microsoft/TypeScript), by Microsoft, licensed under [Apache 2.0](https://github.com/microsoft/TypeScript/blob/master/LICENSE.txt).
- [React Native](https://github.com/facebook/react-native), by Meta Platforms, Inc. and affiliates, licensed under [MIT](https://github.com/facebook/react/blob/master/LICENSE).
- [Expo](https://github.com/expo/expo), by 2015-present 650 Industries, Inc. (aka Expo), licensed under [MIT](https://github.com/expo/expo/blob/main/LICENSE).
- [Babel](https://github.com/babel/babel), by Babel, licensed under [MIT](https://github.com/babel/babel/blob/main/LICENSE).
- [Jest](https://github.com/facebook/jest), by Meta Platforms, Inc., licensed under [MIT](https://github.com/facebook/jest/blob/main/LICENSE).
- [Turbo](https://github.com/vercel/turbo), by Vercel, licensed under [Apache 2.0](https://github.com/vercel/turbo/blob/main/LICENSE).
- [Eslint](https://github.com/eslint/eslint), by Nicholas C. Zakas, licensed under [MIT](https://github.com/eslint/eslint/blob/main/LICENSE).
- [Prettier](https://github.com/prettier/prettier), by Prettier, licensed under [MIT](https://github.com/prettier/prettier/blob/main/LICENSE).
- [Node](https://github.com/nodejs/node), by Node.js with their own [license](https://github.com/nodejs/node/blob/main/LICENSE).
- [Yarn](https://github.com/yarnpkg/berry), by Yarn, licensed under [BSD 2-Clause "Simplified"](https://github.com/yarnpkg/berry/blob/master/LICENSE.md).

---

- [h3](https://github.com/uber/h3), by Uber, licensed under [Apache 2.0](https://github.com/uber/h3/blob/master/LICENSE)
- [cron-parser](https://github.com/harrisiirak/cron-parser/), by Harri Siirak, licensed under [MIT](https://github.com/harrisiirak/cron-parser/blob/master/LICENSE)
- [lz-string](https://github.com/pieroxy/lz-string), by pieroxy, licensed under [MIT](https://github.com/pieroxy/lz-string/blob/master/LICENSE.md)
- [zod](https://github.com/colinhacks/zod), by Colin McDonnell, licensed under [MIT](https://github.com/colinhacks/zod/blob/master/LICENSE)
- [burnt](https://github.com/thesephist/burnt), by Linus Lee (aka thesephist), licensed under [MIT](https://github.com/thesephist/burnt/blob/main/LICENSE)
- [base-64](https://github.com/mathiasbynens/base64), by Mathias Bynens, licensed under [MIT](https://github.com/mathiasbynens/base64/blob/master/LICENSE-MIT.txt)
- [braces](https://github.com/micromatch/braces), by Jon Schlinkert, licensed under [MIT](https://github.com/micromatch/braces/blob/master/LICENSE)
- [crc](https://github.com/alexgorbatchev/node-crc), by Alex Gorbatchev, licensed under [MIT](https://github.com/alexgorbatchev/node-crc/blob/master/LICENSE)
- [date-fns](https://github.com/date-fns/date-fns), by Sasha Koss and contributors, licensed under [MIT](https://github.com/date-fns/date-fns/blob/main/LICENSE)
- [dayjs](https://github.com/iamkun/dayjs), by iamkun and contributors, licensed under [MIT](https://github.com/iamkun/dayjs/blob/dev/LICENSE)
- [html-entities](https://github.com/mdevils/html-entities), by Alexander Simonov, licensed under [MIT](https://github.com/mdevils/html-entities/blob/main/LICENSE)
- [html-minifier](https://github.com/kangax/html-minifier), by Kangax, licensed under [MIT](https://github.com/kangax/html-minifier/blob/gh-pages/LICENSE)
- [i18next](https://github.com/i18next/i18next), by Jan Mühlemann, licensed under [MIT](https://github.com/i18next/i18next/blob/master/LICENSE)
- [intl](https://github.com/andyearnshaw/Intl.js), by Andy Earnshaw, licensed under [MIT](https://github.com/andyearnshaw/Intl.js/blob/master/LICENSE.txt)
- [json5](https://github.com/json5/json5), by Aseem Kishore and Jordan Harband, licensed under [MIT](https://github.com/json5/json5/blob/main/LICENSE.md)
- [luxon](https://github.com/moment/luxon), by Isaac Cambron, licensed under [MIT](https://github.com/moment/luxon/blob/master/license.md)

---

- [React Native Bottom Sheet](https://github.com/gorhom/react-native-bottom-sheet), by Mo Gorhom, licensed under [MIT](https://github.com/gorhom/react-native-bottom-sheet/blob/master/LICENSE)
- [React Native Network Info](https://github.com/react-native-netinfo/react-native-netinfo), by react-native-netinfo, licensed under [MIT](https://github.com/react-native-netinfo/react-native-netinfo/blob/master/LICENSE)
- [React Native Maps](https://github.com/react-native-maps/react-native-maps), by Airbnb, licensed under [MIT](https://github.com/react-native-maps/react-native-maps/blob/master/LICENSE)
- [react-native-background-fetch](https://github.com/transistorsoft/react-native-background-fetch), by Transistor Software, licensed under [Apache 2.0](https://github.com/transistorsoft/react-native-background-fetch/blob/master/LICENSE)
- [react-native-bluetooth-state-manager](https://github.com/ccoenraets/react-native-bluetooth-state-manager), by Christophe Coenraets, licensed under [MIT](https://github.com/ccoenraets/react-native-bluetooth-state-manager/blob/master/LICENSE)
- [react-native-dotenv](https://github.com/goatandsheep/react-native-dotenv), by Juhan Aasaru, licensed under [MIT](https://github.com/goatandsheep/react-native-dotenv/blob/main/LICENSE)
- [react-native-esp-idf-provisioning](https://github.com/espressif/react-native-esp-idf-provisioning), by Espressif Systems, licensed under [Apache 2.0](https://github.com/espressif/react-native-esp-idf-provisioning/blob/master/LICENSE)
- [react-native-exit-app](https://github.com/wumke/react-native-exit-app), by Wumke, licensed under [MIT](https://github.com/wumke/react-native-exit-app/blob/master/LICENSE)
- [react-native-geocoding](https://github.com/marlove/react-native-geocoding), by Marlove, licensed under [MIT](https://github.com/marlove/react-native-geocoding/blob/master/LICENSE)
- [react-native-gesture-handler](https://github.com/software-mansion/react-native-gesture-handler), by Software Mansion, licensed under [MIT](https://github.com/software-mansion/react-native-gesture-handler/blob/main/LICENSE)
- [react-native-google-places-autocomplete](https://github.com/FaridSafi/react-native-google-places-autocomplete), by Farid Safi, licensed under [MIT](https://github.com/FaridSafi/react-native-google-places-autocomplete/blob/master/LICENSE)
- [react-native-vector-icons/Ionicons](https://github.com/oblador/react-native-vector-icons), by Joel Arvidsson (aka oblador), licensed under [MIT](https://github.com/oblador/react-native-vector-icons/blob/master/LICENSE)
- [react-native-localize](https://github.com/zoontek/react-native-localize), by Mathieu Acthernoene (aka zoontek), licensed under [MIT](https://github.com/zoontek/react-native-localize/blob/master/LICENSE)
- [react-native-maps](https://github.com/react-native-maps/react-native-maps), by Airbnb, licensed under [MIT](https://github.com/react-native-maps/react-native-maps/blob/master/LICENSE)
- [react-native-permissions](https://github.com/zoontek/react-native-permissions), by Mathieu Acthernoene (aka zoontek), licensed under [MIT](https://github.com/zoontek/react-native-permissions/blob/master/LICENSE.md)
- [react-native-push-notification](https://github.com/zo0r/react-native-push-notification), by zo0r (aka Dieam), licensed under [MIT](https://github.com/zo0r/react-native-push-notification/blob/master/LICENSE)
- [react-native-reanimated](https://github.com/software-mansion/react-native-reanimated), by Software Mansion, licensed under [MIT](https://github.com/software-mansion/react-native-reanimated/blob/master/LICENSE)
- [react-native-render-html](https://github.com/meliorence/react-native-render-html), by Pierre-Marc Airoldi, licensed under [MIT](https://github.com/meliorence/react-native-render-html/blob/master/LICENSE)
- [react-native-safe-area-context](https://github.com/th3rdwave/react-native-safe-area-context), by Th3rd Wave, licensed under [MIT](https://github.com/th3rdwave/react-native-safe-area-context/blob/main/LICENSE.md)
- [react-native-screens](https://github.com/software-mansion/react-native-screens), by Software Mansion, licensed under [MIT](https://github.com/software-mansion/react-native-screens/blob/main/LICENSE)
- [react-native-svg](https://github.com/react-native-svg/react-native-svg), by React Native Community, licensed under [MIT](https://github.com/react-native-svg/react-native-svg/blob/main/LICENSE)
- [react-native-tab-view](https://github.com/satya164/react-native-tab-view), by Satya Sahoo, licensed under [MIT](https://github.com/satya164/react-native-tab-view/blob/main/LICENSE)
- [react-native-url-polyfill](https://github.com/charpeni/react-native-url-polyfill), by Henri CHARPENTIER, licensed under [MIT](https://github.com/charpeni/react-native-url-polyfill/blob/main/LICENSE)
- [react-native-vector-icons](https://github.com/oblador/react-native-vector-icons), by Joel Arvidsson (aka oblador), licensed under [MIT](https://github.com/oblador/react-native-vector-icons/blob/master/LICENSE)
- [react-native-web](https://github.com/necolas/react-native-web), by Nicolas Gallagher, licensed under [MIT](https://github.com/necolas/react-native-web/blob/main/LICENSE)
- [react-native-wifi-reborn](https://github.com/JuanSeBestia/react-native-wifi-reborn), by Juan Sebastian Saborio, licensed under [MIT](https://github.com/JuanSeBestia/react-native-wifi-reborn/blob/main/LICENSE)
- [react-i18next](https://github.com/i18next/react-i18next/tree/master), by i18next, licensed under [MIT](https://github.com/i18next/react-i18next/blob/master/LICENSE)

---

The charts follow the design of the charts in [Home Assistant](https://www.home-assistant.io) ([frontend](https://github.com/home-assistant/frontend), licensed under [Apache 2.0](https://github.com/home-assistant/frontend/blob/dev/LICENSE.md)): chart kinds per kind of data, period buttons and rolling periods, several series per chart, return below the zero line, min–max bands, zoom gestures, diagnostic measurements under a fold, comparison with the previous period and long-term means per hour. The ideas were re-implemented; no Home Assistant code is included. See [docs/graphs.md](docs/graphs.md#credits).

---

This `README` uses [badges](https://github.com/badges/shields/blob/master/LICENSE), by [Shield.io](https://github.com/badges), licensed under [CC0 v1.0 Universal](https://github.com/badges/shields/blob/master/LICENSE)

### AI assistance

Since November 2026, parts of the maintenance of this repository have been done with [Claude Code](https://claude.com/claude-code) (Anthropic), under the author's direction and review. Commits made this way carry a `Co-Authored-By: Claude …` trailer. The author remains responsible for all content.
