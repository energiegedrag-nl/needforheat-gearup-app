## [4.14.1](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.14.0...v4.14.1) (2027-01-02)


### Bug Fixes

* show new chart texts of a firmware the same day, also in the list of latest measurements ([501a275](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/501a2756e4fff100fd13ddadbb9e7342a3f98912))

# [4.14.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.13.1...v4.14.0) (2027-01-02)


### Features

* **charts:** show categories as coloured bars with a legend ([701f1a2](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/701f1a20d1db202f7b2b4a384b6e0fd56e076382))

## [4.13.1](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.13.0...v4.13.1) (2026-12-31)


### Bug Fixes

* **app:** time of the last update on the data sources screen ([e0cc056](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/e0cc056b8c2f412b898ea9b0a6363d25b74e1ad7))

# [4.13.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.12.0...v4.13.0) (2026-12-29)


### Bug Fixes

* **android:** keep prebuilt x86 libraries out of the APK too ([36272dd](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/36272dd136dfff7e7c3adcaf5da1e1f604301a51))
* **charts:** mark a gap within one bar too ([d0ee89f](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/d0ee89f47f2e093dc267bcaa6efcfcf7cceb5c74))
* **devices:** follow the upload interval a device reports, after each upload ([7365a34](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/7365a342d122b9abc206a1701e0f8a4e2ace7baf))
* **measurements:** show the measurements of a replaced device, refresh what it measures, DSMR version is no percentage ([8c939f5](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/8c939f5e9bf1b8b431a382045478a1e38f0add57))
* **units:** no exception for version numbers; the P1 reader sends dsmr_version__cat ([e59e660](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/e59e660e8a9cedb1d1cf9116be719f9014b87ff9))


### Features

* **charts:** move bar charts up and down with two fingers, as lines ([4271563](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/427156361ff305252c05022e977681c690b8d58c))
* **charts:** spread the use of a meter over a gap in its readings ([32839bb](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/32839bbb5a72814671f939454f7c27778ef5aee5))
* **provisioning:** say that the module is still off when its info QR code is scanned ([b195221](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/b195221b3c08ce15154c68ef26729003b39f0c05))


### Performance Improvements

* **android:** smaller APK (no x86, no development client, shrunk code, fewer fonts) ([87121fc](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/87121fcc4327a5c6a05970a2115ed1e0cacfdf76))

# [4.12.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.11.0...v4.12.0) (2026-12-20)


### Bug Fixes

* **invitation:** types of the switch question ([e72e5f0](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/e72e5f053f0111f93c3c6bf9cf9b183177ed1df8))


### Features

* **info:** details for the help desk, and ask before switching accounts ([21b4339](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/21b43393690608e856dc953ab77c7d301e88e663))
* **invitation:** short invitation codes, and say when this phone has lost access ([75de176](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/75de1769ddcd74a59f5c93c886baad5ecb9d0335))

# [4.11.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.10.0...v4.11.0) (2026-12-20)


### Features

* **charts:** zoom and move with two fingers, in time and in value at once ([3bfaa78](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/3bfaa78f9650d875cdc6e90539f85befad1237d4))

# [4.10.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.9.0...v4.10.0) (2026-12-20)


### Bug Fixes

* **ios:** config-plugin van MapLibre (nodig op iOS voor MLRN.post_install); expliciete modules weer aan ([be005a2](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/be005a28dfd54f7e8a949a233dae7f80eadd3748))
* **provision:** device list refreshed after the first measurement ([8d735ac](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/8d735acda5093be0bffb97ca9598e26235e51770))
* **provision:** stay on the fourth tick; back to the data sources, never the manual ([ab778b2](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/ab778b28e9b4a98d70717eb2e9d09da82900b681))


### Features

* **invitation:** opening or scanning a used invitation again is harmless; clear reasons when it fails ([2a8c1b5](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/2a8c1b53fa3f797520b80ef7afe3aaecec2fe049))
* uitnodiging na installatie: install referrer (Google Play) en uitnodiging scannen in de app ([b005459](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/b005459ba67d36de49a3658d847c8e343b0400bc))

# [4.9.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.8.0...v4.9.0) (2026-12-18)


### Features

* **building-profile:** take the home from the data bucket; remove the old path ([17e0e39](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/17e0e3958c6db77fdab6846fc16f97b83e7b7817))
* **databuckets:** read the home from a data bucket ([39936a0](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/39936a03c3860dd371ec1ba84996d3897ee20ad7))
* **databuckets:** typed addresses, the address at a map point, downloading ([b00a1de](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/b00a1de2d41c3871a461fca508a48f4b87d2d1df))

# [4.8.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.7.2...v4.8.0) (2026-12-16)


### Bug Fixes

* a failed refresh keeps the last known data; answered energy queries do not go stale ([6b202f4](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/6b202f42366ead4619540a9475273f873dd4f5ab))
* **charts:** a failed refresh keeps the charts; current charts are kept between app starts ([476cff7](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/476cff76a30a3dac1b91fc66722e83682eff0edb))
* **measurements:** the screen works from the saved cache while the server is down ([3a7c672](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/3a7c672a99954d531cb1cfb399c7b6e5135e133d))


### Features

* back off while the server is unreachable (1, 2, 4 ... 30 min) ([adadc58](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/adadc58a676c8f0c895884fce161134474cae50a))
* **devices:** "over" in the upload ring, so it reads as a countdown ([eb1a3c8](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/eb1a3c85c27409a684aab0e4bf8dd8745146e1e0))

## [4.7.2](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.7.1...v4.7.2) (2026-12-15)


### Bug Fixes

