/**
 * A manual page opens with its title, the first <h1> (the markdown's "# heading"). On the web the style sheet turns
 * it into the brand banner; the app draws that banner itself (ManualContent) and the rest of the page with
 * RenderHtml, so the title is taken out of the HTML here: shown once, in the banner.
 */
export function splitManualTitle(html: string): { title: string | null; body: string } {
  const match = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  if (!match) return { title: null, body: html };
  const title = match[1]
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!title) return { title: null, body: html };
  return { title, body: html.slice(0, match.index) + html.slice(match.index + match[0].length) };
}
