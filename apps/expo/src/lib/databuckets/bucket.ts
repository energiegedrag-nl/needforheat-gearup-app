/**
 * Data buckets (needforheat-openhome-databuckets; docs/databuckets.md): the public data and the
 * heat signature of every Dutch dwelling, cut into 16 fixed files that the NeedForHeat server
 * mirrors under /buckets/. The app fetches one whole bucket and picks the home in it, on the phone.
 *
 * This file is pure (no network, no file system), so it runs under the plain unit tests:
 * - which bucket holds a postcode or a map point (the small index postcode-bucket.json);
 * - reading the addresses of one postcode from a bucket (Parquet, only the row groups that can
 *   hold the postcode, thanks to the row-group statistics; the rows are sorted by postcode);
 * - choosing the home among them, and the values to upload.
 */
import { decompress as zstd } from "fzstd";
import { latLngToCell } from "h3-js";
// The subpath, not the package root: the root's "default" export condition is the Node build (fs).
import { parquetMetadata, parquetReadObjects } from "hyparquet/src/index.js";
import type { Compressors, FileMetaData } from "hyparquet/src/index.js";

/** postcode-bucket.json: per PC4 its usual bucket, the PC6s that differ, the H3 cells. */
export type BucketIndex = {
  format: number;
  buckets: number;
  h3_resolution: number;
  pc4: Record<string, number>;
  pc6: Record<string, number>;
  cells: Record<string, number>;
  other_cells: number;
};

/** One dwelling as the app uses it (columns of the bucket's "bucket" layer). */
export type Dwelling = {
  vboId: string; // the 16-digit BAG id, leading zeros included
  postcode: string;
  huisnummer: string;
  huisletter: string | null;
  toevoeging: string | null;
  straat: string | null;
  woonplaats: string | null;
  latitude: number | null;
  longitude: number | null;
  pandWoningen: number | null;
  H__W_K_1: number | null;
  C__Wh_K_1: number | null;
  Asol__m2: number | null;
  Ainf__cm2: number | null;
  qv10__dm3_s_1_m_2: number | null;
};

const COLUMNS = [
  "vbo_id__int",
  "postcode6__str",
  "huisnummer__str",
  "huisletter__str",
  "toevoeging__str",
  "straat__str",
  "woonplaats__cat",
  "lat__degN",
  "lon__degE",
  "pand_woningen__0",
  "H__W_K_1",
  "C__Wh_K_1",
  "Asol__m2",
  "Ainf__cm2",
  "qv10__dm3_s_1_m_2",
];

const COMPRESSORS: Compressors = {
  ZSTD: (input: Uint8Array, outputLength: number) => zstd(input, new Uint8Array(outputLength)),
};

/** "1234 ab" -> "1234AB"; null when it is no Dutch postcode. */
export function normalisePostcode(text: string | null | undefined): string | null {
  const m = String(text ?? "")
    .toUpperCase()
    .replace(/\s+/g, "")
    .match(/^([1-9]\d{3})([A-Z]{2})$/);
  return m ? `${m[1]}${m[2]}` : null;
}

/** The bucket of a postcode, or null when the index does not know its PC4. */
export function bucketForPostcode(index: BucketIndex, postcode: string): number | null {
  const p = normalisePostcode(postcode);
  if (!p) return null;
  if (p in index.pc6) return index.pc6[p];
  const b = index.pc4[p.slice(0, 4)];
  return typeof b === "number" ? b : null;
}

/** The bucket of a map point: its H3 cell, or the bucket for cells unknown to the partition. */
export function bucketForPoint(index: BucketIndex, latitude: number, longitude: number): number {
  const cell = latLngToCell(latitude, longitude, index.h3_resolution);
  const b = index.cells[cell];
  return typeof b === "number" ? b : index.other_cells;
}

/** "bucket-07.parquet" */
export function bucketFileName(bucket: number): string {
  return `bucket-${String(bucket).padStart(2, "0")}.parquet`;
}

const str = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s.length ? s : null;
};

const num = (v: unknown): number | null => {
  if (v === null || v === undefined) return null;
  const n = typeof v === "bigint" ? Number(v) : Number(v);
  return Number.isFinite(n) ? n : null;
};

function toDwelling(row: Record<string, unknown>): Dwelling {
  const id = row.vbo_id__int;
  return {
    vboId: id === null || id === undefined ? "" : String(id).padStart(16, "0"),
    postcode: String(row.postcode6__str ?? ""),
    huisnummer: String(row.huisnummer__str ?? ""),
    huisletter: str(row.huisletter__str),
    toevoeging: str(row.toevoeging__str),
    straat: str(row.straat__str),
    woonplaats: str(row.woonplaats__cat),
    latitude: num(row.lat__degN),
    longitude: num(row.lon__degE),
    pandWoningen: num(row.pand_woningen__0),
    H__W_K_1: num(row.H__W_K_1),
    C__Wh_K_1: num(row.C__Wh_K_1),
    Asol__m2: num(row.Asol__m2),
    Ainf__cm2: num(row.Ainf__cm2),
    qv10__dm3_s_1_m_2: num(row.qv10__dm3_s_1_m_2),
  };
}

