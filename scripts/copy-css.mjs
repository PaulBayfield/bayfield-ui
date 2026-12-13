// tsc only emits the code: the stylesheets are copied as they are.
import fs from "node:fs";
fs.cpSync(new URL("../src/styles", import.meta.url), new URL("../dist/styles", import.meta.url), { recursive: true });
