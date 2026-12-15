import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DECEMBER_BAPTISM_ALBUM as photos } from "../src/lib/event-album-2026-12-13.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("o batismo contém 133 originais únicos na ordem da cerimônia", () => {
  assert.equal(photos.length, 133);
  assert.equal(new Set(photos.map((photo) => photo.id)).size, 133);
  assert.equal(new Set(photos.map((photo) => photo.filename)).size, 133);
  assert.equal(photos.filter((photo) => photo.orientation === "horizontal").length, 37);
  assert.deepEqual(photos.map((photo) => photo.filename), photos.map((photo) => photo.filename).toSorted());
  assert.equal(photos[0].filename, "7H0A5481.jpg");
  assert.equal(photos.at(-1).filename, "7H0A7272.jpg");
});

test("a home aponta para o álbum, o download aceita seus IDs e as outras galerias continuam acessíveis", () => {
  const page = read("src/app/fotos/eventos/page.tsx");
  assert.match(read("src/app/page.tsx"), /href="\/fotos\/eventos#batismo-nas-aguas"/);
  assert.match(page, /id="batismo-nas-aguas"/);
  assert.match(page, /photos=\{DECEMBER_BAPTISM_ALBUM\}/);
  assert.match(page, /photos=\{TARDE_DA_ALEGRIA_ALBUM\}/);
  assert.match(page, /photos=\{JOVENS_NA_PRACA_ALBUM\}/);
  assert.match(read("src/app/api/fotos/download/route.ts"), /DECEMBER_BAPTISM_ALBUM\.find/);
});

test("o batismo tem acesso direto no topo da home e antes das fotos do culto", () => {
  const home = read("src/app/page.tsx");
  const shortcut = "Ver fotos do batismo de 13/12";
  assert.ok(home.indexOf(shortcut) > 0 && home.indexOf(shortcut) < home.indexOf('className="home-hero"'));
  const cult = read("src/app/fotos/page.tsx");
  assert.ok(cult.indexOf(shortcut) > 0 && cult.indexOf(shortcut) < cult.indexOf("<AlbumGallery"));
  assert.match(cult, /href="\/fotos\/eventos#batismo-nas-aguas"/);
});
