# Graphs rework – progress log (temporary, remove before merge)

Branch `feat/graphs`. Started 2026-12-12. Inspired by Home Assistant (Apache-2.0, frontend/core/android/iOS checked 12-12).

## Design decisions
- Pure chart logic in `apps/expo/src/lib/charts/` (kinds, periods, buckets, ticks, layout -> primitives), unit tested.
- Renderer `components/charts/Chart.tsx` maps primitives to react-native-svg; gestures via react-native-gesture-handler.
- Preview script renders the same primitives to SVG/HTML for a visual check in Chrome (light + dark).
- Chart kind from physiquant__unit: number -> line (mean + min/max band when aggregated); `_cum` -> bars of the change
  per bucket (stacked over tariffs `_lo`/`_hi`); bool/cat/str -> timeline.
- Period like HA energy: day / week / month / year, arrows, default per kind (line: day, bars: week, timeline: day).
- Pinch/pan zoom (x; vertical pinch -> y), double tap resets, tap shows tooltip; buckets follow the visible span.
- Hatched "not yet uploaded" area from the last measurement to now.

## Steps
- [x] 1 lib/charts pure logic + tests
- [x] 2 preview script + visual check
- [x] 3 RN Chart component + gestures
- [x] 4 MeasurementsScreen rework (period bar, property groups, remember choice)
- [x] 5 translations nl/en, fix swapped e_use/e_ret translation
- [x] 6 tsc, eslint, jest
- [x] 7 docs/graphs.md (user needs, HA credit), README/TODO, NOTICE
- [ ] 8 PR + APK build, design artifact with screenshots

## Notes
- Node was not installed: portable node 22 in %LOCALAPPDATA%\Programs\node-v22.21.1-win-x64 (use from PowerShell, prepend to PATH); yarn 1.22.22 installed globally there.
- Preview: from apps/expo `npx ts-node --transpile-only -O '{"module":"commonjs","resolveJsonModule":true,"esModuleInterop":true}' scripts/chart-preview.ts <out.html>`.
- Still to do: remove react-native-chart-kit from package.json + yarn.lock (yarn remove).
- 12-12: draft PR #87 opened so CI runs tsc/eslint/jest remotely. Local yarn install and the preview-deps npm install were
  killed by the system for low memory; not restarted (needs the user's go-ahead). Screenshots still to do.
- 12-12: CI green (tsc, eslint, jest). Screenshots via headless Chrome (extension not connected): scratchpad/render.sh, sent to the user.
  APK build run 48947013732 on feat/graphs started (user allowed it if confident).
- 12-12: APK run 48947013732 succeeded: https://nightly.link/energiegedrag-nl/needforheat-gearup-app/actions/runs/48947013732/android-apk.zip . Waiting for the user to test on a phone.
