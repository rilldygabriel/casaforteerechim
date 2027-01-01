import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  NEW_YEAR_2027_ALBUM as gallery,
  NEW_YEAR_2027_HOME_PHOTOS as home,
} from "../src/lib/cult-album-2027-01-01.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("a Virada 2027 tem as 197 fotos do Drive, sem duplicatas", () => {
  assert.equal(gallery.length, 197);
  assert.equal(new Set(gallery.map(({ id }) => id)).size, 197);
  assert.equal(new Set(gallery.map(({ filename }) => filename)).size, 197);
  assert.equal(gallery.filter(({ orientation }) => orientation === "horizontal").length, 67);
  assert.equal(gallery.filter(({ orientation }) => orientation === "vertical").length, 130);
});

test("a home mostra 20 destaques e o álbum completo oferece os originais", () => {
  assert.equal(home.length, gallery.length);
  assert.deepEqual(new Set(home), new Set(gallery));
  assert.equal(new Set(home.slice(0, 20)).size, 20);
  assert.equal(new Set(home.slice(0, 20).map(({ orientation }) => orientation)).size, 2);
  assert.match(read("src/app/page.tsx"), /photos=\{NEW_YEAR_2027_HOME_PHOTOS\}[\s\S]*?initialCount=\{20\}[\s\S]*?showAllOption/);
  assert.match(read("src/lib/cult-album.ts"), /LATEST_CULT_ALBUM[^=]*= NEW_YEAR_2027_ALBUM/);
  assert.match(read("src/app/fotos/page.tsx"), /photos: LATEST_CULT_ALBUM/);
  assert.match(read("src/app/api/fotos/download/route.ts"), /LATEST_CULT_ALBUM\.find/);
});
