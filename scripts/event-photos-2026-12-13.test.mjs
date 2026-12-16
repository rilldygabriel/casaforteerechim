import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DECEMBER_BAPTISM_ALBUM as photos } from "../src/lib/event-album-2026-12-13.ts";
import {
  DECEMBER_THIRTEENTH_ALBUM as fullAlbum,
  DECEMBER_THIRTEENTH_DRIVE_PHOTOS as drive,
  DECEMBER_THIRTEENTH_HOME_PHOTOS as homeGallery,
} from "../src/lib/cult-album-2026-12-13.ts";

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

test("o álbum completo inclui 410 originais, sem repetições, de todas as páginas do Drive", () => {
  assert.equal(drive.length, 410);
  assert.equal(fullAlbum.length, 410);
  assert.equal(new Set(fullAlbum.map((photo) => photo.filename)).size, 410);
  assert.deepEqual(new Set(fullAlbum.map((photo) => photo.id)), new Set(drive.map((photo) => photo.id)));
  assert.equal(fullAlbum.filter((photo) => photo.orientation === "horizontal").length, 153);
  assert.equal(fullAlbum.filter((photo) => photo.orientation === "vertical").length, 257);
  assert.deepEqual(fullAlbum.slice(0, photos.length), photos);
});

test("o álbum completo aparece nas fotos de cultos e no link de eventos já compartilhado", () => {
  const page = read("src/app/fotos/eventos/page.tsx");
  assert.match(page, /id="batismo-nas-aguas"/);
  assert.match(page, /photos=\{DECEMBER_THIRTEENTH_ALBUM\}/);
  assert.match(page, /photos=\{TARDE_DA_ALEGRIA_ALBUM\}/);
  assert.match(page, /photos=\{JOVENS_NA_PRACA_ALBUM\}/);
  assert.match(read("src/lib/cult-album.ts"), /LATEST_CULT_ALBUM[^=]*= DECEMBER_THIRTEENTH_ALBUM/);
  assert.match(read("src/app/api/fotos/download/route.ts"), /DECEMBER_THIRTEENTH_ALBUM\.find/);
});

test("a capa destaca 20 fotos do batismo e pode exibir o álbum inteiro", () => {
  assert.equal(homeGallery.length, 410);
  assert.deepEqual(new Set(homeGallery.map((photo) => photo.id)), new Set(fullAlbum.map((photo) => photo.id)));
  assert.ok(homeGallery.slice(0, 20).every((photo) => photos.includes(photo)));
  const home = read("src/app/page.tsx");
  const shortcut = "Ver fotos do batismo de 13/12";
  assert.ok(home.indexOf(shortcut) > 0 && home.indexOf(shortcut) < home.indexOf('className="home-hero"'));
  assert.match(home, /photos=\{DECEMBER_THIRTEENTH_HOME_PHOTOS\}[\s\S]*?initialCount=\{20\}[\s\S]*?showAllOption/);
  assert.match(read("src/app/fotos/album-gallery.tsx"), /Mostrar todas as \{photos.length\} fotos nesta página/);
});
