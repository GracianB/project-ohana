import test from 'node:test';import assert from 'node:assert/strict';
import {FAMILY_STARS,constellationProgress} from '../systems/family-constellation-story.js';
import {WORLD1_ORDER} from '../systems/world1-rooms.js';
test('twelve distinct voices form one constellation, duplicates never complete it',()=>{
 assert.equal(FAMILY_STARS.length,12);
 assert.deepEqual(FAMILY_STARS.map(s=>s.id).sort(),[...WORLD1_ORDER,'nacar','ia'].sort());
 assert.equal(new Set(FAMILY_STARS.map(s=>s.line)).size,12);
 assert.equal(constellationProgress([...WORLD1_ORDER,'nacar','ia']).complete,true);
 assert.equal(constellationProgress(FAMILY_STARS.map(()=>'kilo')).complete,false);
 assert.equal(constellationProgress([...WORLD1_ORDER,'unknown']).complete,false);
 assert.equal(constellationProgress([...WORLD1_ORDER,'ia']).complete,false);
});
