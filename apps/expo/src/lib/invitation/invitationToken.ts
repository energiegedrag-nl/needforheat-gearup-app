/** Query parameters that carry an account activation token, in order of preference. */
const TOKEN_KEYS = ["prod_token", "test_token"];

/**
 * The account activation token in an invitation (a JWT or a short code), or null when there is none.
 *
 * Accepts the invitation link (`https://energiegedrag.nl/nfh/activate?prod_token=…`), the same link with the app's
 * own scheme (`nfh://activate?prod_token=…`), the text of a scanned invitation QR code, and a bare query string
 * such as the Google Play install referrer (`prod_token=…`). Parsed by hand, so any scheme works.
 */
export function invitationTokenFrom(text: string | null | undefined): string | null {
  if (!text) return null;
  const trimmed = text.trim();
  const questionMark = trimmed.indexOf("?");
  const query = (questionMark >= 0 ? trimmed.slice(questionMark + 1) : trimmed).split("#")[0];

  const params = new Map<string, string>();
  for (const part of query.split("&")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const key = part.slice(0, eq);
    if (params.has(key)) continue;
    let value = part.slice(eq + 1).replace(/\+/g, " ");
    try {
      value = decodeURIComponent(value);
    } catch {
      // Keep the raw value when it is not valid percent-encoding.
    }
    params.set(key, value.trim());
  }

  for (const key of TOKEN_KEYS) {
    const value = params.get(key);
    if (value) return value;
  }
  return null;
}
