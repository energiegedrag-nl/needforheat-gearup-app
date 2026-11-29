import { describe, expect, it } from "@jest/globals";

import { splitManualTitle } from "./manualHtml";

describe("splitManualTitle", () => {
  it("takes the first h1 out of the page", () => {
    const html = '<html><body><main class="container"><h1>Woonkamermodule</h1><p>Tekst.</p><h1>Installatie</h1></main></body></html>';
    const { title, body } = splitManualTitle(html);
    expect(title).toBe("Woonkamermodule");
    expect(body).toBe('<html><body><main class="container"><p>Tekst.</p><h1>Installatie</h1></main></body></html>');
  });

  it("keeps the text of a title with markup", () => {
    expect(splitManualTitle('<h1 id="t">Slimme <em>meter</em>\n  module</h1>').title).toBe("Slimme meter module");
    expect(splitManualTitle("<h1>a<<b>b>c</h1>").title).toBe("ac");
  });

  it("leaves a page without a title alone", () => {
    expect(splitManualTitle("<p>Geen titel</p>")).toEqual({ title: null, body: "<p>Geen titel</p>" });
    expect(splitManualTitle("<h1> </h1><p>x</p>")).toEqual({ title: null, body: "<h1> </h1><p>x</p>" });
  });
});
