import { API_URL } from "@env";
import { z } from "zod";

import { FETCH_HEADERS } from "@/constants";

const propertyLabelsSchema = z.object({
  language: z.string(),
  labels: z.record(z.string()),
});

/**
 * Display names of properties in one language for the campaign of the account
 * (GET /property_labels). A server without labels (404) gives none: then the app shows the property names. Other
 * errors throw, so labels already known are kept (they are kept a day).
 */
export async function fetchPropertyLabels(language: string): Promise<Record<string, string>> {
  const response = await fetch(`${API_URL}/property_labels?language=${encodeURIComponent(language)}`, {
    ...(await FETCH_HEADERS()),
  });
  if (response.status === 404) return {};
  if (!response.ok) throw new Error(`Property labels: ${response.status}`);
  return propertyLabelsSchema.parse(await response.json()).labels;
}
