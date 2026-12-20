export type HelpdeskDetail = { label: string; value: string };
export type HelpdeskSection = { title: string; details: HelpdeskDetail[] };

/** The details as plain text, to send to the help desk with any app (mail, chat). Sections without details are left out. */
export function helpdeskText(title: string, sections: HelpdeskSection[]): string {
  const parts = sections
    .filter(({ details }) => details.length > 0)
    .map(section => [section.title, ...section.details.map(({ label, value }) => `${label}: ${value}`)].join("\n"));
  return [title, ...parts].join("\n\n");
}
