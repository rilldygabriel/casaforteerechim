import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DECEMBER_SIXTH_ALBUM as photos } from '../src/lib/cult-album-2026-12-06.ts';
import { GALLERY_PHOTOS } from '../src/lib/gallery.ts';

test('06/12 inclui 137 fotos únicas com orientação conferida pelo arquivo', () => {
  assert.equal(photos.length, 137);
  assert.equal(new Set(photos.map(p => p.id)).size, 137);
  assert.equal(new Set(photos.map(p => p.filename)).size, 137);
  assert.equal(photos.filter(p => p.orientation === 'horizontal').length, 41);
  assert.equal(photos.filter(p => p.orientation === 'vertical').length, 96);
});

test('20 destaques únicos do culto pertencem ao álbum e mantêm a orientação', () => {
  assert.equal(GALLERY_PHOTOS.length, 20);
  assert.equal(new Set(GALLERY_PHOTOS.map(p => p.src)).size, 20);
  for (const p of GALLERY_PHOTOS) {
    const original = photos.find(o => p.src.includes('/d/' + o.id + '='));
    assert.ok(original);
    assert.equal(p.className, original.orientation === 'vertical' ? 'home-gallery-tall' : 'home-gallery-wide');
    assert.match(p.slug, /^culto-de-domingo-06-12-foto-/);
    assert.match(p.alt, /6 de dezembro/);
  }
});

test('o álbum de 06/12 permanece no arquivo, com acesso aos originais', () => {
  const photosPage = readFileSync(new URL('../src/app/fotos/page.tsx', import.meta.url), 'utf8');
  assert.match(photosPage, /album === "2026-12-06"/);
  assert.match(photosPage, /isArchived \? DECEMBER_SIXTH_ALBUM : LATEST_CULT_ALBUM/);
  const download = readFileSync(new URL('../src/app/api/fotos/download/route.ts', import.meta.url), 'utf8');
  assert.match(download, /DECEMBER_SIXTH_ALBUM\.find/);
  const home = readFileSync(new URL('../src/app/page.tsx', import.meta.url), 'utf8');
  assert.match(home, /date: "06\/12",\s+title: "Culto de Domingo",\s+url: "\/fotos\?album=2026-12-06"/);
  assert.ok(home.indexOf('date: "06/12"') < home.indexOf('date: "29/11"'));
  assert.match(home, /PHOTO_ARCHIVE_FOLDERS\.slice\(0, 5\)/);
  assert.match(home, /PHOTO_ARCHIVE_FOLDERS\.slice\(5\)/);
  assert.match(home, /Veja mais/);
  assert.ok(home.includes('/fotos/eventos'));
});
