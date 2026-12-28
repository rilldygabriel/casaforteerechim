import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  DECEMBER_TWENTIETH_ALBUM as gallery,
  DECEMBER_TWENTIETH_HOME_PHOTOS as home,
} from "../src/lib/cult-album-2026-12-20.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("inclui todos os 258 JPEGs das quatro páginas, sem IDs ou nomes repetidos", () => {
  assert.equal(gallery.length, 258);
  assert.equal(new Set(gallery.map((photo) => photo.id)).size, 258);
  assert.equal(new Set(gallery.map((photo) => photo.filename)).size, 258);
  assert.equal(gallery.filter((photo) => photo.orientation === "horizontal").length, 53);
  assert.equal(gallery.filter((photo) => photo.orientation === "vertical").length, 205);
});

test("o álbum arquivado mantém todas as fotos, a seleção histórica e o download", () => {
  assert.equal(home.length, gallery.length);
  assert.deepEqual(new Set(home.map((photo) => photo.id)), new Set(gallery.map((photo) => photo.id)));
  assert.equal(new Set(home.slice(0, 20).map((photo) => photo.id)).size, 20);
  assert.match(read("src/app/page.tsx"), /url: "\/fotos\?album=2026-12-20"/);
  assert.match(read("src/app/fotos/page.tsx"), /"2026-12-20", \{ photos: DECEMBER_TWENTIETH_ALBUM/);
  assert.match(read("src/app/api/fotos/download/route.ts"), /DECEMBER_TWENTIETH_ALBUM\.find/);
});
