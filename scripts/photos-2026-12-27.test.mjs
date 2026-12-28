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

test("a home mostra 20 destaques e preserva o acesso a todos os originais", () => {
  assert.equal(home.length, gallery.length);
  assert.deepEqual(new Set(home), new Set(gallery));
  assert.equal(new Set(home.slice(0, 20)).size, 20);
  assert.equal(new Set(home.slice(0, 20).map(({ orientation }) => orientation)).size, 2);
  assert.match(read("src/app/page.tsx"), /photos=\{DECEMBER_TWENTY_SEVENTH_HOME_PHOTOS\}[\s\S]*?initialCount=\{20\}[\s\S]*?showAllOption/);
  assert.match(read("src/lib/cult-album.ts"), /LATEST_CULT_ALBUM[^=]*= DECEMBER_TWENTY_SEVENTH_ALBUM/);
  assert.match(read("src/app/fotos/page.tsx"), /photos: LATEST_CULT_ALBUM/);
  assert.match(read("src/app/api/fotos/download/route.ts"), /LATEST_CULT_ALBUM\.find/);
});
