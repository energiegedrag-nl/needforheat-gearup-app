# Building profile from the data buckets (design)

Status: design, for review. Nothing in the app has changed yet.

## Why

The building profile (energy query "building profile") now fetches public data about one home
from the phone: BAG through PDOK, 3DBAG, optionally EP-Online with a personal key handed out by
the server, and it computes the heat signature on the phone (`lib/heatSignature`). Every sign-up
sends requests about one neighbourhood to three outside services, the EP-Online key has to reach
the phone, and the app carries a port of the AnonyMate method that must be kept in step.

[needforheat-openhome-databuckets](https://github.com/energiegedrag-nl/needforheat-openhome-databuckets)
does that work once a month, for every dwelling in the Netherlands, and cuts the result into 16
fixed static files ("buckets"), about 10 MB each, all of equal size. Each NeedForHeat server
mirrors them under `https://<api host>/buckets/`, without access logs. The app fetches one
whole bucket, picks the home in it, rounds with the campaign's rules and uploads, as now.

## What changes for the participant

Nothing visible but the timeline: "fetching the address list" and "fetching the data of your
region" (one download of about 10 MB, kept for the month) replace the BAG and 3DBAG steps. The
address no longer leaves the phone in any request: not to PDOK, not to 3DBAG, not to EP-Online,
not to the NeedForHeat server.

## Flow

```
1. GET <api host>/buckets/current/manifest.json        (no-cache; small)
2. GET <api host>/buckets/<month>/postcode-bucket.json (same for everyone; ~290 KB)
3. postcode -> bucket NN (PC4 default, PC6 exceptions; the cell table for a map pin)
4. GET <api host>/buckets/<month>/bucket-NN.parquet    (whole file; ~10 MB; sha256 from the manifest)
5. read only the row group whose postcode range holds the postcode (Parquet statistics)
6. pick the home: postcode + house number + letter + addition (street to break ties)
7. single-family only (pand_woningen__0 == 1), as now
8. values from the bucket -> heat island folded into H (as now) -> rounding (as now) -> upload
```

- **Bucket from the postcode.** A postcode goes whole to one bucket. The builder publishes a
  small index, `postcode-bucket.json`: per PC4 its usual bucket (4,056 entries) and the PC6s
  that differ from their PC4 (about 22,000), plus the H3 cell table (231 cells) for when only a
  map pin is known. Measured on the December population: 287 KB, 105 KB gzipped. Every app
  fetches the same file, so it tells the server nothing. (New in the builder; see "Builder
  changes".)
- **Whole file, never a range.** A ranged request would say which rows the app wants. Once on
  the phone, the app reads only the footer and the one row group (64,000 rows, sorted by
  postcode and house number) that holds the postcode, so memory stays small.
- **Cache.** The bucket and the index are stored in the app's cache directory under the month.
  A second energy query in the same month, or a retry, does not download again. A new month
  replaces the old one.
- **Check.** The sha256 and size of each file are in the manifest; a mismatch is an error, the
  file is deleted.

## Choosing the home

Two ways in, as now:

- **Typed address.** Today `utils/geocoding.ts` sends the typed text to the PDOK Locatieserver.
  Proposed: ask for postcode and house number (with letter and addition chosen from a list once
  the bucket is there), and look them up locally. Then no request carries the address at all.
- **Map pin or GPS.** The coordinate gives an H3 resolution-5 cell (`h3-js`, already a
  dependency) and so a bucket; the app shows the nearest addresses from the bucket's `lat__degN`
  and `lon__degE` to choose from. Near a cell border the postcode can sit in the neighbouring
  bucket: the app then also fetches that one (rare; the list says so).

Reverse geocoding (pin -> address text) through PDOK goes, for the same reason.

## What the app takes from the bucket

| Upload property | Bucket column | Note |
|---|---|---|
| `heat_tr_building_cond__W_K_1` | `H__W_K_1` | heat island folded in on the phone, as now (§C6) |
| `th_mass_building__Wh_K_1` | `C__Wh_K_1` | |
| `aperture_sol__m2` | `Asol__m2` | |
| `aperture_inf__cm2` | `Ainf__cm2` | |
| `qv10__dm3_s_1_m_2` | `qv10__dm3_s_1_m_2` | |
| `thermal_inertia__h` | from the rounded C and H | as now |
| campaign formulas | the formula's column | see below |

The bucket holds the results to 4 significant digits (float32), far finer than any campaign
rounding, so rounding gives the same classes as from the exact value except on a class border,
where it can differ by one class in rare cases.

The bucket is computed with method `passend` **without the energy label**. Today the app uses
the label when the server hands out an EP-Online key. Until the label may be published (a
switch in the builder, off), the uploaded values are the ones without label for everyone.

## What goes from the app

- `lib/heatSignature/publicData.ts`, `facades.ts`, `signature.ts` and their tests and fixtures:
  the computation lives in AnonyMate and the builder.
- The EP-Online key (`useAPIKey("EP-online")`): the app no longer asks the server for it.
- `mathjs` and the formula evaluation on the 3DBAG attributes: formulas are computed by the
  builder for every dwelling and stored as bucket columns (`formulas.py` there). A campaign's
  `Formula` field then names bucket columns to upload, not expressions.
- PDOK Locatieserver calls in `utils/geocoding.ts` (if decision 2 below is taken).

What stays: `lib/privacy/rounding.ts`, `uhi.ts` (decision 1), the single-family check, the
upload and the timeline with its timing.

## Reading Parquet on the phone

[hyparquet](https://github.com/hyparam/hyparquet) (MIT, pure JavaScript, no native code) with
`hyparquet-compressors` for zstd. It reads the footer, row group statistics and selected columns
of one row group from an `ArrayBuffer`, which fits steps 5 and 6. To verify first: speed and
memory on a low-end Android phone with Hermes, and that `expo-file-system` can hand it the file
without copying it twice. Fallback if it is too slow: the builder also writes the bucket as
small per-PC4 JSON slices inside one zip; the app unzips only the slice it needs.

## Builder changes

- Write `postcode-bucket.json` (PC4 default, PC6 exceptions, cell table) next to the buckets and
  list it in the manifest under `app_layers`.
- Formula columns: move the expressions now configured in campaigns into `formulas.py`.

## Server

The mirror and the `/buckets/` route are in place on the NeedForHeat server (no API change).
The app derives the bucket URL from its API URL: `https://<host of API_URL>/buckets/`.

## Decisions for review

1. **Heat island.** Keep folding the RIVM heat island into H on the phone (as now; the bucket's
   H is without it, the decile classes of §C6 stay valid), or upload the bucket's H as it is?
   Proposed: keep it in the app.
2. **Typed address.** Drop the PDOK Locatieserver and ask postcode + house number, looked up in
   the bucket? Proposed: yes.
3. **Formulas.** Which formulas are configured in campaigns now, so they can move to the
   builder?
4. **No bucket available** (server down, first month). Show an error and retry later, without
   falling back to PDOK and 3DBAG? Proposed: yes, and remove the old path in the same release.
5. **Mobile data.** About 10 MB once a month per phone. Warn on mobile data before the download?
   Proposed: a line in the timeline, no question.

## Plan

1. Builder: `postcode-bucket.json`; first release `buckets-2026-12`.
2. App, behind no flag (one path): bucket client (manifest, index, download, cache, check),
   Parquet reading with hyparquet, address choice, mapping to the upload; remove the old path.
3. Tests: the client against a small bucket made by the builder's tests; a check that the app
   picks the same row as the builder for a set of tricky addresses (letters, additions, more
   than one street in a postcode).
4. Modelbijsluiter: §B2 (inputs and datasets) and §C1 to §C5 point to AnonyMate and the builder
   instead of the app's code; §5.1 (app computes the same as AnonyMate) becomes "the app takes
   the value from the bucket".
