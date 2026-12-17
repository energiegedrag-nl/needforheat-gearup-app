import { describe, expect, it } from "@jest/globals";
import { readFileSync } from "fs";
import { join } from "path";

import {
  BucketIndex,
  bucketFileName,
  bucketForPoint,
  bucketForPostcode,
  dwellingsOfPostcode,
  isSingleFamily,
  matchAddress,
  nearest,
  normalisePostcode,
  numberText,
  uploadValues,
} from "./bucket";
import indexJson from "./__fixtures__/postcode-bucket.json";

// Made-up bucket with the schema of a real one (tools/make_bucket_fixture.py): row groups of 4 rows.
const buffer = readFileSync(join(__dirname, "__fixtures__", "bucket-00.parquet"));
const file = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
const index = indexJson as BucketIndex;

describe("finding the bucket", () => {
  it("takes a PC6 exception before the PC4's usual bucket", () => {
    expect(bucketForPostcode(index, "2222 zz")).toBe(7);
    expect(bucketForPostcode(index, "2222AA")).toBe(3);
    expect(bucketForPostcode(index, "1111AC")).toBe(0);
  });
  it("knows no bucket for an unknown PC4 or no postcode", () => {
    expect(bucketForPostcode(index, "9999AA")).toBeNull();
    expect(bucketForPostcode(index, "12345")).toBeNull();
  });
  it("finds a map point through its cell, else the bucket for unknown cells", () => {
    expect(bucketForPoint(index, 52.10001, 5.10001)).toBe(0);
    expect(bucketForPoint(index, 53.2, 6.5)).toBe(15);
  });
  it("names the file with two digits", () => {
    expect(bucketFileName(7)).toBe("bucket-07.parquet");
  });
  it("normalises postcodes", () => {
    expect(normalisePostcode(" 1111 ab ")).toBe("1111AB");
    expect(normalisePostcode("0111AB")).toBeNull();
  });
});

describe("reading a postcode from the bucket", () => {
  it("returns exactly the dwellings of the postcode, across row groups", async () => {
    const ac = await dwellingsOfPostcode(file, "1111AC");
    expect(ac.map(numberText)).toEqual(["1", "1 1", "1 2", "7", "7"]);
    const ab = await dwellingsOfPostcode(file, "1111 ab");
    expect(ab).toHaveLength(5);
    expect(await dwellingsOfPostcode(file, "1111ZZ")).toEqual([]);
  });
  it("gives the BAG id with 16 digits and numbers as numbers", async () => {
    const [d] = await dwellingsOfPostcode(file, "1111AA");
    expect(d.vboId).toBe("1000000000000001");
    expect(d.H__W_K_1).toBeCloseTo(210.4, 3);
    expect(d.pandWoningen).toBe(1);
    expect(d.latitude).toBeCloseTo(52.10001, 4);
  });
});

describe("choosing the home", () => {
  it("matches number, letter and addition", async () => {
    const aa = await dwellingsOfPostcode(file, "1111AA");
    expect(matchAddress(aa, 3).map(numberText)).toEqual(["3", "3A"]);
    expect(matchAddress(aa, "3", "a").map(numberText)).toEqual(["3A"]);
    expect(matchAddress(aa, 4)).toEqual([]);
    const ad = await dwellingsOfPostcode(file, "1111AD");
    expect(matchAddress(ad, 12, "B", "BIS").map(numberText)).toEqual(["12B bis"]);
  });
  it("keeps two homes with the same number in different streets, to choose from", async () => {
    const ac = await dwellingsOfPostcode(file, "1111AC");
    expect(matchAddress(ac, 7).map(d => d.straat)).toEqual(["Kerkpad", "Molenweg"]);
  });
  it("orders by distance to a point", async () => {
    const ab = await dwellingsOfPostcode(file, "1111AB");
    expect(nearest(ab, 52.10105, 5.10105, 2).map(numberText)).toEqual(["6", "4"]);
  });
  it("tells apartments from single-family homes", async () => {
    const ac = await dwellingsOfPostcode(file, "1111AC");
    expect(ac.map(isSingleFamily)).toEqual([false, false, false, true, true]);
  });
});

describe("values to upload", () => {
  it("maps the bucket's columns to the upload properties", async () => {
    const [d] = await dwellingsOfPostcode(file, "1111AA");
    const v = uploadValues(d);
    expect(Object.keys(v).sort()).toEqual([
      "aperture_inf__cm2",
      "aperture_sol__m2",
      "heat_tr_building_cond__W_K_1",
      "qv10__dm3_s_1_m_2",
      "th_mass_building__Wh_K_1",
    ]);
  });
  it("leaves out what the bucket does not have", async () => {
    const ad = await dwellingsOfPostcode(file, "1111AD");
    expect(uploadValues(matchAddress(ad, 14)[0])).toEqual({});
  });
});