/** The row ranges [start, end) of the row groups whose postcode range can hold the postcode. */
export function rowRangesFor(metadata: FileMetaData, postcode: string): [number, number][] {
  const names = metadata.schema.map(s => s.name);
  const out: [number, number][] = [];
  let start = 0;
  for (const group of metadata.row_groups) {
    const rows = Number(group.num_rows);
    const chunk = group.columns.find(c => c.meta_data?.path_in_schema?.join(".") === "postcode6__str");
    const stats = chunk?.meta_data?.statistics;
    const min = stats?.min_value ?? stats?.min;
    const max = stats?.max_value ?? stats?.max;
    // Without statistics the group might hold it: read it.
    const holds = typeof min !== "string" || typeof max !== "string" || (min <= postcode && postcode <= max);
    if (holds && rows > 0) {
      const last = out[out.length - 1];
      if (last && last[1] === start) last[1] = start + rows;
      else out.push([start, start + rows]);
    }
    start += rows;
  }
  if (!names.includes("postcode6__str")) throw new Error("not a data bucket: no postcode6__str");
  return out;
}

/** All dwellings of one postcode in a bucket (an ArrayBuffer of the whole file). */
export async function dwellingsOfPostcode(file: ArrayBuffer, postcode: string): Promise<Dwelling[]> {
  const p = normalisePostcode(postcode);
  if (!p) return [];
  const metadata = parquetMetadata(file);
  const present = new Set(metadata.schema.map(s => s.name));
  const columns = COLUMNS.filter(c => present.has(c));
  const out: Dwelling[] = [];
  for (const [rowStart, rowEnd] of rowRangesFor(metadata, p)) {
    const rows = (await parquetReadObjects({
      file,
      metadata,
      columns,
      rowStart,
      rowEnd,
      compressors: COMPRESSORS,
    })) as Record<string, unknown>[];
    for (const row of rows) if (row.postcode6__str === p) out.push(toDwelling(row));
  }
  return out;
}

const norm = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/\s+/g, "");

/** "12A bis" */
export function numberText(d: Pick<Dwelling, "huisnummer" | "huisletter" | "toevoeging">): string {
  return `${d.huisnummer}${d.huisletter ?? ""}${d.toevoeging ? ` ${d.toevoeging}` : ""}`;
}

/**
 * The dwellings of a postcode with this house number, letter and addition. Without letter or
 * addition, all with that number (the participant then chooses from the list); an exact match
 * without letter and addition goes first.
 */
export function matchAddress(
  dwellings: Dwelling[],
  huisnummer: string | number,
  huisletter?: string | null,
  toevoeging?: string | null,
): Dwelling[] {
  const nr = String(huisnummer).trim();
  const same = dwellings.filter(d => d.huisnummer === nr);
  if (huisletter || toevoeging) {
    return same.filter(d => norm(d.huisletter) === norm(huisletter) && norm(d.toevoeging) === norm(toevoeging));
  }
  const plain = same.filter(d => !d.huisletter && !d.toevoeging);
  return [...plain, ...same.filter(d => d.huisletter || d.toevoeging)];
}

/** Squared distance in metres (equirectangular; fine over a few hundred metres). */
function dist2(lat1: number, lon1: number, lat2: number, lon2: number) {
  const k = 111_320;
  const dy = (lat2 - lat1) * k;
  const dx = (lon2 - lon1) * k * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
  return dx * dx + dy * dy;
}

/** The n dwellings nearest to a point, nearest first. */
export function nearest(dwellings: Dwelling[], latitude: number, longitude: number, n = 10): Dwelling[] {
  return dwellings
    .filter(d => d.latitude !== null && d.longitude !== null)
    .map(d => ({ d, e: dist2(latitude, longitude, d.latitude as number, d.longitude as number) }))
    .sort((a, b) => a.e - b.e)
    .slice(0, n)
    .map(x => x.d);
}

