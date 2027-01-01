import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {HERO_CHAPTER,heroChapter,atlasSelection} from '../systems/hoku-atlas-model.js';
import {ROSTER} from '../characters/roster.js';
test('832 cada heroe trae su sala, imposible mezclar',()=>{
 for(const r of ROSTER){const c=heroChapter(r.id);assert.ok(c.room&&c.name,r.id);
  const sel=atlasSelection(r.id,c.room,0,{});assert.equal(sel.hero,r.id);assert.equal(sel.room,c.room);}
 assert.equal(HERO_CHAPTER.chispin.room,'w1-chispin');assert.notEqual(HERO_CHAPTER.chispin.room,HERO_CHAPTER.kilo.room);
});
test('832 selector sin pasos destino/forma',()=>{
 const src=readFileSync(new URL('../systems/hoku-atlas.js',import.meta.url),'utf8');
 assert.doesNotMatch(src,/Elegir destino|Elegir forma|data-atlas-step|atlas-destinations|atlas-forms/);
 assert.match(src,/data-hero-cta/);assert.match(src,/Jugar con/);assert.match(src,/Doce luces\. Un mismo hogar\. Nadie se queda atrás/);
});
