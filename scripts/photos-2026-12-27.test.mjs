import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  DECEMBER_TWENTY_SEVENTH_ALBUM as gallery,
  DECEMBER_TWENTY_SEVENTH_HOME_PHOTOS as home,
} from "../src/lib/cult-album-2026-12-27.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("a galeria inclui todos os originais das duas pastas do culto", () => {
  assert.equal(gallery.length, 216);
  assert.equal(new Set(gallery.map(({ id }) => id)).size, 216);
  assert.equal(new Set(gallery.map(({ filename }) => filename)).size, 216);
  assert.equal(gallery.filter(({ orientation }) => orientation === "horizontal").length, 90);
  assert.equal(gallery.filter(({ orientation }) => orientation === "vertical").length, 126);
});

test("o álbum arquivado preserva todos os originais e a seleção histórica", () => {
  assert.equal(home.length, gallery.length);
  assert.deepEqual(new Set(home), new Set(gallery));
  assert.equal(new Set(home.slice(0, 20)).size, 20);
  assert.equal(new Set(home.slice(0, 20).map(({ orientation }) => orientation)).size, 2);
  assert.match(read("src/app/page.tsx"), /url: "\/fotos\?album=2026-12-27"/);
  assert.match(read("src/app/fotos/page.tsx"), /"2026-12-27", \{ photos: DECEMBER_TWENTY_SEVENTH_ALBUM/);
  assert.match(read("src/app/api/fotos/download/route.ts"), /DECEMBER_TWENTY_SEVENTH_ALBUM\.find/);
});
