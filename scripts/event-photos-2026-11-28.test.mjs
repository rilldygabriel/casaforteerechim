import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { JOVENS_NA_PRACA_ALBUM as photos } from '../src/lib/event-album-2026-11-28.ts';
const read = p => readFileSync(new URL('../'+p, import.meta.url),'utf8');
test('Jovens na Praça: 88 originais únicos, orientações conferidas',()=>{
  assert.equal(photos.length,88);
  assert.equal(new Set(photos.map(p=>p.id)).size,88);
  assert.equal(new Set(photos.map(p=>p.filename)).size,88);
  assert.equal(photos.filter(p=>p.orientation==='horizontal').length,10);
  assert.equal(photos.filter(p=>p.orientation==='vertical').length,78);
});
test('novo álbum, anterior e downloads permanecem acessíveis',()=>{
  const page=read('src/app/fotos/eventos/page.tsx');
  assert.match(page,/photos=\{JOVENS_NA_PRACA_ALBUM\}/);
  assert.match(page,/photos=\{TARDE_DA_ALEGRIA_ALBUM\}/);
  assert.match(page,/28 de novembro de 2026/);
  assert.match(page,/id="jovens-na-praca"/);
  assert.match(page,/id="tarde-da-alegria"/);
  const api=read('src/app/api/fotos/download/route.ts');
  assert.match(api,/JOVENS_NA_PRACA_ALBUM.find/);
  assert.match(api,/if \(!photo\).*status: 404/);
});
