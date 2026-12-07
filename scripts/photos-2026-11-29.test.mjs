import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {NOVEMBER_TWENTY_NINTH_ALBUM as photos} from '../src/lib/cult-album-2026-11-29.ts';
test('29/11 inclui as 132 fotos únicas das duas pastas',()=>{
 assert.equal(photos.length,132); assert.equal(new Set(photos.map(p=>p.id)).size,132); assert.equal(new Set(photos.map(p=>p.filename)).size,132);
});
test('álbum de 29/11 preserva o Drive e os downloads depois de sair da capa',()=>{
 const home=readFileSync(new URL('../src/app/page.tsx',import.meta.url),'utf8');
 assert.match(home,/date: "29\/11",\s+title: "Culto de Domingo",\s+url: "https:\/\/drive\.google\.com\/drive\/folders\/1DWWoGoDF3MB-Nbg-L-RvdWeJj9y-P_bN"/);
 const download=readFileSync(new URL('../src/app/api/fotos/download/route.ts',import.meta.url),'utf8');
 assert.match(download,/NOVEMBER_TWENTY_NINTH_ALBUM\.find\(/);
});