/** The n dwellings nearest to a point in a whole bucket (reads the coordinates group by group). */
export async function nearestInBucket(
  file: ArrayBuffer,
  latitude: number,
  longitude: number,
  n = 5,
): Promise<Dwelling[]> {
  const metadata = parquetMetadata(file);
  const best: { e: number; row: number }[] = [];
  let start = 0;
  for (const group of metadata.row_groups) {
    const rows = Number(group.num_rows);
    const coords = (await parquetReadObjects({
      file,
      metadata,
      columns: ["lat__degN", "lon__degE"],
      rowStart: start,
      rowEnd: start + rows,
      compressors: COMPRESSORS,
    })) as { lat__degN: number | null; lon__degE: number | null }[];
    coords.forEach((c, i) => {
      if (c.lat__degN === null || c.lon__degE === null) return;
      const e = dist2(latitude, longitude, c.lat__degN, c.lon__degE);
      if (best.length < n || e < best[best.length - 1].e) {
        best.push({ e, row: start + i });
        best.sort((a, b) => a.e - b.e);
        if (best.length > n) best.pop();
      }
    });
    start += rows;
  }
  const present = new Set(metadata.schema.map(s => s.name));
  const columns = COLUMNS.filter(c => present.has(c));
  const out: Dwelling[] = [];
  for (const { row } of best) {
    const [r] = (await parquetReadObjects({
      file,
      metadata,
      columns,
      rowStart: row,
      rowEnd: row + 1,
      compressors: COMPRESSORS,
    })) as Record<string, unknown>[];
    if (r) out.push(toDwelling(r));
  }
  return out;
}

/** "Proefstraat 3A, 1111 AA Proefdorp" */
export function formatAddress(d: Dwelling): string {
  const pc = d.postcode.replace(/^(\d{4})([A-Z]{2})$/, "$1 $2");
  const street = d.straat ? `${d.straat} ` : "";
  return `${street}${numberText(d)}, ${pc}${d.woonplaats ? ` ${d.woonplaats}` : ""}`;
}

export type AddressText = {
  postcode: string;
  huisnummer: string;
  huisletter: string | null;
  toevoeging: string | null;
  straat: string | null;
};

/**
 * Postcode, number, letter and addition from what the participant typed: "1234 AB 12a",
 * "1234AB, 12-2", or a whole address ("Straat 12A bis, 1234 AB Plaats"). Null without postcode
 * or number.
 */
export function parseAddressText(text: string): AddressText | null {
  const pc = text.match(/\b([1-9]\d{3})\s?([A-Za-z]{2})\b/);
  if (!pc) return null;
  const rest = `${text.slice(0, pc.index)} , ${text.slice((pc.index ?? 0) + pc[0].length)}`;
  const m = rest.match(/(?:^|[\s,])(\d{1,5})(?:\s?([A-Za-z])(?![A-Za-z]))?(?:\s*[-\s]\s*([A-Za-z0-9]{1,4}))?\s*(?=,|$)/);
  if (!m || m.index === undefined) return null;
  const street = rest.slice(0, m.index).replace(/[,\s]+$/, "").trim();
  return {
    postcode: `${pc[1]}${pc[2].toUpperCase()}`,
    huisnummer: String(Number(m[1])),
    huisletter: m[2] ? m[2].toUpperCase() : null,
    toevoeging: m[3] ?? null,
    straat: street.length ? street : null,
  };
}

/** The home for a typed address: exact match first, else the number alone; the street breaks ties. */
export function chooseHome(dwellings: Dwelling[], a: AddressText): Dwelling[] {
  let found = matchAddress(dwellings, a.huisnummer, a.huisletter, a.toevoeging);
  if (!found.length && (a.huisletter || a.toevoeging)) {
    // "12 A" may be number 12 with addition A, or letter A: try the other reading
    found = matchAddress(dwellings, a.huisnummer, a.toevoeging, a.huisletter);
  }
  if (!found.length) return [];
  if (a.straat) {
    const s = norm(a.straat);
    const same = found.filter(d => norm(d.straat) === s);
    if (same.length) return [...same, ...found.filter(d => norm(d.straat) !== s)];
  }
  return found;
}

/** The method works for single-family homes only (one dwelling in the building), as before. */
export function isSingleFamily(d: Dwelling): boolean {
  return d.pandWoningen === 1;
}

/**
 * The upload properties from the bucket, before the heat island and the rounding (the screen does
 * those). Missing values are left out, so they are not uploaded.
 */
export function uploadValues(d: Dwelling): Record<string, number> {
  const pairs: [string, number | null][] = [
    ["heat_tr_building_cond__W_K_1", d.H__W_K_1],
    ["th_mass_building__Wh_K_1", d.C__Wh_K_1],
    ["aperture_sol__m2", d.Asol__m2],
    ["aperture_inf__cm2", d.Ainf__cm2],
    ["qv10__dm3_s_1_m_2", d.qv10__dm3_s_1_m_2],
  ];
  const out: Record<string, number> = {};
  for (const [k, v] of pairs) if (v !== null && Number.isFinite(v)) out[k] = v;
  return out;
}