* a bucket's mean is never drawn after its last measurement; a timeline's last state ends at the last reading ([#94](https://github.com/energiegedrag-nl/needforheat-gearup-app/issues/94)) ([766efe5](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/766efe51c4902ee876bf41c54144b4520f26a69d))

## [4.7.1](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.7.0...v4.7.1) (2026-12-13)


### Bug Fixes

* screens follow new uploads and the clock; charts follow pinch and drag without lag ([#92](https://github.com/energiegedrag-nl/needforheat-gearup-app/issues/92)) ([b9bf170](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/b9bf1703eddca4adffb8deffee3debf30f6f6070)), closes [#93](https://github.com/energiegedrag-nl/needforheat-gearup-app/issues/93)

# [4.7.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.6.0...v4.7.0) (2026-12-13)


### Features

* graphs with server means, charts.json per device type, compare periods and devices ([#89](https://github.com/energiegedrag-nl/needforheat-gearup-app/issues/89)) ([75ede0d](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/75ede0d6121c330fbb27519944dd6e394a24f475))

# [4.6.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.5.0...v4.6.0) (2026-12-12)


### Features

* rolling periods, several series per chart, main charts first ([#88](https://github.com/energiegedrag-nl/needforheat-gearup-app/issues/88)) ([af0d293](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/af0d2932820a022dcac0e0e9f4482995f138f7fd))

# [4.5.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.4.0...v4.5.0) (2026-12-12)


### Features

* charts in the spirit of Home Assistant (period buttons, pinch-zoom, meter bars) ([#87](https://github.com/energiegedrag-nl/needforheat-gearup-app/issues/87)) ([3716b22](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/3716b22a9415ddefa7f546c10101bfb2d800f1f3))

# [4.4.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.3.0...v4.4.0) (2026-12-05)


### Bug Fixes

* **intervals:** comment closed early by a cron expression ([4108cb7](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/4108cb7b8eeabefb2476819fe0cb79c4919b0ef8))
* **intervals:** next upload and Late in the device's own rhythm, not at cron clock times ([51584cb](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/51584cb743f3e39f1e90551c60768bc39d83562d))
* **intervals:** uploads at the clock times of the upload schedule, as the firmware will send them ([39dde20](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/39dde2012f0ac6cb8e883484667cf57cc5c807fa))
* **list:** pulling down also refreshes the data source names, battery and intervals ([54d5d7a](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/54d5d7ae0eb76300de0731100afea8e4951d4e08))
* **manual:** show the manual error instead of the server's error page ([37ec710](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/37ec71087db72dd6bd9332523f14c77eec938c10))
* **provision:** after pairing, refresh only the device list, not the activation screen's device query ([6501e7b](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/6501e7b38febee5fc11e166be7097f51c03e731a))


### Features

* **battery:** show how long a device's battery lasts, warn and notify when a day or less is left ([5c722b2](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/5c722b2e917e04b61387e8a74f8a7824db3a6a1c))
* **intervals:** expect each device at its own reported intervals and offset; say when data is expected after a missed upload; refresh the list after pairing ([ea75a42](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/ea75a4233f88e4110d5e6ec9c4f60e91488ccd4b))
* **intervals:** show measurement and upload interval separately, and when newer data is expected ([d52296d](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/d52296d64fd83b16145f08030e7e56150a214682))
* **list:** one compact row of icons for a device instead of three sentences ([41b396e](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/41b396ed31973dd47b11c75a6d100c2d0170506f))
* **list:** the ruler (Material "straighten") for measuring, as on the device; order: measure, send, sent, battery ([13d948a](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/13d948a2984a5de7f580c437788b5834e0787486))

# [4.3.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.2.0...v4.3.0) (2026-11-29)


### Bug Fixes

* koppen in handleidingen in de app-lettertypen (zoals de titels op andere schermen) ([378660b](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/378660b0a16efb0cc7434635f5080c7bf5bd3158))
* merkbanner in de app over de volle breedte en volledig gevuld, zoals op het web ([5a52aff](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/5a52affe978e10f8b89bd48496c7b63bb4ba4d97))
* merkverloop meet zich op en vult de hele banner, ook achter de titel ([a19ef8b](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/a19ef8b3d82ca24b3d67fbb45ac43cb1eec1f3ee))
* titel van de handleiding als platte tekst zonder tagresten (CodeQL) ([1466da6](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/1466da6ee9d482b4e91648044aa82d2338915a99))


### Features

* handleidingen in de app openen met de merkbanner, zoals op het web ([568748f](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/568748f7557931ca1df7c124d57ed4461f1bf121))

# [4.2.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.1.2...v4.2.0) (2026-11-28)


### Features

* handleidingen in licht/donker van de app; voortgang boven status op Databronnen ([828136f](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/828136f391bcf2d69de00087ab98a7578a401204))

## [4.1.2](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.1.1...v4.1.2) (2026-11-28)


### Bug Fixes

* FAQ in de taal van de app, niet die van de telefoon ([beff52a](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/beff52a722160234fb5fb956cbac94309297ecd8))

## [4.1.1](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.1.0...v4.1.1) (2026-11-28)


### Bug Fixes

* weerzone tweede keer veel te ver ingezoomd ([a11ea33](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/a11ea332c87c8218fbe36e6ec02c68aa84d0fa44))

# [4.1.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v4.0.0...v4.1.0) (2026-11-28)


### Bug Fixes

* geen tijdzone achter de verzenddatum van de weerzone ([adca366](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/adca36650f10591e87001d78c3db890592e27506))
* underlayColor bestaat niet op ListItem.Swipeable ([4a7e24d](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/4a7e24dae5ca7aba15771ea6948768b073a31c7c))


### Features

* brand.json als enige plek voor de huisstijl ([0165206](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/0165206237a37d034fb2026312f3953f6c3ac811))
* kortere kop op schermen met verzonden gegevens ([f64676f](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/f64676fabb371f0ae76e415394a3a269c387c4b8))
* Volt-ontwerp met licht en donker thema ([24aacda](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/24aacda0683412afea196b05a98ff4a39cd70333))

# [4.0.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v3.8.0...v4.0.0) (2026-11-27)


### Bug Fixes

* bottom sheet refs typed as BottomSheetModalMethods (bottom-sheet 5.2) ([d2559ab](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/d2559abedb351ad8a7ac6c0d007e087f0ec28097))
* **deps:** drop the unused @react-native-vector-icons/ionicons ([f1d8d32](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/f1d8d32aa4d868b1654bd36d8b28ac407e9a3eed))
* typecheck, lint and expo-doctor on Expo SDK 54 ([84b1333](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/84b1333bcf7879bb5b50289dbe5cdb25c1ea0a24))
* types and APIs after React 19, RN 0.81 and the library upgrades ([5e12617](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/5e1261763130a4adf7fb68d815f7256e5eac936b))


### Features

* Expo SDK 54, React Native 0.81 and Android 16 (API 36) ([22bcfcd](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/22bcfcdfa99c90445f475594c631b16cdb166c3a))


### BREAKING CHANGES

* Android 6 (API 23) is no longer supported; the app now needs Android 7
(API 24) or newer. The minimum iOS version rises to 15.1 (Expo SDK 54).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01JjieB2cnz3zJsMRgxVcgeS

# [3.8.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v3.7.0...v3.8.0) (2026-11-25)


### Bug Fixes

* feedback on the 3.7.0 APK (timeline text, map start, refresh, explanation) ([76d1d6b](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/76d1d6b3629ad19154d52817ecc26fa60b89e35d))


### Features

* **energy-query:** the question at once, its explanation behind a question mark in the header ([59c3900](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/59c39003811c2891b2992d1d4b6096d90aa72123))

# [3.7.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v3.6.0...v3.7.0) (2026-11-25)


### Features

* **look:** neutral energiegedrag.nl look instead of the Windesheim style ([d61f27c](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/d61f27cd72f0431cab71b19eca47edfc29929f86))

# [3.6.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v3.5.0...v3.6.0) (2026-11-25)


### Features

* **timeline:** numbered circles for steps not started; progress bar for slow steps ([7acab16](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/7acab16bcbbe311ac860798008f151f774ef93df))
* **weather-location:** show the time zone that is sent with the weather zone ([6786bed](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/6786bedee4d5596c59177abcd86ce8a63e2c4c91))

# [3.5.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v3.4.0...v3.5.0) (2026-11-25)


### Features

* **energy-query:** show what an energy query sent, and when ([5168595](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/5168595e6299bcaf5649bbefaca6f3e0bcc5de9d))
* **energy-query:** time zone with the weather zone, τ with the heat signature ([0172f72](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/0172f72fa8dc20347ec36c8fd066175cc1721430))
* **signature:** a wall between garages makes no neighbours (3DBAG LoD1.3) ([cb047ef](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/cb047efd0d06119e69158b6a388f27a8e76e0d6f)), closes [anonymate-nl/anonymate#96](https://github.com/anonymate-nl/anonymate/issues/96)
* **uploaded:** display names from the server, and the latest measurements of a device ([d0fcb6a](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/d0fcb6ad98c680736650ff6ba8a338f045a5e6ed))
* **uploaded:** thermal inertia τ = C/H, and H, C, τ, A_sol, A_inf first ([9ebf171](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/9ebf171a6d9b717db351728047156210a65d5b7b))
* **uploaded:** use τ from the server when it is there ([7afc393](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/7afc39391d510deb2fed15ad73e2773817d6fd5e))
* **weather-zone:** show the sent cell as about a tenth of the map ([058df1c](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/058df1cb329006ffa4276e07a15ecbaf01c7264b))

# [3.4.0](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v3.3.2...v3.4.0) (2026-11-21)


### Bug Fixes

* **building-profile:** timeline one step at a time ([3f07c07](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/3f07c0734dc63b8586bacfcaa675a01219b87961))
* no false "could not update", names cached, refresh after 5 minutes ([657bc54](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/657bc5484c98b41991a42f29bbaf445590e04d53))
* **provisioning:** no red Wi-Fi step when the device went online; reconnect once when a scan fails ([d0d0f09](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/d0d0f09df912e7ca85d4c442bb843a0f72fb3f45)), closes [#34](https://github.com/energiegedrag-nl/needforheat-gearup-app/issues/34)


### Features

* **building-profile:** A_sol per façade orientation, dwelling type from the neighbours, qv10, heat island ([ba41726](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/ba417260abbcbf9122468a1d38570dfdeb19d593))
* show the last known data at once and say when new data is being fetched ([8d7e55c](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/8d7e55ce85324357f406d7e583997f12012b2a50))

## [3.3.2](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v3.3.1...v3.3.2) (2026-11-21)


### Bug Fixes

* **provisioning:** fresh Bluetooth session, clear error per phase ([5f8c6be](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/5f8c6be62bf0848b06b60a3864588e2ae3d11106))

## [3.3.1](https://github.com/energiegedrag-nl/needforheat-gearup-app/compare/v3.3.0...v3.3.1) (2026-11-20)


### Bug Fixes

* **i18n:** map phone locale to nl-NL/en-US ([388323a](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/388323aaef3ef7ce1b79229d99b3db88061b7624))
* **provisioning:** no false Wi-Fi error after pairing; step words match the device ([ef83e63](https://github.com/energiegedrag-nl/needforheat-gearup-app/commit/ef83e634321df2465bc82d2ed617fb07eeccb013)), closes [#50](https://github.com/energiegedrag-nl/needforheat-gearup-app/issues/50)

# [3.3.0](https://github.com/energietransitie/needforheat-gearup-app/compare/v3.2.0...v3.3.0) (2024-06-25)


### Bug Fixes

* wrong error message ([8cf1063](https://github.com/energietransitie/needforheat-gearup-app/commit/8cf106332f8aa600b6e97a34d3cbb1bbdb7134a3))


### Features

* improved address selection for the other query too ([17ae359](https://github.com/energietransitie/needforheat-gearup-app/commit/17ae35911cfc84b0af183c153283ed200b1a1ea5))
* improved selection for weatherinterpolation ([8571fd6](https://github.com/energietransitie/needforheat-gearup-app/commit/8571fd6ed22f91e1ff8f957504cccead5164052b))

# [3.2.0](https://github.com/energietransitie/needforheat-gearup-app/compare/v3.1.0...v3.2.0) (2024-06-12)


### Bug Fixes

* add margins to explanation and improve snappoints ([4abf449](https://github.com/energietransitie/needforheat-gearup-app/commit/4abf44974d998ffa2d2a1341a1ecaac28b184fdc))
* backslashes in ios project ([8684ea5](https://github.com/energietransitie/needforheat-gearup-app/commit/8684ea50db111f4a60bbbaab1b50bc6c94644e02))
* missing plist key resulting in iOS fault ([5871588](https://github.com/energietransitie/needforheat-gearup-app/commit/587158895d15727fbd8d61d354ea44264a5c6ff9))


### Features

* Dutch translations for PList Keys ([1be8a44](https://github.com/energietransitie/needforheat-gearup-app/commit/1be8a442979bbebb1baf55a97685241e561f2e02))

# [3.1.0](https://github.com/energietransitie/needforheat-gearup-app/compare/v3.0.0...v3.1.0) (2024-06-11)


### Features

* bump semantic release version up ([0a15d74](https://github.com/energietransitie/needforheat-gearup-app/commit/0a15d74363a70f66eb48fad8dd98e095cd035b55))
* bump semantic-release-react-native version up ([a079466](https://github.com/energietransitie/needforheat-gearup-app/commit/a079466a2b7634a0f89e36ed40fd3e662547d639))
* readd eslint ignore, also trigger new release? ([46b020f](https://github.com/energietransitie/needforheat-gearup-app/commit/46b020f2f49c15b10125d0eaddd8d9be99c2bc0f))
* try to fix semantics ([d9a9069](https://github.com/energietransitie/needforheat-gearup-app/commit/d9a906944b7b110905c3e70dd2b47efc5be8baff))

# [3.0.0](https://github.com/energietransitie/needforheat-gearup-app/compare/v2.11.0...v3.0.0) (2024-06-05)


### Bug Fixes

* added dynamic time fontsize ([834142b](https://github.com/energietransitie/needforheat-gearup-app/commit/834142b40a012d75e7dfac21451e1885283548eb))
* added formattime to the timeprogressbar ([d4d0dce](https://github.com/energietransitie/needforheat-gearup-app/commit/d4d0dce255ab5894f872cba3a05e97ac49375674))
* bluetooth message adjusted ([89eafff](https://github.com/energietransitie/needforheat-gearup-app/commit/89eafffd0434477d53a761d3c58b41fedfca5c1c))
* bluetooth message for iOS ([642eb67](https://github.com/energietransitie/needforheat-gearup-app/commit/642eb67ed3792ad52a1f113de0d5deb6082ea767))
* Bluetooth permission solved with button ([05c94a0](https://github.com/energietransitie/needforheat-gearup-app/commit/05c94a0d49a2f1fc8c1e9186c2592d8d98e1dd7b))
* comment removed in the code ([030e07e](https://github.com/energietransitie/needforheat-gearup-app/commit/030e07e6e0da2cbf785ca4181daad7c056e1d88a))
* fix bluetooth permission ([b125cec](https://github.com/energietransitie/needforheat-gearup-app/commit/b125cec6f4415f1fe129b3b4b9869d716cd21522))
* open Wi-Fi no password needed ([37b37ab](https://github.com/energietransitie/needforheat-gearup-app/commit/37b37ab93b81b82631f78479f40264064371670e))
* removed console.log() message ([1915581](https://github.com/energietransitie/needforheat-gearup-app/commit/19155813f3c43bab2d0d8e8524bd4f61aca06355))
* removed dialog for iOS ([9ab623e](https://github.com/energietransitie/needforheat-gearup-app/commit/9ab623e608ea49bf142f737d40b54523d2929d00))
* time progressbar changed to circular progressbar ([6846a6e](https://github.com/energietransitie/needforheat-gearup-app/commit/6846a6e97e140ce2efe6dc44207d52c11618b85e))
* translation improved ([56384f8](https://github.com/energietransitie/needforheat-gearup-app/commit/56384f857676ad5afe8d6d6287a0d11c902d5e52))
* translation text adjusted ([bd25394](https://github.com/energietransitie/needforheat-gearup-app/commit/bd25394f675d6183a67a93c8ce2806e9747afb54))


### Features

* change status dataSourceListItems ([bfc6fd9](https://github.com/energietransitie/needforheat-gearup-app/commit/bfc6fd992f84d4ce92b409eb86e6d0cbde5b711f))
* work on monitoring ([ffd9154](https://github.com/energietransitie/needforheat-gearup-app/commit/ffd91543ca61570a9b6e8d4784c6d4ea5682409c))


### Reverts

* Revert "Refactor: Rename bundleidentifier to needforheat" ([69743f5](https://github.com/energietransitie/needforheat-gearup-app/commit/69743f5c2d776a38148a89e4f34ab3300aa04357))

# [2.11.0](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.10.2...v2.11.0) (2023-11-27)


### Features

* target production manual links ([8cb1dfd](https://github.com/energietransitie/twomes-app-needforheat/commit/8cb1dfd552b45d4ec0492d39dfcb8e708b95a6cd))

## [2.10.2](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.10.1...v2.10.2) (2023-11-24)


### Bug Fixes

* changed info to faq to get the correct url in the app ([f0bd36c](https://github.com/energietransitie/twomes-app-needforheat/commit/f0bd36c8ea7b6743d2eb53f93ab40b7f11fd2b04))
* possibility that resolvedLanguage is undefined ([6ad485c](https://github.com/energietransitie/twomes-app-needforheat/commit/6ad485cf19774e3a0c8189b618e2fb18617d127a))

## [2.10.1](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.10.0...v2.10.1) (2023-11-23)


### Bug Fixes

* Back button not showing on Android and IOS on the add online data source screen. ([455e5ce](https://github.com/energietransitie/twomes-app-needforheat/commit/455e5ce9c18067b494767fa16f8db8483d2e73a2))
* deviceList no data received not updating on Homepage when user navigates from ProvisionScreen to HomeScreen ([4ff0827](https://github.com/energietransitie/twomes-app-needforheat/commit/4ff082712f0cb21671fc60aae1a50d83ac2da40d))
* FAQ url not working for uninvited users using the app. ([baeb79e](https://github.com/energietransitie/twomes-app-needforheat/commit/baeb79ec6042d5fdfd6bbefd0e19ea8f93d6cea1))
* Manual text is no longer cut off on the screen and text got equal padding on both sides. ([51ecffa](https://github.com/energietransitie/twomes-app-needforheat/commit/51ecffab8d167e27be628e5332d7e473358c18df))
* Overlap deviceList text with circle menu ([82ba8d3](https://github.com/energietransitie/twomes-app-needforheat/commit/82ba8d335022227514c2f2ca505c2afcfca32160))
* privacy policy language header ([7011e30](https://github.com/energietransitie/twomes-app-needforheat/commit/7011e30cd2435c1f4b8726d73e39889fc111ce16))

# [2.10.0](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.9.3...v2.10.0) (2023-11-15)


### Bug Fixes

* add language based header for FAQ manual. ([36bc42c](https://github.com/energietransitie/twomes-app-needforheat/commit/36bc42c29e2b1871770094259ffbe8b4b48943bf))
* change faq to api url instead of hardcoded ([dac3d5d](https://github.com/energietransitie/twomes-app-needforheat/commit/dac3d5d300b98fab0fe7f6c6d630084e35ca7280))
* upload date needs to be newer than time of reset ([01c8b4e](https://github.com/energietransitie/twomes-app-needforheat/commit/01c8b4e4b74b182ac89557c9dbc1b0a1fd8fcf77))


### Features

* Enelogic is now available in the device list, and when Enelogic is connected, the user is automatically directed to the device screen. ([826c056](https://github.com/energietransitie/twomes-app-needforheat/commit/826c056addf870df2af9fff592fcd2a4394249b3))

## [2.9.3](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.9.2...v2.9.3) (2023-11-07)


### Reverts

* Revert "fix: remove iPad and Mac build targets." ([284957c](https://github.com/energietransitie/twomes-app-needforheat/commit/284957c85a02b86dce0d7c12785310523ed49de9))

## [2.9.2](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.9.1...v2.9.2) (2023-10-27)


### Bug Fixes

* bugs, works on iOS ([dd5c2cb](https://github.com/energietransitie/twomes-app-needforheat/commit/dd5c2cbd9371674ab45b4e474c3f2778eba924e8))
* changed the formatting for NL and English last seen and also 4 tick page the date the device is connected ([1530d95](https://github.com/energietransitie/twomes-app-needforheat/commit/1530d95f347343fd5637c56baf9cd54c95f76c4c))
* CSS changes made when device is not found the css is still fine ([42db3a0](https://github.com/energietransitie/twomes-app-needforheat/commit/42db3a0496c8bc467516da0dbf95ab0b29158f73))
* device names on measurement screens now gives the user-friendly names, aswell as on the DeviceBottomSheet where user can select other devices ([a06d71b](https://github.com/energietransitie/twomes-app-needforheat/commit/a06d71b4fc00808feb239be30697b1d8614c62ba))
* enelogic was not connecting because no record in the database. ([4904d13](https://github.com/energietransitie/twomes-app-needforheat/commit/4904d13dbb240a199c8710e40ae14fb9bd16eb8b))
* feedback on formatting implemented ([eb946f6](https://github.com/energietransitie/twomes-app-needforheat/commit/eb946f689ad5bdc5c9db869cc18b8db1d0232b2f))
* fixed that title was wrong for language NL ([4922f27](https://github.com/energietransitie/twomes-app-needforheat/commit/4922f271391ccc64393e988c89aa5f6eb4832c3c))
* forgot , at provision screen ([b77f5bc](https://github.com/energietransitie/twomes-app-needforheat/commit/b77f5bc1e65c710853456fe6e1c4ef244d5d123a))
* latest fix for formatting checked with Nick van Ravenzwaaij ([26861e5](https://github.com/energietransitie/twomes-app-needforheat/commit/26861e5a0e10dc6b6fec7f798def2b1d896d6a5e))
* Names when connecting are changes they are now the correct names we wan' to show based on language ([74cd49f](https://github.com/energietransitie/twomes-app-needforheat/commit/74cd49f907abf150c5de289eaca534117564eecd))
* remove iPad and Mac build targets. ([0aa5723](https://github.com/energietransitie/twomes-app-needforheat/commit/0aa57239382cb85bd67bd208eaf444e5dc4f1981))
* remove opening external link pop-up when opening faq at ? when clicking on device, also removed  session_token from settings screen ([8cc38dc](https://github.com/energietransitie/twomes-app-needforheat/commit/8cc38dc85f7f27a37533a1e4e4bddf615dc65aac))
* removed MANUAL_URL from env and added in constants this should fix the problem loading in the URL's ([6bc56c5](https://github.com/energietransitie/twomes-app-needforheat/commit/6bc56c5f7d1ca31482fd4e83a1c508de94e7a06d))
* removed the cancel button when already connected with Enelogic we don't need to show this, when not connected we add this option ([b26e4e1](https://github.com/energietransitie/twomes-app-needforheat/commit/b26e4e19019cd30e1c598b5434f0ecb276daf932))
* Small padding for manuals and also removed connecting with enelogic from settings screen ([4c7c960](https://github.com/energietransitie/twomes-app-needforheat/commit/4c7c960298bc52957b760b3113d523585b294d88))
* Use device type display name instead of name in GUI ([4720aa5](https://github.com/energietransitie/twomes-app-needforheat/commit/4720aa53e60bd3ffbb6302e3af85612c08afd6a5))


### Reverts

* Revert "Merge remote-tracking branch 'origin/Improve_UI_Flow' into fix_back_button_on_connect_wifi_screen" ([7c56dd6](https://github.com/energietransitie/twomes-app-needforheat/commit/7c56dd646933569de31017694776dd4067ac6be8))

## [2.9.2](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.9.1...v2.9.2) (2023-10-20)


### Bug Fixes

* bugs, works on iOS ([dd5c2cb](https://github.com/energietransitie/twomes-app-needforheat/commit/dd5c2cbd9371674ab45b4e474c3f2778eba924e8))
* CSS changes made when device is not found the css is still fine ([42db3a0](https://github.com/energietransitie/twomes-app-needforheat/commit/42db3a0496c8bc467516da0dbf95ab0b29158f73))
* fixed that title was wrong for language NL ([4922f27](https://github.com/energietransitie/twomes-app-needforheat/commit/4922f271391ccc64393e988c89aa5f6eb4832c3c))
* remove iPad and Mac build targets. ([0aa5723](https://github.com/energietransitie/twomes-app-needforheat/commit/0aa57239382cb85bd67bd208eaf444e5dc4f1981))
* Small padding for manuals and also removed connecting with enelogic from settings screen ([4c7c960](https://github.com/energietransitie/twomes-app-needforheat/commit/4c7c960298bc52957b760b3113d523585b294d88))
* Use device type display name instead of name in GUI ([4720aa5](https://github.com/energietransitie/twomes-app-needforheat/commit/4720aa53e60bd3ffbb6302e3af85612c08afd6a5))

## [2.9.1](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.9.0...v2.9.1) (2023-08-11)


### Bug Fixes

* downgrade rn-gesture-handler and reanimated ([80122e7](https://github.com/energietransitie/twomes-app-needforheat/commit/80122e726b992bb151fe2064ecf1624906da1f97))

# [2.9.0](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.8.1...v2.9.0) (2023-08-11)


### Bug Fixes

* update rn-gesture-handler and reanimated ([d911025](https://github.com/energietransitie/twomes-app-needforheat/commit/d911025451e0ed4bb5a14f8f6349c2c8bfa1ea74))


### Features

* add icons to connect and cancel buttons ([53024f1](https://github.com/energietransitie/twomes-app-needforheat/commit/53024f14931ff0732df231e6a786c80a35a22cfc))
* change icon of connect button to QR-code ([a76d33f](https://github.com/energietransitie/twomes-app-needforheat/commit/a76d33fb8cddb3ffdd40a5f4d33f885c14569cff))
* update links ([bdfa254](https://github.com/energietransitie/twomes-app-needforheat/commit/bdfa254ecebe70a9c53945d7235ace0f4dc4b18d))

## [2.8.1](https://github.com/energietransitie/twomes-app-needforheat/compare/v2.8.0...v2.8.1) (2023-07-11)


### Bug Fixes

* change CO2 to CO₂ in translations ([dc22f57](https://github.com/energietransitie/twomes-app-needforheat/commit/dc22f57cf8cc406bd248f14911449cb526691a6e))

# [2.8.0](https://github.com/energietransitie/NeedForHeat-app/compare/v2.7.0...v2.8.0) (2023-06-14)


### Features

* release new version ([394bfc1](https://github.com/energietransitie/NeedForHeat-app/commit/394bfc1960e8bc92b85ba60665120a224b6dc244))

# [2.7.0](https://github.com/Need-for-Heat/need-for-heat/compare/v2.6.4...v2.7.0) (2023-06-06)


### Bug Fixes

* no devices translations ([981b69a](https://github.com/Need-for-Heat/need-for-heat/commit/981b69ad7292f349125eedfba48606b35b997bb5))
* translations ([9262f49](https://github.com/Need-for-Heat/need-for-heat/commit/9262f49a3e06d6e5e011f646e8a5a89ddbf78f9f))


### Features

* rename app to NeedForHeat ([9121d64](https://github.com/Need-for-Heat/need-for-heat/commit/9121d64bfeccc39817f1c526a5080f99205a2e4b))
* translate property names ([6e34b78](https://github.com/Need-for-Heat/need-for-heat/commit/6e34b789159fabd1b00505bff2645dea9d52131c))

## [2.6.4](https://github.com/Need-for-Heat/need-for-heat/compare/v2.6.3...v2.6.4) (2023-06-02)


### Bug Fixes

* **ios:** update Podfile.lock ([45a7b93](https://github.com/Need-for-Heat/need-for-heat/commit/45a7b9300d12e0274b88ff6f89eafe0295c48321))

## [2.6.3](https://github.com/Need-for-Heat/need-for-heat/compare/v2.6.2...v2.6.3) (2023-06-02)


### Bug Fixes

* yarn resolutions ([823720b](https://github.com/Need-for-Heat/need-for-heat/commit/823720b8036aee49d8bad8cd7d1671faa2b97da6))

## [2.6.2](https://github.com/Need-for-Heat/need-for-heat/compare/v2.6.1...v2.6.2) (2023-06-02)


### Bug Fixes

* yarn resolutions ([55d6b7e](https://github.com/Need-for-Heat/need-for-heat/commit/55d6b7e5162d903b245a932a9e785bcf52f2b9b9))

## [2.6.1](https://github.com/Need-for-Heat/need-for-heat/compare/v2.6.0...v2.6.1) (2023-06-02)


### Bug Fixes

* pin dependency version ([9cf0519](https://github.com/Need-for-Heat/need-for-heat/commit/9cf05192e0f0490d13ad538c69a3f8404477d026))

# [2.6.0](https://github.com/Need-for-Heat/need-for-heat/compare/v2.5.0...v2.6.0) (2023-06-02)


### Bug Fixes

* refresh application upon activation ([#96](https://github.com/Need-for-Heat/need-for-heat/issues/96)) ([9a8271a](https://github.com/Need-for-Heat/need-for-heat/commit/9a8271a6e9a0c0fe89b54750edf1a803765155a6))
* wifi password input ([#95](https://github.com/Need-for-Heat/need-for-heat/issues/95)) ([e3c424c](https://github.com/Need-for-Heat/need-for-heat/commit/e3c424c4d7191cd633f8486bfc4a879f00c3b13a))
* **wip:** remove device name from manual ([cfd7c86](https://github.com/Need-for-Heat/need-for-heat/commit/cfd7c864c78cfd51da50d94f167dea73dc146f52))


### Features

* cloud feeds ([#97](https://github.com/Need-for-Heat/need-for-heat/issues/97)) ([6f073ba](https://github.com/Need-for-Heat/need-for-heat/commit/6f073bab9f8bc8fbd307c9f8a548d10a08264314))
* measurement graphs ([#83](https://github.com/Need-for-Heat/need-for-heat/issues/83)) ([1db1c62](https://github.com/Need-for-Heat/need-for-heat/commit/1db1c62557bc0cfcd54e37bf2fac2467daea890d))

# [2.5.0](https://github.com/Need-for-Heat/need-for-heat/compare/v2.4.1...v2.5.0) (2023-05-17)


### Bug Fixes

* **android:** handle device connection failed event ([a0660b2](https://github.com/Need-for-Heat/need-for-heat/commit/a0660b21bd7d46b0a06b20437a78a47d04d57b36))
* apply suggestions [#88](https://github.com/Need-for-Heat/need-for-heat/issues/88) ([4d64cf1](https://github.com/Need-for-Heat/need-for-heat/commit/4d64cf1dd8d89d96b1ca511274fe1d0a7b742dcb))
* devices swipeable on content which does not exist ([49ffe5b](https://github.com/Need-for-Heat/need-for-heat/commit/49ffe5b4b2abd860c56e3796b35b4345802ec081))
* error message ([a7dcdd6](https://github.com/Need-for-Heat/need-for-heat/commit/a7dcdd6ef11b0a41b5d00b3f6b2d8c33abbcfe64))
* **ios:** enable hermes correctly ([c64363e](https://github.com/Need-for-Heat/need-for-heat/commit/c64363e68f90d1d7c3e279102d720b2dfe7f2b6b))
* qr scanner screen parameter types ([b5a60dc](https://github.com/Need-for-Heat/need-for-heat/commit/b5a60dcf5fb4c64d8f50688bb4b3b2cdcfa86d26))


### Features

* device overview translations ([e3ed866](https://github.com/Need-for-Heat/need-for-heat/commit/e3ed86624f024ddb404abb124c653c60304b7880))
* **wip:** device overview ([f836644](https://github.com/Need-for-Heat/need-for-heat/commit/f83664468db4547e8c7e69f1da64b20dd50519ed))

## [2.4.1](https://github.com/Need-for-Heat/need-for-heat/compare/v2.4.0...v2.4.1) (2023-05-12)


### Bug Fixes

* **ci:** build production versions ([b2306f3](https://github.com/Need-for-Heat/need-for-heat/commit/b2306f319ca787c1bcb1537da5e840e961a8845e))

# [2.4.0](https://github.com/Need-for-Heat/need-for-heat/compare/v2.3.0...v2.4.0) (2023-05-12)


### Bug Fixes

* dutch translation ([0de7a77](https://github.com/Need-for-Heat/need-for-heat/commit/0de7a77bb3e50b4c5d8a9b7c22f6042fa1417b97))
* infinite loop on activate device screen ([9529f5b](https://github.com/Need-for-Heat/need-for-heat/commit/9529f5b20335c95e548b9a9afabf977c73a46052))
* remove bottom padding of add device button on home screen ([0fffcf8](https://github.com/Need-for-Heat/need-for-heat/commit/0fffcf8f1b09d18aa8c0ebb652da75f9bce57180))


### Features

* device activation API v2 ([04996a7](https://github.com/Need-for-Heat/need-for-heat/commit/04996a70882067eeca3c8ae5d9de337f72091ea3))
* onboarding api v2 ([9ce65f9](https://github.com/Need-for-Heat/need-for-heat/commit/9ce65f9ecfefaf5295faa47cd4bd1fe967550bd5))
* provision api v2 ([fd99fde](https://github.com/Need-for-Heat/need-for-heat/commit/fd99fde83c36785df8bdcd888194ea57286994d5))
* show session token validation progress ([64db746](https://github.com/Need-for-Heat/need-for-heat/commit/64db746fc48e00cfaaffb15b0b3eb42aecbaa81a))
* **wip:** back handler ([b58ac33](https://github.com/Need-for-Heat/need-for-heat/commit/b58ac33eb86336c5cf6c8a9fcbae2597f9efae20))

# [2.3.0](https://github.com/Need-for-Heat/need-for-heat/compare/v2.2.1...v2.3.0) (2023-04-25)


### Bug Fixes

* make translation hook actually use default value ([30cbb31](https://github.com/Need-for-Heat/need-for-heat/commit/30cbb31365019bd643d2181b25e9884308f260cd))


### Features

* move settings screen ([8e80498](https://github.com/Need-for-Heat/need-for-heat/commit/8e8049830275d5ab3f580e63aa83c2ab91974d38))

## [2.2.1](https://github.com/Need-for-Heat/need-for-heat/compare/v2.2.0...v2.2.1) (2023-04-14)


### Bug Fixes

* manual content not loading ([a72fd13](https://github.com/Need-for-Heat/need-for-heat/commit/a72fd138e01e77e42724bb857b7ae28c64eb73ca))

# [2.2.0](https://github.com/Need-for-Heat/need-for-heat/compare/v2.1.0...v2.2.0) (2023-04-13)


### Bug Fixes

* added previously invited screen ([fbb216d](https://github.com/Need-for-Heat/need-for-heat/commit/fbb216d1f3d64850aff12c8bbcd7f5a51d43f8ab))
* app crash on bluetooth disabled alert ([1e75442](https://github.com/Need-for-Heat/need-for-heat/commit/1e754421dcfcae1863bc2a9d282a3b498e0decb5))
* bluetooth permission notification ([4efd0e4](https://github.com/Need-for-Heat/need-for-heat/commit/4efd0e43f4dcaae6cedaca5be530270030909ecf))
* check if status is not granted instead of blocked ([6d23243](https://github.com/Need-for-Heat/need-for-heat/commit/6d2324398fb281b02d00a7bad2dc505803673b2c))
* i18n useSuspense ([63a460a](https://github.com/Need-for-Heat/need-for-heat/commit/63a460a278a667bc90b86e30702a86fcf2363dc7))
* translation consistency ([#69](https://github.com/Need-for-Heat/need-for-heat/issues/69)) ([cac8510](https://github.com/Need-for-Heat/need-for-heat/commit/cac8510d877d3f6c53d29f949efb4d9a69b203fa))
* use correct bluetooth permission check ([335bb6b](https://github.com/Need-for-Heat/need-for-heat/commit/335bb6b6d29a2ca4c0b77786b8a95e43e0ee629c))


### Features

* add bluetooth permission explanation ([d497888](https://github.com/Need-for-Heat/need-for-heat/commit/d497888151680599a7273169f25b6fba644025d3))
* bluetooth permission translations ([97b0a83](https://github.com/Need-for-Heat/need-for-heat/commit/97b0a83df1ac3eb6cdeac3cebd469bae310262a8))
* improve wifi non happy flow ([42148d6](https://github.com/Need-for-Heat/need-for-heat/commit/42148d67b9f2d77a2fbbe4155f71b0c50e18a809))

# [2.1.0](https://github.com/Need-for-Heat/need-for-heat/compare/v2.0.2...v2.1.0) (2023-04-06)


### Bug Fixes

* don't wait for builds to complete on EAS Build action ([f7c1cf9](https://github.com/Need-for-Heat/need-for-heat/commit/f7c1cf97bdc4584e5dcb54d46448f178aca57a69))
* iOS deployment target for React-Codegen ([2c93fc9](https://github.com/Need-for-Heat/need-for-heat/commit/2c93fc929d6c59f40b5abc50574064b9e58bda33))
* timeline items width ([6c9f22b](https://github.com/Need-for-Heat/need-for-heat/commit/6c9f22b219b23684dee5c306a84e346fad03bee7))


### Features

* wifi connect bottom sheet translations ([b7e3b6e](https://github.com/Need-for-Heat/need-for-heat/commit/b7e3b6e50f65b57bb316799f274f04d151231dcd))
* wifi network password plaintext toggle ([458bc39](https://github.com/Need-for-Heat/need-for-heat/commit/458bc39db8b88d751f1a686060f77a6251698a11))
* **wip:** add bottom sheet ([87c3e3e](https://github.com/Need-for-Heat/need-for-heat/commit/87c3e3ef894b944498bd53a39ced24de72ff9677))
* **wip:** add settings screen ([fad4f77](https://github.com/Need-for-Heat/need-for-heat/commit/fad4f776d3480671cdf3c79fed7d23625bf56d7d))
* **wip:** add settings screen ([189aa71](https://github.com/Need-for-Heat/need-for-heat/commit/189aa718cbcf8b74055bd3d290694ca9772b7afa))
* **wip:** add settings screen ([51bbede](https://github.com/Need-for-Heat/need-for-heat/commit/51bbedebb5cd74019c60c56a9eaf5772ea711e79))
* **wip:** add settings screen ([329b582](https://github.com/Need-for-Heat/need-for-heat/commit/329b582f04b543fe205ceb2702b59037facaec6a))

## [2.0.2](https://github.com/Need-for-Heat/need-for-heat/compare/v2.0.1...v2.0.2) (2023-03-30)


### Bug Fixes

* **ios:** Firebase Dynamic Links ([6d5f8d0](https://github.com/Need-for-Heat/need-for-heat/commit/6d5f8d0a325e2986595126e3623688af15769c58))

## [2.0.1](https://github.com/Need-for-Heat/need-for-heat/compare/v2.0.0...v2.0.1) (2023-03-29)


### Bug Fixes

* manually increment build version to match App Store ([99a8180](https://github.com/Need-for-Heat/need-for-heat/commit/99a818058d93b224522babe6fbea6b061ad5c316))

# [2.0.0](https://github.com/Need-for-Heat/need-for-heat/compare/v1.3.0...v2.0.0) (2023-03-29)


### Bug Fixes

* increment version to match App Store version ([57ff0ff](https://github.com/Need-for-Heat/need-for-heat/commit/57ff0fff9fb3291d193374e2c04f25b63003fc0c))


### BREAKING CHANGES

* increment version to match App Store version

# [1.3.0](https://github.com/Need-for-Heat/need-for-heat/compare/v1.2.0...v1.3.0) (2023-03-29)


### Bug Fixes

* add FirebaseDynamicLinksCustomDomains to Info.plist ([136d2b3](https://github.com/Need-for-Heat/need-for-heat/commit/136d2b3dab6bf4ef5822ca8245da5463d8ea79bb))
* babel config ([5ad9b53](https://github.com/Need-for-Heat/need-for-heat/commit/5ad9b5361b835d2e95f7cc11f7b3b6ce945c583d))
* fix isConnected state ([0c1785a](https://github.com/Need-for-Heat/need-for-heat/commit/0c1785a60f0bd910f2d341b52ce4a70c0cd2e3ae))
* info screen translations ([06ee792](https://github.com/Need-for-Heat/need-for-heat/commit/06ee79202160560c1f13eea3f7bc4259de0ce59f))
* ssh access internal repositories in eslint/tsc workflows ([cf83326](https://github.com/Need-for-Heat/need-for-heat/commit/cf83326c8c6011744ce53881ef7cde2fb510e15a))
* update app icons ([208ab1a](https://github.com/Need-for-Heat/need-for-heat/commit/208ab1ab3d1b004157107f98389db8e05b2214ff))
* update localization ([f02de3c](https://github.com/Need-for-Heat/need-for-heat/commit/f02de3c2d4bd9a11ea0e9313aaddb14683a91c95))
* use translation hook instead of t import ([f4bea2c](https://github.com/Need-for-Heat/need-for-heat/commit/f4bea2c1e753caeaa31286136e5ccac0a49b2024))


### Features

* add  eslint plugin ([9b2f9f1](https://github.com/Need-for-Heat/need-for-heat/commit/9b2f9f13c46a94c5887ff65397c862b1e0a5f711))
* add react query improvements ([53aba36](https://github.com/Need-for-Heat/need-for-heat/commit/53aba36ab668517f7c7087c89a304b6945737cb0))
* enable hermes ([32540b1](https://github.com/Need-for-Heat/need-for-heat/commit/32540b1f845125c9c92aa25f351e7083ff134273))
* i18next localization ([f4f7661](https://github.com/Need-for-Heat/need-for-heat/commit/f4f766134c4148bb1d387dddad58c1c7bb649a76))
* update Android icon & splashscreen ([2823222](https://github.com/Need-for-Heat/need-for-heat/commit/28232227a808c6152930af12d1c21c2356135281))
* update iOS icon & splashscreen ([e3feee5](https://github.com/Need-for-Heat/need-for-heat/commit/e3feee570133fdd54ce68fd2637083026fe81466))

# [1.2.0](https://github.com/Need-for-Heat/need-for-heat/compare/v1.1.0...v1.2.0) (2023-03-28)


### Features

* merge conflict finder PR action ([b712d65](https://github.com/Need-for-Heat/need-for-heat/commit/b712d6585b408461dade4fabee7ab6271e74dce5))

# [1.1.0](https://github.com/Need-for-Heat/need-for-heat/compare/v1.0.0...v1.1.0) (2023-03-23)


### Bug Fixes

* has auth token ignoring unfulfilled promise ([76770f7](https://github.com/Need-for-Heat/need-for-heat/commit/76770f7b7d058e33f7c470ec5deb8442c97193ec))
* home screen button margin ([ac6fbfb](https://github.com/Need-for-Heat/need-for-heat/commit/ac6fbfb24ca5f9d2382337289dd27ab1dda350e6))
* network list item background color ([1c76d93](https://github.com/Need-for-Heat/need-for-heat/commit/1c76d93d7e680e7f74a9e7e594dc13ae8dee4b6b))
* provision screen text ([d473b71](https://github.com/Need-for-Heat/need-for-heat/commit/d473b71ee6a240bf81eaa26339149c54b1c7c21a))
* remove duplicate line ([41a2df6](https://github.com/Need-for-Heat/need-for-heat/commit/41a2df626c9932c360f3f3acbcb18657440b1c6c))


### Features

* add fullwidth button and cleanup `HomeScreen` ([c52bc67](https://github.com/Need-for-Heat/need-for-heat/commit/c52bc673b54bbe4ba8a353c2e6ab8029b24f94b0))
* add resetting bluetooth state ([32a2428](https://github.com/Need-for-Heat/need-for-heat/commit/32a2428876b9363ea28bb9ea2dfa1c0c6ee2d7f0))
* persistent wifi passwords ([26fed4c](https://github.com/Need-for-Heat/need-for-heat/commit/26fed4c5c46c01ee309a2b6a896a4bade5df384d))
* **wip:** enable bluetooth automatically ([7ad0286](https://github.com/Need-for-Heat/need-for-heat/commit/7ad028623bbe847cbcb86c11850041a822d9e2f5))
* **wip:** nfh-65 ([ce63756](https://github.com/Need-for-Heat/need-for-heat/commit/ce63756c5116767e5c5727e443272992ee509e92))

# 1.0.0 (2023-03-15)


### Bug Fixes

* add default text variants to theme ([24582c7](https://github.com/Need-for-Heat/need-for-heat/commit/24582c7e68be7ce9870419ebe5fe8c77c3ba326e))
* **android:** connect event status check ([a19023d](https://github.com/Need-for-Heat/need-for-heat/commit/a19023dc1918ef30e0c90afe2bcc8d9894c20ed7))
* chache issues ([884b4e2](https://github.com/Need-for-Heat/need-for-heat/commit/884b4e2416c7456ff3352054028a2ef71959cf26))
* **ci:** update EAS build configuration ([ff6f1ef](https://github.com/Need-for-Heat/need-for-heat/commit/ff6f1efa6eb0cd541a65c80b8e5291e84a6638db))
* conflicts ([620b2ea](https://github.com/Need-for-Heat/need-for-heat/commit/620b2ea9152755f99539244a5a82cdd7a7f20dab))
* conflicts ([e2a7c0c](https://github.com/Need-for-Heat/need-for-heat/commit/e2a7c0ca9c9b3a519801a52d52e9a7414378f5d9))
* conflicts ([04e5ebb](https://github.com/Need-for-Heat/need-for-heat/commit/04e5ebbb0b8faa936b9f2cae895059945143cd17))
* eas build ([e6ba306](https://github.com/Need-for-Heat/need-for-heat/commit/e6ba306b2be1aa2137a5df1892b33c498a443070))
* eas build ([35ac02f](https://github.com/Need-for-Heat/need-for-heat/commit/35ac02f30b5ad920ae362e5c53987adf21154324))
* EAS build environment file ([ae76313](https://github.com/Need-for-Heat/need-for-heat/commit/ae763139255ea53087e1f10171faf5336034f334))
* environment variables in eas build ([ff58410](https://github.com/Need-for-Heat/need-for-heat/commit/ff5841049e73ac7b1003058e2526bcf2c9552964))
* errors with new components ([d3fe913](https://github.com/Need-for-Heat/need-for-heat/commit/d3fe913b9835937f149282b308cb5564c89cd155))
* eslint ([6542f95](https://github.com/Need-for-Heat/need-for-heat/commit/6542f952d04c345dad77f0182a0d89ac9c85180a))
* missing package ([2d1da1c](https://github.com/Need-for-Heat/need-for-heat/commit/2d1da1c7c6f0824d071c9e31a8cdb9744070bb90))
* navigate user to search device screen after failed provisioning ([f0024f1](https://github.com/Need-for-Heat/need-for-heat/commit/f0024f1935d7ded3c29bbc3438e693bf550b4e0b))
* not using providers ([0d43e66](https://github.com/Need-for-Heat/need-for-heat/commit/0d43e6615fc9c148c565e70cfef793ea7d8cf1fb))
* remove require cycle from WifiNetworkList ([a696bf2](https://github.com/Need-for-Heat/need-for-heat/commit/a696bf26511e17bc4358db0f5988e03b3afa99cb))
* remove ui folder ([a383c17](https://github.com/Need-for-Heat/need-for-heat/commit/a383c1751f62357acf86f0e8ba6647945b6eae23))
* tsup build issue ([6f92f2d](https://github.com/Need-for-Heat/need-for-heat/commit/6f92f2dcfc0124b3c0aa7abbfd554bdd40fc9e52))
* type errors ([494f8cc](https://github.com/Need-for-Heat/need-for-heat/commit/494f8cce9f3f88d55f8cc854319721f099182547))
* unused prop ([1c489b5](https://github.com/Need-for-Heat/need-for-heat/commit/1c489b5a4f160dda98b749a5794b326487faf787))
* updated icons ([745d4e8](https://github.com/Need-for-Heat/need-for-heat/commit/745d4e8dd326a914ac164f5213dc9a5a6c4b9661))
* updated icons ([816982c](https://github.com/Need-for-Heat/need-for-heat/commit/816982c12c18e768428c2ed27511ec1063960ef2))
* updated package.json ([f111bfb](https://github.com/Need-for-Heat/need-for-heat/commit/f111bfb8bdba2a2622f9d09677f14ab423694757))


### Features

* add eslint react plugin ([1f72fa2](https://github.com/Need-for-Heat/need-for-heat/commit/1f72fa258337fb4658733fa6d9f64b46e5bafa15))
* add prettier and eslint and apply formatting ([dc743ec](https://github.com/Need-for-Heat/need-for-heat/commit/dc743ec8ecd6f10af2dbec1ec0ea0b6ba2ea3ff0))
* add restyle ([ab72ad4](https://github.com/Need-for-Heat/need-for-heat/commit/ab72ad4d865d8bff798b12d8cae3d635c207e5d7))
* add restyle box ([c9a355c](https://github.com/Need-for-Heat/need-for-heat/commit/c9a355c7aea4dee9460ef7bd40db24da49cee456))
* add script in root ([6a52300](https://github.com/Need-for-Heat/need-for-heat/commit/6a523002e15f33b3b846a72c890f4ce4136e7f1e))
* added app version and build number ([59151a8](https://github.com/Need-for-Heat/need-for-heat/commit/59151a874ef45f5ab46a75af184e0221e421d68b))
* added bottom navigator ([df9f672](https://github.com/Need-for-Heat/need-for-heat/commit/df9f672ad683df9a92a4c80be3df90777eafb7e0))
* added icon and splashscreen ([42f57ce](https://github.com/Need-for-Heat/need-for-heat/commit/42f57ce9b6074e7231a0d6cdb507441e456892a5))
* added tab bar icons ([1a2f6b6](https://github.com/Need-for-Heat/need-for-heat/commit/1a2f6b6dbbc09558c965a92bc63a704e93d8d559))
* apply eslint ([f9f7e1b](https://github.com/Need-for-Heat/need-for-heat/commit/f9f7e1b568e9f4624b800ae177b97a703a72ca3b))
* create hook for listening to firebase dynamic links ([c9ae583](https://github.com/Need-for-Heat/need-for-heat/commit/c9ae583a1124eb340c3011d5b4bf696033035583))
* device_type api error handling ([cb7f57e](https://github.com/Need-for-Heat/need-for-heat/commit/cb7f57ee4b05b9016ff254e99e64a8627e5cf157))
* eslint ([bbf681d](https://github.com/Need-for-Heat/need-for-heat/commit/bbf681d5af0737982263afab655354d5b5a1649a))
* eslint applied ([8e4fac0](https://github.com/Need-for-Heat/need-for-heat/commit/8e4fac031c33bef1ab4f8247d7ead55dd502775b))
* information pages ([047d27a](https://github.com/Need-for-Heat/need-for-heat/commit/047d27af32225daaa907f1fca22c0941a9e7f021))
* initial commit ([f586c81](https://github.com/Need-for-Heat/need-for-heat/commit/f586c81e1b55d20e0116421ac477aeb41557e8d1))
* **ios:** session token input on homepage ([5e7c3b4](https://github.com/Need-for-Heat/need-for-heat/commit/5e7c3b4c03f12144f96e15b0cd882cbbebaad369))
* merge master and resolve conflict ([589317d](https://github.com/Need-for-Heat/need-for-heat/commit/589317d13800da4b65fd080c2b3bf5aedbe28a52))
* refetch auth token ([a7ad9f1](https://github.com/Need-for-Heat/need-for-heat/commit/a7ad9f109d230791fedce37376f52dcab1e10f64))
* remove ui package ([4bf65ae](https://github.com/Need-for-Heat/need-for-heat/commit/4bf65aeba78a5fb518971991c2d878214fae3449))
* semantic versioning ([3099bc5](https://github.com/Need-for-Heat/need-for-heat/commit/3099bc5a3eaa34f52240a3a5f45d59bc563bdc8b))
* show installation manual during setup ([fabeffa](https://github.com/Need-for-Heat/need-for-heat/commit/fabeffae917e281df520dda14b850ac3f0eae605))
* updated info screen ([ec761a5](https://github.com/Need-for-Heat/need-for-heat/commit/ec761a5996df42c16d189ad6b7f52666cf512d2f))
* **wip:** activate device screen ([93ee52d](https://github.com/Need-for-Heat/need-for-heat/commit/93ee52dba3c0c43889f8631304f6386fc1b5ec9d))
* **wip:** get device type from api on add device screen ([6e7cabe](https://github.com/Need-for-Heat/need-for-heat/commit/6e7cabeeea4a6554183576f5172e99d6473aac8d))
