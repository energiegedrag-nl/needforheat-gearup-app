import { readdirSync, readFileSync } from "fs";
import { join } from "path";

import iconSets from "../../icon-sets.json";

const ROOT = join(__dirname, "..", "..");

/** The icon types of @rneui that belong to a set that is not bundled (see metro.config.js). */
const UNBUNDLED_TYPES =
  /\btype(?:=|: )["'](zocial|octicon|material-community|foundation|evilicon|entypo|font-awesome(?:-5)?|simple-line-icon|feather|antdesign|fontisto)["']/;

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.includes(".test.") ? [path] : [];
  });
}

test("the app only uses icon sets that are bundled", () => {
  const problems = [join(ROOT, "App.tsx"), ...sources(join(ROOT, "src"))].flatMap(path => {
    const text = readFileSync(path, "utf8");
    const imports = [...text.matchAll(/vector-icons\/(\w+)["']/g)].map(match => match[1]);
    const missing = imports.filter(name => !iconSets.includes(name));
    const type = text.match(UNBUNDLED_TYPES)?.[1];
    return [...missing, ...(type ? [type] : [])].map(name => `${path}: ${name}`);
  });
  expect(problems).toEqual([]);
});
