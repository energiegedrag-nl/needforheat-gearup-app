/**
 * Fetching the data buckets from the app's own NeedForHeat server (docs/databuckets.md):
 * current/manifest.json, the postcode index and one whole bucket. Never a ranged request (that
 * would say which rows the app wants), never GitHub. The server keeps no access log for /buckets/.
 *
 * The bucket is needed once, while answering the building-profile energy query: it stays in the
 * app's cache directory until the upload has succeeded (a retry then does not download again) and
 * is deleted with deleteBuckets().
 */
import { API_URL } from "@env";
import { Directory, File, Paths } from "expo-file-system";

import { BucketIndex, bucketFileName } from "./bucket";

export type Manifest = {
  format: number;
  month: string;
  buckets: number;
  app_index?: string;
  files: Record<string, { bytes: number; sha256: string }>;
};

/** "https://api.example.nl/v3" -> "https://api.example.nl/buckets/" */
export function bucketsBaseUrl(apiUrl: string = API_URL): string {
  const m = String(apiUrl ?? "").match(/^(https?:\/\/[^/]+)/i);
  if (!m) throw new Error("data buckets: no API URL");
  return `${m[1]}/buckets/`;
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { accept: "application/json", "cache-control": "no-cache" } });
  if (!response.ok) throw new Error(`data buckets: HTTP ${response.status}`);
  return (await response.json()) as T;
}

export function fetchManifest(base = bucketsBaseUrl()): Promise<Manifest> {
  return getJson<Manifest>(`${base}current/manifest.json`);
}

export function fetchIndex(manifest: Manifest, base = bucketsBaseUrl()): Promise<BucketIndex> {
  return getJson<BucketIndex>(`${base}${manifest.month}/${manifest.app_index ?? "postcode-bucket.json"}`);
}

const cacheDir = () => new Directory(Paths.cache, "databuckets");

/** One whole bucket as an ArrayBuffer: from the cache, else downloaded; checked against the manifest's size. */
export async function getBucket(manifest: Manifest, bucket: number, base = bucketsBaseUrl()): Promise<ArrayBuffer> {
  const name = bucketFileName(bucket);
  const want = manifest.files[name];
  if (!want) throw new Error(`data buckets: ${name} not in the manifest`);
  const dir = cacheDir();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const file = new File(dir, `${manifest.month}-${name}`);
  if (file.exists && file.size !== want.bytes) file.delete();
  const got = file.exists ? file : await File.downloadFileAsync(`${base}${manifest.month}/${name}`, file);
  if (got.size !== want.bytes) {
    got.delete();
    throw new Error(`data buckets: ${name} has the wrong size`);
  }
  const bytes = await got.bytes();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/** Remove the downloaded buckets (after the upload has succeeded). */
export function deleteBuckets(): void {
  try {
    const dir = cacheDir();
    if (dir.exists) dir.delete();
  } catch {
    // the cache directory is the system's to clean as well
  }
}
